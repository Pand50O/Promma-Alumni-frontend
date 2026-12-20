import { notFound } from 'next/navigation';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { VotePollClient } from '@/components/VotePollClient';
import { fetchPublicPollDetail } from '@/lib/voteApi';

export const dynamic = 'force-dynamic';

interface VoteDetailPageProps {
  params: Promise<{ slug: string }>;
}

export default async function VoteDetailPage({ params }: VoteDetailPageProps) {
  const { slug } = await params;
  const poll = await fetchPublicPollDetail(slug);

  if (!poll) {
    notFound();
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />

      {/* Hero Banner (Figma 248:5736 - h-[327px]) */}
      <div className="relative h-[220px] sm:h-[280px] lg:h-[327px] w-full overflow-hidden bg-[#10213b]">
        <img
          src="/assets/login-banner.png"
          alt={poll.title}
          className="h-full w-full object-cover"
        />
      </div>

      <VotePollClient initialPoll={poll} />

      <Footer />
    </div>
  );
}
