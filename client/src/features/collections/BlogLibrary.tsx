import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ChevronRight, Plus } from 'lucide-react';
import { useUIStore } from '../../store/uiStore';
import { usePostStore } from '../posts/postStore';
import { PublicFields } from '../posttypes/PublicFields';
import { PostTypeModal } from '../posttypes/PostTypeModal';
import './collections.css';

export default function BlogLibrary() {
  const [params, setParams] = useSearchParams();
  const vi = useUIStore((s) => s.language === 'vi');
  const { postTypes, fetchPostTypes, fetchPosts, posts, error, isLoading } = usePostStore();
  const [creating, setCreating] = useState(false);
  const active = postTypes.find((type) => type._id === params.get('type'));
  const typeId = active?._id;
  useEffect(() => {
    void fetchPostTypes();
  }, [fetchPostTypes]);
  useEffect(() => {
    if (typeId) void fetchPosts(typeId);
  }, [fetchPosts, typeId]);
  return (
    <>
      <main className="cf-page">
        <div className="cf-wrap">
          <Link className="cf-link" to={active ? '?' : '..'} relative="path">
            <ArrowLeft size={15} />
            {active ? 'Blog' : 'Collections'}
          </Link>
          <div className="cf-heading">
            <h1>{active?.name ?? 'Blog'}</h1>
            {active ? (
              <Link className="cf-primary cf-button" to={'new?postTypeId=' + active._id}>
                <Plus size={16} />
                {vi ? 'Viết bài' : 'New post'}
              </Link>
            ) : (
              <button className="cf-primary" onClick={() => setCreating(true)}>
                <Plus size={16} />
                {vi ? 'Tạo loại bài' : 'New post type'}
              </button>
            )}
          </div>
          <section className="cf-panel">
            {error && <p role="alert">{error}</p>}
            {active ? (
              <>
                <PublicFields key={active._id} type={active} vi={vi} />
                {isLoading && <p>{vi ? 'Đang tải…' : 'Loading…'}</p>}
                {!isLoading && posts.length === 0 && (
                  <p>{vi ? 'Chưa có bài viết.' : 'No posts yet.'}</p>
                )}
                {!isLoading &&
                  posts
                    .filter((post) => post.postTypeId === active._id)
                    .map((post) => (
                      <Link
                        className="cf-list"
                        key={post._id}
                        to={post._id + '/edit?postTypeId=' + active._id}
                      >
                        <span>
                          <strong>{post.title}</strong>
                          <code>{post.slug}</code>
                        </span>
                        <small>{post.status}</small>
                        <ChevronRight size={16} />
                      </Link>
                    ))}
              </>
            ) : (
              <>
                <p>
                  {vi
                    ? 'Quản lý bài theo tài khoản. Thiết lập quyền từng website ở Nguồn dữ liệu Project.'
                    : 'Manage account posts. Set website access in Project sources.'}
                </p>
                {postTypes.map((type) => (
                  <button
                    className="cf-list"
                    key={type._id}
                    onClick={() => setParams({ type: type._id })}
                  >
                    <span>
                      <strong>{type.name}</strong>
                      <code>{type.slug}</code>
                    </span>
                    <ChevronRight size={16} />
                  </button>
                ))}
              </>
            )}
          </section>
        </div>
      </main>
      {creating && (
        <PostTypeModal
          close={() => setCreating(false)}
          onCreated={(id) => setParams({ type: id })}
        />
      )}
    </>
  );
}
