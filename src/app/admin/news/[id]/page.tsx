import { NewsEditorForm } from '@/components/admin/NewsEditorForm';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminEditNewsPage({ params }: PageProps) {
  const { id } = await params;
  return <NewsEditorForm mode="edit" newsId={id} />;
}
