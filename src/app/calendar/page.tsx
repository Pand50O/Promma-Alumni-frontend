import { CalendarPageClient } from '@/components/CalendarPageClient';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { fetchPublicNewsList, fetchPublicTags } from '@/lib/newsApi';
import { fetchPublicPolls } from '@/lib/voteApi';

export const dynamic = 'force-dynamic';

export default async function CalendarPage() {
  const [polls, tags, newsResult] = await Promise.all([
    fetchPublicPolls({ allowFallback: false }),
    fetchPublicTags(),
    fetchPublicNewsList({ limit: 100 }),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <CalendarPageClient
        initialPolls={polls}
        initialTags={tags}
        initialNews={newsResult.items}
      />
      <Footer />
    </div>
  );
}
