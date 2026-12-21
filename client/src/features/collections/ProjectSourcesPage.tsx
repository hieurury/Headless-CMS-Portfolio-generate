import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronRight, Unplug, Plus } from 'lucide-react';
import api from '../../services/api';
import { useUIStore } from '../../store/uiStore';
import { collections, formError } from './collection.service';
import { entryCaption, type Translate } from './formValues';
import type { CollectionDefinition, Entry } from './types';
import {
  newSource,
  sourceFields,
  sourcePayload,
  toggle,
  type Project,
  type Source,
} from './projectSources';
import './collections.css';

function EntryPicker({
  source,
  update,
  t,
}: {
  source: Source;
  update: (patch: Partial<Source>) => void;
  t: Translate;
}) {
  const [rows, setRows] = useState<Entry[]>();
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    collections
      .entries(source.collectionId)
      .then((items) => {
        if (active) setRows(items);
      })
      .catch((err) => {
        if (active) setError(formError(err).message);
      });
    return () => {
      active = false;
    };
  }, [source.collectionId]);
  if (error) return <p role="alert">{error}</p>;
  if (!rows) return <p>{t('Đang tải bản ghi…', 'Loading entries…')}</p>;
  const missing = source.entryIds.filter((id) => !rows.some((row) => row.id === id));
  return (
    <div className="cf-choices">
      {!rows.length && <p>{t('Chưa có bản ghi.', 'No entries yet.')}</p>}
      {rows.map((row) => (
        <label key={row.id} className="cf-check">
          <input
            type="checkbox"
            checked={source.entryIds.includes(row.id)}
            onChange={() => update({ entryIds: toggle(source.entryIds, row.id) })}
          />
          {entryCaption(row)}{' '}
          <code>
            {row.status} · {row.id.slice(-6)}
          </code>
        </label>
      ))}
      {missing.length > 0 && (
        <button
          type="button"
          onClick={() =>
            update({ entryIds: source.entryIds.filter((id) => !missing.includes(id)) })
          }
        >
          {t('Gỡ ID không còn tồn tại', 'Remove unavailable IDs')} ({missing.length})
        </button>
      )}
    </div>
  );
}

