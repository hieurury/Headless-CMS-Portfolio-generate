import type { ReactNode } from 'react';
import { useLocation, useParams, useSearchParams } from 'react-router-dom';
import { Database, Files, FolderOpen, Globe, Table2 } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { useLibrary, collectionUrl } from './useLibrary';

export function Workspace({
  library,
  children,
  current,
  editor,
}: {
  library: ReturnType<typeof useLibrary>;
  children: ReactNode;
  current?: string;
  editor?: { label: string; returnTo: string };
}) {
  const { root, t, types, projects, projectError, typeError } = library;
  const { projectId } = useParams();
  const { pathname, search } = useLocation();
  const [params] = useSearchParams();
  const selected = params.get('collectionId') ?? params.get('type');
  const sources = pathname.startsWith(root + '/projects');
  const projectLabel = t('Nguồn dự án', 'Project sources');
  const heading = sources ? projectLabel : 'Collections';
  const overview = sources ? root + '/projects' : root;
  return (
    <DashboardLayout
      breadcrumbs={
        editor && current
          ? [
              { label: heading, to: overview },
              { label: current, to: editor.returnTo },
              { label: editor.label },
            ]
          : current
            ? [{ label: heading, to: overview }, { label: current }]
            : [{ label: heading }]
      }
      sidebar={{
        label: t('Quản lý dữ liệu', 'Manage data'),
        searchLabel: t('Tìm Collection hoặc dự án', 'Find a collection or project'),
        sections: [
          {
            label: t('Bản ghi', 'Entries'),
            to: root,
            active: !sources && !selected && !search,
            icon: <Database size={16} />,
            error: typeError,
            items: types?.map((type) => ({
              label: type.name,
              to: collectionUrl(root, type),
              icon: type.kind === 'blog' ? <Files size={15} /> : <Table2 size={15} />,
              active: !sources && selected === type.id,
            })),
          },
          {
            label: projectLabel,
            to: root + '/projects',
            active: sources && !projectId,
            icon: <FolderOpen size={16} />,
            error: projectError,
            items: projects?.map((p) => ({
              label: p.title,
              keywords: p.slug,
              to: root + '/projects/' + p.id,
              icon: <Globe size={15} />,
              active: projectId === p.id,
            })),
          },
        ],
      }}
    >
      {children}
    </DashboardLayout>
  );
}
