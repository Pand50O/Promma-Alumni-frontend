import { VoteEditorForm } from '@/components/admin/VoteEditorForm';

interface AdminEditVotePageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminEditVotePage({ params }: AdminEditVotePageProps) {
  const { id } = await params;
  return <VoteEditorForm mode="edit" pollId={id} />;
}
