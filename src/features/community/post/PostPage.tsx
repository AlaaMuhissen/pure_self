/**
 * PostPage.tsx — features/community/post
 *
 * /community/posts/:id — one post in full with its comments. Opening it
 * records a view. Locked posts show only the title and a renewal prompt.
 */

import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '@clerk/clerk-react';

import AmbientBackground from '../../public/shared/components/AmbientBackground';
import { fetchMyMembership, fetchPost, type FeedItem, type FeedPost, type MyMembership } from '../api';
import { errMsg } from '../format';
import { useTokenCall } from '../hooks/useTokenCall';
import PostCard, { LockedCard } from '../feed/PostCard';
import Comments from './Comments';

import pageStyles from '../page/community.module.css';
import styles from '../feed/feed.module.css';

const PostPage: React.FC = () => {
  const { id = '' } = useParams();
  const { isLoaded, isSignedIn } = useAuth();
  const call = useTokenCall();
  const [post, setPost] = useState<FeedItem | null>(null);
  const [me, setMe] = useState<MyMembership | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [p, m] = await Promise.all([call(t => fetchPost(t, id)), call(fetchMyMembership)]);
      setPost(p);
      setMe(m);
    } catch (e) {
      setError(errMsg(e));
    }
  }, [call, id]);

  useEffect(() => {
    if (isLoaded && isSignedIn) void load();
  }, [isLoaded, isSignedIn, load]);

  useEffect(() => {
    if (post && window.location.hash === '#comments') {
      document.getElementById('comments')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [post]);

  const patch = (p: Partial<FeedPost>) => setPost(prev => (prev && !prev.locked ? { ...prev, ...p } : prev));

  return (
    <div className={pageStyles.root}>
      <AmbientBackground variant="landing" />
      <div className={pageStyles.inner}>
        <Link to="/community" className={styles.back}>→ العودة إلى المجتمع</Link>

        {isLoaded && !isSignedIn ? (
          <div className={pageStyles.card}>
            <p className={pageStyles.muted}>هذا المحتوى للمشتركات في مجتمع أنا.</p>
            <Link to="/community" className={pageStyles.btnPrimary}>تعرّفي على المجتمع</Link>
          </div>
        ) : error ? (
          <div className={pageStyles.card}>
            <div className={pageStyles.noticeDanger}>{error}</div>
            <Link to="/community" className={pageStyles.btnOutline}>العودة إلى المجتمع</Link>
          </div>
        ) : !post || !me ? (
          <div className={styles.post}>
            <div className={styles.skeleton} style={{ width: '30%', height: 12 }} />
            <div className={styles.skeleton} style={{ width: '70%', height: 24, marginTop: 12 }} />
            <div className={styles.skeleton} style={{ width: '100%', height: 140, marginTop: 12 }} />
          </div>
        ) : post.locked ? (
          <>
            <LockedCard post={post} />
            <Link to="/community" className={pageStyles.btnPrimary}>جدّدي الاشتراك</Link>
          </>
        ) : (
          <>
            <PostCard post={post} canInteract={me.can_interact} full onChange={patch} onError={setError} />
            <Comments
              postId={post.id}
              canInteract={me.can_interact}
              commentsEnabled={post.comments_enabled}
              isAdmin={me.is_admin}
              onCountChange={d => patch({ comment_count: post.comment_count + d })}
            />
          </>
        )}
      </div>
    </div>
  );
};

export default PostPage;