function SourceCard({
  type,
  source,
  update,
  remove,
  t,
}: {
  type?: CollectionDefinition;
  source: Source;
  update: (patch: Partial<Source>) => void;
  remove: () => void;
  t: Translate;
}) {
  const fields = type ? sourceFields(type) : [];
  const filters =
    type?.kind === 'custom'
      ? type.fields.filter((f) => ['boolean', 'text', 'number'].includes(f.schema.type))
      : [];
  const filter = filters.find((f) => f.id === source.filterFieldId);
  const stale = source.fieldIds.filter((id) => !fields.some((f) => f.id === id));
  return (
    <div className="cf-item">
      <div className="cf-title">
        <strong>
          {type?.name ?? t('Nguồn không còn tồn tại', 'Missing source')} <code>{type?.kind}</code>
        </strong>
        <button type="button" className="cf-link" onClick={remove}>
          <Unplug size={15} />
          {t('Gỡ nguồn', 'Disconnect')}
        </button>
      </div>
      {type && (
        <>
          <div className="cf-row">
            <label>
              {t('Quyền truy cập', 'Access')}
              <select
                value={source.access}
                onChange={(e) => update({ access: e.target.value as Source['access'] })}
              >
                <option value="private">{t('Riêng tư', 'Private')}</option>
                <option value="public">
                  {t('Công khai trên Project', 'Public on this project')}
                </option>
              </select>
            </label>
            <label>
              {t('Phạm vi bản ghi', 'Entry scope')}
              <select
                value={source.scope}
                onChange={(e) => update({ scope: e.target.value as Source['scope'] })}
              >
                <option value="selected">{t('Chọn từng bản ghi', 'Selected entries')}</option>
                <option value="published">
                  {t('Tất cả bản đã và sẽ xuất bản', 'All current and future published entries')}
                </option>
                {filters.length > 0 && (
                  <option value="equals">
                    {t('Lọc theo giá trị trường', 'Match a field value')}
                  </option>
                )}
                {type.kind === 'blog' && (
                  <option value="featured">
                    {t('Bài nổi bật đã xuất bản', 'Published featured posts')}
                  </option>
                )}
              </select>
            </label>
          </div>
          {source.scope === 'equals' && (
            <div className="cf-row">
              <label>
                {t('Trường lọc công khai', 'Public filter field')}
                <select
                  required
                  value={source.filterFieldId ?? ''}
                  onChange={(e) => {
                    const id = e.target.value;
                    const field = filters.find((f) => f.id === id);
                    update({
                      filterFieldId: id,
                      equals: field?.schema.type === 'text' ? '' : undefined,
                    });
                  }}
                >
                  <option value="">{t('Chọn trường', 'Choose field')}</option>
                  {filters.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label} · {f.key}
                    </option>
                  ))}
                </select>
              </label>
              {filter && (
                <label>
                  {t('Bằng', 'Equals')}
                  {filter.schema.type === 'boolean' ? (
                    <select
                      required
                      value={source.equals === undefined ? '' : String(source.equals)}
                      onChange={(e) =>
                        update({
                          equals: e.target.value === '' ? undefined : e.target.value === 'true',
                        })
                      }
                    >
                      <option value="">{t('Chọn giá trị', 'Choose value')}</option>
                      <option value="true">true</option>
                      <option value="false">false</option>
                    </select>
                  ) : (
                    <input
                      type={filter.schema.type === 'number' ? 'number' : 'text'}
                      step="any"
                      required={filter.schema.type === 'number'}
                      value={String(source.equals ?? '')}
                      onChange={(e) =>
                        update({
                          equals:
                            filter.schema.type === 'number'
                              ? e.target.value === ''
                                ? undefined
                                : e.target.valueAsNumber
                              : e.target.value,
                        })
                      }
                    />
                  )}
                </label>
              )}
              {filter && !source.fieldIds.includes(filter.id) && (
                <p role="alert">
                  {t(
                    'Chọn cả trường lọc trong danh sách quyền đọc bên dưới.',
                    'Grant read access to the filter field below.',
                  )}
                </p>
              )}
            </div>
          )}
          {source.scope === 'selected' && <EntryPicker source={source} update={update} t={t} />}
          <strong>{t('Trường được phép đọc', 'Readable fields')}</strong>
          {type.kind === 'blog' ? (
            <p>
              {t(
                'Bài công khai luôn có tiêu đề, nội dung và thông tin Blog. Chỉ các trường tùy chỉnh được duyệt ở Trường công khai mới chọn được tại đây.',
                'Public posts include the title, body and Blog metadata. Approve custom fields in Public fields first.',
              )}
            </p>
          ) : (
            <p>
              {t(
                'Chọn trường con để chia sẻ. Trường JSON chia sẻ toàn bộ giá trị. Liên kết không được công khai.',
                'Choose individual fields. JSON shares its entire value. Relations stay private.',
              )}
            </p>
          )}
          <div className="cf-choices">
            {!fields.length && <p>{t('Không có trường khả dụng.', 'No available fields.')}</p>}
            {fields.map((field) => (
              <label key={field.id} className="cf-check">
                <input
                  type="checkbox"
                  checked={source.fieldIds.includes(field.id)}
                  onChange={() => update({ fieldIds: toggle(source.fieldIds, field.id) })}
                />
                {field.label} <code>{field.path}</code>
              </label>
            ))}
            {stale.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  update({ fieldIds: source.fieldIds.filter((id) => !stale.includes(id)) })
                }
              >
                {t('Gỡ trường đã bị thu hồi', 'Remove revoked fields')} ({stale.length})
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function ProjectEditor({
  project,
  types,
  t,
  onDone,
  onEdit,
}: {
  project: Project;
  types: CollectionDefinition[];
  t: Translate;
  onDone: (p: Project) => void;
  onEdit: () => void;
}) {
  const [sources, setDraft] = useState(project.sources);
  function setSources(next: Source[]) {
    onEdit();
    setDraft(next);
  }
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [pick, setPick] = useState('');
  const remaining = types.filter((type) => !sources.some((s) => s.collectionId === type.id));
  const legacy = project.mode === 'legacy';
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        try {
          const response = await api.put<Project>('/projects/' + project.id + '/sources', {
            revision: project.revision,
            confirmLegacy: confirm,
            sources: sourcePayload(sources),
          });
          onDone(response.data);
        } catch (err) {
          setError(formError(err).message);
          setBusy(false);
        }
      }}
    >
      <fieldset className="cf-stack" disabled={busy}>
        <h2>
          {project.title} <code>/{project.slug}</code>
        </h2>
        <p>
          {t(
            'Chỉ bản ghi published từ nguồn công khai trên website đã xuất bản mới hiển thị. Gỡ nguồn không xóa dữ liệu gốc.',
            'Only published entries from public sources on published websites are visible. Disconnecting keeps the original data.',
          )}
        </p>
        {legacy && (
          <div className="cf-item">
            <strong>
              {t('Website cũ đang đọc Blog theo tác giả', 'Legacy site reads Blog posts by author')}
            </strong>
            <p>
              {t(
                'Khi lưu lần đầu, website chỉ dùng danh sách nguồn bên dưới. Nếu để trống, mọi bài Blog sẽ ẩn trên website này.',
                'The first save replaces author access with these sources. An empty list hides all posts on this site.',
              )}
            </p>
            <label className="cf-check">
              <input
                type="checkbox"
                checked={confirm}
                onChange={(e) => setConfirm(e.target.checked)}
              />
              {t('Xác nhận thay quyền cũ', 'Confirm replacing legacy access')}
            </label>
          </div>
        )}
        {sources.map((source) => (
          <SourceCard
            key={source.collectionId}
            source={source}
            t={t}
            type={types.find((type) => type.id === source.collectionId)}
            update={(patch) =>
              setSources(sources.map((s) => (s === source ? { ...s, ...patch } : s)))
            }
            remove={() => setSources(sources.filter((s) => s !== source))}
          />
        ))}
        {!sources.length && <p>{t('Danh sách nguồn trống.', 'No connected sources.')}</p>}
        <div className="cf-row">
          <label>
            {t('Kết nối Collection', 'Connect collection')}
            <select value={pick} onChange={(e) => setPick(e.target.value)}>
              <option value="">{t('Chọn Collection', 'Choose collection')}</option>
              {remaining.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name} · {type.kind}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            disabled={!pick}
            onClick={() => {
              setSources([...sources, newSource(pick)]);
              setPick('');
            }}
          >
            <Plus size={15} />
            {t('Thêm nguồn', 'Add source')}
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        <div className="cf-actions">
          <button type="submit" className="cf-primary" disabled={!!pick || (legacy && !confirm)}>
            {busy ? t('Đang lưu…', 'Saving…') : t('Lưu quyền Project', 'Save project access')}
          </button>
        </div>
      </fieldset>
    </form>
  );
}

