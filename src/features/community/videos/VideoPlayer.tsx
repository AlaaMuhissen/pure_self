/**
 * VideoPlayer.tsx — features/community/videos
 *
 * Plays one community video in the Bunny player and protects it:
 *   - The API opens a playback session and returns a player URL signed for a
 *     few minutes, so a copied link stops working almost immediately.
 *   - The member's email floats over the video and moves every 20 seconds,
 *     so a screen recording shows whose account it came from.
 *   - Progress is sent every 15 seconds (and on pause, end and page close).
 *     If the same account starts playing on another device, the API answers
 *     409 and this player stops with an explanation.
 *   - Fullscreen is done on our wrapper (player + watermark), not inside the
 *     iframe, so the watermark stays visible in fullscreen. Picture-in-picture
 *     is not allowed on the iframe.
 *   - iPhone Safari has no fullscreen for page elements, so there the same
 *     button switches to "screen mode": the player covers the whole screen
 *     (watermark included) and fills it when the phone is turned sideways.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Player } from '@gumlet/player.js';
import { sendProgress, startPlayback, stopPlayback, type PlaybackStart } from '../api';
import { errMsg } from '../format';
import { useTokenCall } from '../hooks/useTokenCall';
import styles from './videos.module.css';

const SPOTS = [
  { top: '8%', right: '6%' },
  { top: '8%', left: '6%' },
  { bottom: '16%', right: '8%' },
  { bottom: '16%', left: '8%' },
  { top: '42%', left: '30%' },
  { top: '28%', right: '24%' },
];

interface Props {
  videoId: string;
  title: string;
  onCompleted?: () => void;
}

const VideoPlayer: React.FC<Props> = ({ videoId, title, onCompleted }) => {
  const call = useTokenCall();
  const [attempt, setAttempt] = useState(0);
  const [session, setSession] = useState<PlaybackStart | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [takenOver, setTakenOver] = useState(false);
  const [spot, setSpot] = useState(0);
  const [isFs, setIsFs] = useState(false);
  const [screenMode, setScreenMode] = useState(false);

  const wrapRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const playerRef = useRef<Player | null>(null);
  const pos = useRef({ seconds: 0, duration: 0, sentSeconds: -1, ended: false });
  const tokenRef = useRef<string | null>(null);
  const stoppedRef = useRef(false);
  // Parents may pass a new onCompleted on every render; read it through a ref
  // so the player connection below isn't torn down and rebuilt each time.
  const completedRef = useRef(onCompleted);
  useEffect(() => { completedRef.current = onCompleted; }, [onCompleted]);

  // 1. Open a playback session
  useEffect(() => {
    let cancelled = false;
    setSession(null);
    setError(null);
    setTakenOver(false);
    stoppedRef.current = false;
    call(async t => {
      tokenRef.current = t;
      return startPlayback(t, videoId);
    })
      .then(s => {
        if (cancelled) return;
        pos.current = { seconds: s.start_seconds, duration: 0, sentSeconds: s.start_seconds, ended: false };
        setSession(s);
      })
      .catch(e => { if (!cancelled) setError(errMsg(e)); });
    return () => { cancelled = true; };
  }, [call, videoId, attempt]);

  const report = useCallback(async (opts: { ended?: boolean; keepalive?: boolean } = {}) => {
    if (!session || stoppedRef.current) return;
    const p = pos.current;
    if (!opts.ended && Math.abs(p.seconds - p.sentSeconds) < 1) return; // nothing new
    try {
      const res = await call(async t => {
        tokenRef.current = t;
        return sendProgress(t, videoId, {
          session_id: session.session_id,
          position_seconds: Math.floor(p.seconds),
          duration_seconds: p.duration ? Math.round(p.duration) : null,
          ended: Boolean(opts.ended),
        }, opts.keepalive);
      });
      p.sentSeconds = p.seconds;
      if (res.completed) completedRef.current?.();
    } catch (e) {
      if ((e as { status?: number }).status === 409) {
        stoppedRef.current = true;
        setTakenOver(true);
        try { playerRef.current?.pause?.(); } catch { /* iframe may be gone */ }
      }
    }
  }, [call, session, videoId]);

  // 2. Connect to the player once the iframe is there
  useEffect(() => {
    if (!session || !iframeRef.current) return;
    const player = new Player(iframeRef.current);
    playerRef.current = player;
    player.on('ready', () => {
      if (session.start_seconds > 0) player.setCurrentTime?.(session.start_seconds);
    });
    player.on('timeupdate', (data: { seconds?: number; duration?: number }) => {
      if (typeof data?.seconds === 'number') pos.current.seconds = data.seconds;
      if (typeof data?.duration === 'number' && data.duration > 0) pos.current.duration = data.duration;
    });
    player.on('pause', () => { void report(); });
    player.on('ended', () => {
      pos.current.ended = true;
      if (pos.current.duration) pos.current.seconds = pos.current.duration;
      void report({ ended: true });
    });
    return () => {
      try { player.off('timeupdate'); player.off('pause'); player.off('ended'); player.off('ready'); } catch { /* ignore */ }
      playerRef.current = null;
    };
  }, [session, report]);

  // 3. Heartbeat, watermark movement, and saving on close
  useEffect(() => {
    if (!session) return;
    const beat = window.setInterval(() => { void report(); }, session.heartbeat_seconds * 1000);
    const move = window.setInterval(() => setSpot(s => (s + 1 + Math.floor(Math.random() * (SPOTS.length - 1))) % SPOTS.length), 20_000);
    const onHide = () => {
      if (document.visibilityState === 'hidden') void report({ keepalive: true });
    };
    const onPageHide = () => {
      void report({ keepalive: true });
      if (tokenRef.current) void stopPlayback(tokenRef.current, videoId, session.session_id);
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      window.clearInterval(beat);
      window.clearInterval(move);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onPageHide);
      // Leaving the page inside the app: save and close the session
      void report({ keepalive: true });
      if (tokenRef.current && !stoppedRef.current) void stopPlayback(tokenRef.current, videoId, session.session_id);
    };
  }, [session, report, videoId]);

  useEffect(() => {
    const onFs = () => setIsFs(document.fullscreenElement === wrapRef.current);
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // Screen mode (iPhone): hide the site's bars, stop the page scrolling, Escape exits
  useEffect(() => {
    if (!screenMode) return;
    const body = document.body;
    const prevOverflow = body.style.overflow;
    body.dataset.videoScreen = 'on';
    body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setScreenMode(false); };
    window.addEventListener('keydown', onKey);
    return () => {
      delete body.dataset.videoScreen;
      body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [screenMode]);

  const nativeFullscreen = typeof document !== 'undefined' && document.fullscreenEnabled;

  const toggleFullscreen = () => {
    if (!nativeFullscreen) { setScreenMode(m => !m); return; }
    if (document.fullscreenElement) void document.exitFullscreen();
    else void wrapRef.current?.requestFullscreen?.();
  };

  const fullscreen = isFs || screenMode;

  return (
    <div className={styles.playerShell}>
      <div ref={wrapRef} className={`${styles.playerWrap} ${isFs ? styles.playerFs : ''} ${screenMode ? styles.playerScreen : ''}`}
        onContextMenu={e => e.preventDefault()}>
        <div className={styles.stage}>
          {session && !takenOver && (
            <iframe
              key={session.session_id}
              ref={iframeRef}
              src={session.player_url}
              title={title}
              className={styles.iframe}
              loading="eager"
              allow="accelerometer; gyroscope; autoplay; encrypted-media"
              referrerPolicy="strict-origin-when-cross-origin"
            />
          )}

          {session && !takenOver && (
            <div className={styles.watermark} style={SPOTS[spot]} aria-hidden>
              {session.watermark}
            </div>
          )}
        </div>

        {screenMode && (
          <>
            <button className={styles.screenClose} onClick={() => setScreenMode(false)} aria-label="الخروج من ملء الشاشة">✕</button>
            <div className={styles.rotateHint}>أديري الهاتف للعرض بحجم أكبر</div>
          </>
        )}

        {!session && !error && <div className={styles.playerLoading}><span className={styles.spinnerLight} /></div>}

        {error && (
          <div className={styles.playerMessage} role="alert">
            <p>{error}</p>
            <button className={styles.overlayBtn} onClick={() => setAttempt(a => a + 1)}>إعادة المحاولة</button>
          </div>
        )}

        {takenOver && (
          <div className={styles.playerMessage} role="alert">
            <p>بدأ تشغيل فيديو على جهاز آخر بنفس الحساب، فتوقف التشغيل هنا.</p>
            <p className={styles.playerHint}>الاشتراك شخصي ويُشاهَد على جهاز واحد في نفس الوقت.</p>
            <button className={styles.overlayBtn} onClick={() => setAttempt(a => a + 1)}>المتابعة على هذا الجهاز</button>
          </div>
        )}
      </div>

      {session && !takenOver && !screenMode && (
        <div className={styles.playerBar}>
          <button className={styles.fsBtn} onClick={toggleFullscreen}>
            {fullscreen ? 'الخروج من ملء الشاشة' : 'ملء الشاشة ⛶'}
          </button>
        </div>
      )}
    </div>
  );
};

export default VideoPlayer;
