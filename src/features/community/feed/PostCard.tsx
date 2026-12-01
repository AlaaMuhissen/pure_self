/**
 * PostCard.tsx — features/community/feed
 *
 * One feed item. Readable posts show the formatted body (sanitized by the
 * API), media, likes and the comment count. Locked posts show only their
 * title and date with a short explanation.
 *
 * In the feed (not `full`):
 *   - the card rises in as it scrolls into view
 *   - a double tap on the title or text likes it, with a heart burst
 *   - the like heart bumps and its number rolls
 *   - the first comments show under it, each one likeable
 *   - on phones, the comments button (and tapping the preview) opens all
 *     comments in a sheet from the bottom; on wider screens it goes to the
 *     post page as before
 */

import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { likePost, type FeedItem, type FeedPost } from '../api';
import { errMsg, formatDate, timeAgo } from '../format';
import { useTokenCall } from '../hooks/useTokenCall';
import PostMedia from './PostMedia';
import { Thumb } from '../videos/VideoCard';
import CommentPreview from './CommentPreview';
import Comments from '../post/Comments';
import BottomSheet from '../../../shared/motion/BottomSheet';
import { HeartBurst, RollNumber, Thump } from '../../../shared/motion/effects';
import { useDoubleTap, useIsPhone } from '../../../shared/motion/hooks';
import videoStyles from '../videos/videos.module.css';
import styles from './feed.module.css';

export const LockedCard: React.FC<{ post: FeedItem }> = ({ post }) => (
  <div className={styles.locked}>
    <span className={styles.lockIcon} aria-hidden>🔒</span>
    <div>
      <div className={styles.lockedTitle}>{post.title}</div>
      <div className={styles.lockedSub}>
        نُشر في {formatDate(post.publish_at)} · متاح عند تجديد الاشتراك
      </div>
    </div>
  </div>
);

interface Props {
  post: FeedPost;
  canInteract: boolean;
  /** Full body (post page) instead of a clamped preview (feed). */
  full?: boolean;
  /** Admins and specialists can comment even where comments are closed. */
  isAdmin?: boolean;
  onError?: (msg: string) => void;
  onChange?: (patch: Partial<FeedPost>) => void;
}

