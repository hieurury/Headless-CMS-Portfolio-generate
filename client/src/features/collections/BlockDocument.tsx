import { lazy, Suspense, type ComponentProps } from 'react';
import { LoadingState } from '../../components/shared/Feedback';
import { useUIStore } from '../../store/uiStore';

const BlockNote = lazy(() => import('../../pages/editor/components/BlockNote'));

export function BlockDocument(props: ComponentProps<typeof BlockNote>) {
  const vi = useUIStore((s) => s.language === 'vi');
  return (
    <Suspense fallback={<LoadingState label={vi ? 'Đang tải nội dung…' : 'Loading content…'} />}>
      <BlockNote {...props} />
    </Suspense>
  );
}