export default function ProjectSourcesPage() {
  const { username, projectId } = useParams();
  const language = useUIStore((s) => s.language);
  const t: Translate = (vi, en) => (language === 'vi' ? vi : en);
  const [data, setData] = useState<{ projects: Project[]; types: CollectionDefinition[] }>();
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');
  const root = '/' + username + '/dashboard/collections';
  useEffect(() => {
    let active = true;
    Promise.all([api.get<Project[]>('/projects'), collections.list()])
      .then(([response, types]) => {
        if (active) setData({ projects: response.data, types });
      })
      .catch((err) => {
        if (active) setError(formError(err).message);
      });
    return () => {
      active = false;
    };
  }, []);
  const current = data?.projects.find((p) => p.id === projectId);
  const publicSources = current?.isPublished
    ? current.sources.filter(
        (s) => s.access === 'public' && data?.types.some((type) => type.id === s.collectionId),
      )
    : [];
  return (
    <main className="cf-page">
      <div className="cf-wrap">
        <Link className="cf-link" to={projectId ? root + '/projects' : root}>
          <ArrowLeft size={15} />
          {projectId ? t('Danh sách Project', 'Projects') : 'Collections'}
        </Link>
        <h1 className="cf-heading">{t('Nguồn dữ liệu Project', 'Project sources')}</h1>
        <section className="cf-panel">
          {error && <p role="alert">{error}</p>}
          {!error && !data && <p>{t('Đang tải…', 'Loading…')}</p>}
          {data && !projectId && (
            <>
              <p>
                {t(
                  'Chọn website để kiểm tra và cấp quyền đọc từng Collection.',
                  'Choose a site to review its collection access.',
                )}
              </p>
              {!data.projects.length && (
                <p>
                  {t(
                    'Hãy tạo Portfolio trên dashboard trước.',
                    'Create a portfolio on the dashboard first.',
                  )}
                </p>
              )}
              {data.projects.map((project) => (
                <Link className="cf-list" key={project.id} to={root + '/projects/' + project.id}>
                  <span>
                    <strong>{project.title}</strong>
                    <code>
                      /{project.slug} · {project.isPublished ? 'published' : 'draft'}
                    </code>
                  </span>
                  <small>
                    {project.mode === 'legacy'
                      ? t('Cần duyệt quyền cũ', 'Review legacy access')
                      : project.sources.length + t(' nguồn', ' sources')}
                  </small>
                  <ChevronRight size={16} />
                </Link>
              ))}
            </>
          )}
          {data && projectId && !current && (
            <p role="alert">{t('Không tìm thấy Project.', 'Project not found.')}</p>
          )}
          {data && current && (
            <>
              {saved === current.id && (
                <p role="status">{t('Đã lưu quyền Project.', 'Project access saved.')}</p>
              )}
              {publicSources.length > 0 && (
                <details>
                  <summary className="cf-link">
                    {t('API các nguồn đang công khai', 'Current public source APIs')}
                  </summary>
                  {publicSources.map((s) => {
                    const path =
                      '/public/user/' +
                      encodeURIComponent(username!) +
                      '/' +
                      encodeURIComponent(current.slug) +
                      '/sources/' +
                      s.collectionId +
                      '/entries';
                    return (
                      <a
                        className="cf-list"
                        target="_blank"
                        rel="noreferrer"
                        href={api.getUri({ url: path })}
                        key={s.collectionId}
                      >
                        <span>
                          <strong>
                            {data.types.find((type) => type.id === s.collectionId)?.name}
                          </strong>
                          <code>{path}</code>
                        </span>
                        <ChevronRight size={16} />
                      </a>
                    );
                  })}
                </details>
              )}
              <ProjectEditor
                key={current.id + '-' + current.revision}
                project={current}
                onEdit={() => setSaved('')}
                types={data.types}
                t={t}
                onDone={(next) => {
                  setData({
                    ...data,
                    projects: data.projects.map((p) => (p.id === next.id ? next : p)),
                  });
                  setSaved(next.id);
                }}
              />
            </>
          )}
        </section>
      </div>
    </main>
  );
}
