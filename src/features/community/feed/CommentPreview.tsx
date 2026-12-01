/**
 * CommentPreview.tsx — features/community/feed
 *
 * The first comments of a post, shown under it in the feed (up to 3, as the
 * API sends them in `preview_comments`: pinned first, then oldest, replies
 * under their comment). Each one can be liked right here, like Instagram:
 * the heart bumps and the number rolls. Tapping anywhere else on the
 * preview opens all the comments.
 */

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { likeComment, type CommunityComment } from '../api';
import { errMsg } from '../format';
import { useTokenCall } from '../hooks/useTokenCall';
import { RollNumber, Thump } from '../../../shared/motion/effects';
import styles from './feed.module.css';

const Item: React.FC<{
  c: CommunityComment;
  index: number;
  canInteract: boolean;
  onError?: (msg: string) => void;
}> = ({ c, index, canInteract, onError }) => {
  const call = useTokenCall();
  const [liked, setLiked] = useState(c.liked_by_me);
  const [likes, setLikes] = useState(c.like_count);
  const [busy, setBusy] = useState(false);

  useEffect(() => { setLiked(c.liked_by_me); setLikes(c.like_count); }, [c]);

  const toggle = async (e: React.MouseEvent) => {
    e.stopPropagation(); // liking is not opening the comments
    if (busy) return;
    const next = !liked;
    setLiked(next);
    setLikes(n => n + (next ? 1 : -1));
    setBusy(true);
    try {
      const r = await call(t => likeComment(t, c.id, next));
      setLiked(r.liked);
      setLikes(r.like_count);
    } catch (err) {
      setLiked(!next);
      setLikes(n => n + (next ? -1 : 1));
      onError?.(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.div
      className={`${styles.pvItem} ${c.parent_id ? styles.pvReply : ''}`}
      initial={{ opacity: 0, y: 16, scale: 0.97 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 0.45, delay: index * 0.08, ease: [0.2, 0.8, 0.2, 1] }}
    >
      {c.author.image ? (
        <img className={styles.pvAvatar} src={c.author.image} alt="" />
      ) : (
        <span className={`${styles.pvAvatar} ${c.author.is_admin ? styles.cAvatarAdmin : ''}`} aria-hidden>
          {c.author.name.charAt(0)}
        </span>
      )}
      <p className={styles.pvText}>
        <b className={styles.pvName}>{c.author.name}</b>{' '}
        {c.author.is_admin && <><span className={styles.adminTag}>فريق أنا</span>{' '}</>}
        {c.author.is_specialist && <><span className={`${styles.adminTag} ${styles.specialistTag}`}>مختصة</span>{' '}</>}
        {c.body}
      </p>
      <button
        type="button"
        className={`${styles.pvLike} ${liked ? styles.liked : ''}`}
        onClick={e => void toggle(e)}
        disabled={!canInteract}
        aria-pressed={liked}
        aria-label={`إعجاب بتعليق ${c.author.name}`}
        title={canInteract ? undefined : 'التفاعل متاح للعضوات ذوات الاشتراك الفعّال'}
      >
        <Thump on={liked}><span aria-hidden>{liked ? '♥' : '♡'}</span></Thump>
        <span className={styles.pvCount}><RollNumber value={likes > 0 ? String(likes) : ''} /></span>
      </button>
    </motion.div>
  );
};

interface Props {
  comments: CommunityComment[];
  canInteract: boolean;
  onOpen: () => void;
  onError?: (msg: string) => void;
}

const CommentPreview: React.FC<Props> = ({ comments, canInteract, onOpen, onError }) => {
  const list = comments.filter(c => c.status === 'visible' && c.body).slice(0, 3);
  if (list.length === 0) return null;
  return (
    <div
      className={styles.preview}
      onClick={onOpen}
      role="group"
      aria-label="أول التعليقات"
    >
      {list.map((c, i) => (
        <Item key={c.id} c={c} index={i} canInteract={canInteract} onError={onError} />
      ))}
    </div>
  );
};

export default CommentPreview;