const PostCard: React.FC<Props> = ({ post, canInteract, full, isAdmin = false, onError, onChange }) => {
  const call = useTokenCall();
  const navigate = useNavigate();
  const phone = useIsPhone();
  const [sheet, setSheet] = useState(false);
  const [burst, setBurst] = useState(0);
  const [liking, setLiking] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [overflows, setOverflows] = useState(false);

  useLayoutEffect(() => {
    const el = bodyRef.current;
    if (!full && el) setOverflows(el.scrollHeight > el.clientHeight + 4);
  }, [full, post.body]);

  const toggleLike = async (force?: true) => {
    if (liking) return;
    if (force && post.liked_by_me) return; // a double tap only likes, never unlikes
    const next = !post.liked_by_me;
    // Optimistic update, rolled back on error
    onChange?.({ liked_by_me: next, like_count: post.like_count + (next ? 1 : -1) });
    setLiking(true);
    try {
      const res = await call(t => likePost(t, post.id, next));
      onChange?.({ liked_by_me: res.liked, like_count: res.like_count });
    } catch (e) {
      onChange?.({ liked_by_me: post.liked_by_me, like_count: post.like_count });
      onError?.(errMsg(e));
    } finally {
      setLiking(false);
    }
  };

  const href = post.video ? `/community/videos/${post.video.id}` : `/community/posts/${post.id}`;

  const doubleTap = useDoubleTap(() => {
    if (!canInteract) return;
    setBurst(b => b + 1);
    void toggleLike(true);
  });

  const openComments = () => (phone ? setSheet(true) : navigate(`${href}#comments`));
  const closeSheet = useCallback(() => setSheet(false), []);
  const commentsLabel = post.comments_enabled
    ? post.comment_count > 0 ? `${post.comment_count} تعليق` : 'علّقي'
    : post.comment_count > 0 ? `${post.comment_count} تعليق` : 'التعليقات مغلقة';

  return (
    <motion.article
      className={`${styles.post} ${post.pinned ? styles.postPinned : ''}`}
      initial={full ? false : { opacity: 0, y: 24 }}
      whileInView={full ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}
    >
      <div className={styles.postMeta}>
        {post.pinned && <span className={styles.badge}>📌 مثبّت</span>}
        {post.type === 'announcement' && <span className={`${styles.badge} ${styles.badgeAnnouncement}`}>📣 إعلان</span>}
        {post.type === 'video' && <span className={styles.badge}>🎬 فيديو</span>}
        <span>{post.author_name ?? 'فريق أنا'}</span>
        {post.author_is_specialist && <span className={styles.authorTag}>مختصة</span>}
        <span aria-hidden>·</span>
        <time dateTime={post.publish_at} title={formatDate(post.publish_at)}>{timeAgo(post.publish_at)}</time>
      </div>

      <div className={full ? undefined : styles.tapArea} {...(full ? {} : doubleTap)}>
        <h2 className={styles.postTitle}>
          {full ? post.title : <Link to={href}>{post.title}</Link>}
        </h2>

        {post.body && (
          <div
            ref={bodyRef}
            className={`${styles.prose} ${full ? '' : styles.clamped}`}
            // Sanitized by the API (sanitize-html allow-list) before it was stored
            dangerouslySetInnerHTML={{ __html: post.body }}
          />
        )}
        {!full && overflows && <Link to={href} className={styles.readMore}>اقرئي المزيد</Link>}
        {burst > 0 && <HeartBurst key={burst} />}
      </div>

      {post.video && (
        <Link to={`/community/videos/${post.video.id}`} className={videoStyles.feedVideo} aria-label={`مشاهدة: ${post.title}`}>
          <Thumb title={post.title} cover={post.video.cover_url} duration={post.video.duration_seconds} />
        </Link>
      )}

      <PostMedia media={post.media} />

      <div className={styles.actions}>
        <button
          className={`${styles.actionBtn} ${post.liked_by_me ? styles.liked : ''}`}
          onClick={() => void toggleLike()}
          disabled={!canInteract || liking}
          aria-pressed={post.liked_by_me}
          title={canInteract ? undefined : 'التفاعل متاح للعضوات ذوات الاشتراك الفعّال'}
        >
          <Thump on={post.liked_by_me}><span aria-hidden>{post.liked_by_me ? '♥' : '♡'}</span></Thump>
          <RollNumber value={post.like_count > 0 ? String(post.like_count) : ''} /> إعجاب
        </button>
        {full ? (
          <span className={styles.actionBtn} style={{ cursor: 'default' }}>
            <span aria-hidden>💬</span> {post.comment_count} تعليق
          </span>
        ) : phone ? (
          <button type="button" className={styles.actionBtn} onClick={() => setSheet(true)} aria-haspopup="dialog">
            <span aria-hidden>💬</span>
            {commentsLabel}
          </button>
        ) : (
          <Link to={`${href}#comments`} className={styles.actionBtn}>
            <span aria-hidden>💬</span>
            {commentsLabel}
          </Link>
        )}
      </div>

      {!full && post.preview_comments && post.preview_comments.length > 0 && (
        <CommentPreview
          comments={post.preview_comments}
          canInteract={canInteract}
          onOpen={openComments}
          onError={onError}
        />
      )}

      <AnimatePresence>
        {sheet && (
          <BottomSheet label="التعليقات" onClose={closeSheet}>
            <Comments
              postId={post.id}
              canInteract={canInteract}
              commentsEnabled={post.comments_enabled}
              isAdmin={isAdmin}
              onCountChange={d => onChange?.({ comment_count: post.comment_count + d })}
            />
          </BottomSheet>
        )}
      </AnimatePresence>
    </motion.article>
  );
};

export default PostCard;
