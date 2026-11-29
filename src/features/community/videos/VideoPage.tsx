/**
 * VideoPage.tsx — features/community/videos
 *
 * /community/videos/:id — the protected player, the description, likes and
 * comments (a video is a community post, so it reuses the post comments).
 */

import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '@clerk/clerk-react';

import AmbientBackground from '../../public/shared/components/AmbientBackground';
import {
  fetchMyMembership,
  fetchPost,
  fetchVideo,
  likePost,
  type FeedPost,
  type LibraryItem,
  type MyMembership,
} from '../api';
import { errMsg, formatDate, formatDuration } from '../format';
import { useTokenCall } from '../hooks/useTokenCall';
import Comments from '../post/Comments';
import VideoPlayer from './VideoPlayer';
import { Thumb } from './VideoCard';

import pageStyles from '../page/community.module.css';
import feed from '../feed/feed.module.css';

const VideoPage: React.FC = () => {
  const { id = '' } = useParams();
  const { isLoaded, isSignedIn } = useAuth();
  const call = useTokenCall();
  const [video, setVideo] = useState<LibraryItem | null>(null);
  const [post, setPost] = useState<FeedPost | null>(null);
  const [me, setMe] = useState<MyMembership | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [v, m] = await Promise.all([call(t => fetchVideo(t, id)), call(fetchMyMembership)]);
      setVideo(v);
      setMe(m);
      setDone(!v.locked && v.completed);
      if (!v.locked) {
        const p = await call(t => fetchPost(t, v.post_id));
        if (!p.locked) setPost(p);
      }
    } catch (e) {
      setError(errMsg(e));
    }
  }, [call, id]);

  useEffect(() => {
    if (isLoaded && isSignedIn) void load();
  }, [isLoaded, isSignedIn, load]);

  const toggleLike = async () => {
    if (!post) return;
    const next = !post.liked_by_me;
    setPost({ ...post, liked_by_me: next, like_count: post.like_count + (next ? 1 : -1) });
    try {
      const r = await call(t => likePost(t, post.id, next));
      setPost(p => (p ? { ...p, liked_by_me: r.liked, like_count: r.like_count } : p));
    } catch (e) {
      setPost(p => (p ? { ...p, liked_by_me: !next, like_count: p.like_count + (next ? -1 : 1) } : p));
      setError(errMsg(e));
    }
  };

  return (
    <div className={pageStyles.root}>
      <AmbientBackground variant="landing" />
      <div className={pageStyles.inner}>
        <Link to="/community?view=videos" className={feed.back}>→ مكتبة الفيديوهات</Link>

        {isLoaded && !isSignedIn ? (
          <div className={pageStyles.card}>
            <p className={pageStyles.muted}>هذا المحتوى للمشتركات في مجتمع أنا.</p>
            <Link to="/community" className={pageStyles.btnPrimary}>تعرّفي على المجتمع</Link>
          </div>
        ) : error && !video ? (
          <div className={pageStyles.card}>
            <div className={pageStyles.noticeDanger}>{error}</div>
            <Link to="/community?view=videos" className={pageStyles.btnOutline}>العودة إلى المكتبة</Link>
          </div>
        ) : !video || !me ? (
          <div className={feed.skeleton} style={{ aspectRatio: '16 / 9', borderRadius: 20 }} />
        ) : video.locked ? (
          <>
            <Thumb title={video.title} cover={null} duration={video.duration_seconds} locked />
            <div className={pageStyles.card}>
              <h1 className={feed.postTitle}>{video.title}</h1>
              <p className={pageStyles.muted}>نُشر في {formatDate(video.publish_at)} بعد انتهاء اشتراككِ. جدّدي الاشتراك لمشاهدته.</p>
              <Link to="/community" className={pageStyles.btnPrimary}>جدّدي الاشتراك</Link>
            </div>
          </>
        ) : (
          <>
            <VideoPlayer videoId={video.id} title={video.title} onCompleted={() => setDone(true)} />

            <article className={feed.post}>
              <div className={feed.postMeta}>
                {video.category_name && <span className={feed.badge}>{video.category_name}</span>}
                <span>{formatDate(video.publish_at)}</span>
                {video.duration_seconds ? <><span aria-hidden>·</span><span dir="ltr">{formatDuration(video.duration_seconds)}</span></> : null}
                {done && <span className={feed.badge} style={{ background: 'rgba(22,163,74,0.12)', color: '#15803d' }}>✓ تمت المشاهدة</span>}
              </div>
              <h1 className={feed.postTitle}>{video.title}</h1>
              {error && <div className={feed.error} role="alert">{error}</div>}
              {post?.body && (
                // Sanitized by the API (allow-list) before it was stored
                <div className={feed.prose} dangerouslySetInnerHTML={{ __html: post.body }} />
              )}
              {post && (
                <div className={feed.actions}>
                  <button className={`${feed.actionBtn} ${post.liked_by_me ? feed.liked : ''}`}
                    onClick={() => void toggleLike()} disabled={!me.can_interact} aria-pressed={post.liked_by_me}>
                    <span aria-hidden>{post.liked_by_me ? '♥' : '♡'}</span>
                    {post.like_count > 0 ? post.like_count : ''} إعجاب
                  </button>
                </div>
              )}
            </article>

            {post && (
              <Comments postId={post.id} canInteract={me.can_interact}
                commentsEnabled={post.comments_enabled} isAdmin={me.is_admin} />
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default VideoPage;
