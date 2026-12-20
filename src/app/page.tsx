import { ActivityCalendarSection } from '@/components/ActivityCalendarSection';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { HeroBanner } from '@/components/HeroBanner';
import { NewsSection } from '@/components/NewsSection';
import { fetchHomeBanners, fetchHomeFeaturedNews } from '@/lib/api';
import { fetchPublicNewsList } from '@/lib/newsApi';
import { fetchPublicPolls } from '@/lib/voteApi';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [banners, featuredNews, polls, newsResult] = await Promise.all([
    fetchHomeBanners(),
    fetchHomeFeaturedNews(),
    fetchPublicPolls({ allowFallback: false }),
    fetchPublicNewsList({ limit: 100 }),
  ]);
  // The calendar does not show article bodies, so keep them out of the page payload
  const calendarNews = newsResult.items.map((item) => ({ ...item, body: '', attachments: [] }));

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex flex-1 flex-col gap-[48px] pb-[72px]">
        <HeroBanner banners={banners} />
        <NewsSection
          primary={featuredNews.primary}
          secondary={featuredNews.secondary}
        />
        <ActivityCalendarSection news={calendarNews} polls={polls} />
      </main>
      <Footer />
    </div>
  );
}
