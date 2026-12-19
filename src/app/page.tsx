import { ActivityCalendarSection } from '@/components/ActivityCalendarSection';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { HeroBanner } from '@/components/HeroBanner';
import { NewsSection } from '@/components/NewsSection';
import { WelcomePopup } from '@/components/WelcomePopup';
import { fetchHomeBanners, fetchHomeFeaturedNews, fetchHomePopups } from '@/lib/api';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [banners, featuredNews, popups] = await Promise.all([
    fetchHomeBanners(),
    fetchHomeFeaturedNews(),
    fetchHomePopups(),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <WelcomePopup popups={popups} />
      <Header />
      <main className="flex flex-1 flex-col gap-[48px] pb-[72px]">
        <HeroBanner banners={banners} />
        <NewsSection
          primary={featuredNews.primary}
          secondary={featuredNews.secondary}
        />
        <ActivityCalendarSection />
      </main>
      <Footer />
    </div>
  );
}
