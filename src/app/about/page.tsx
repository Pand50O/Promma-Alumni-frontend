import type { Metadata } from 'next';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { fetchAboutPage, resolveMediaUrl } from '@/lib/api';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'ความเป็นมาของสมาคม | สมาคมศิษย์เก่าโรงเรียนพรหมานุสรณ์จังหวัดเพชรบุรี',
};

export default async function AboutPage() {
  const { bannerImageUrl, events } = await fetchAboutPage();

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex-1">
        <img
          src={resolveMediaUrl(bannerImageUrl)}
          alt="อาคารเรียนโรงเรียนพรหมานุสรณ์จังหวัดเพชรบุรี"
          width={1920}
          height={327}
          className="h-[200px] w-full object-cover md:h-[260px] xl:h-[327px]"
        />

        <section className="flex flex-col items-center gap-[48px] px-6 pb-[80px] pt-[56px] lg:gap-[72px] lg:pb-[128px] lg:pt-[88px]">
          <div className="flex flex-col items-center gap-[8px] text-center">
            <h1 className="text-[34px] font-bold leading-[1.2] tracking-[0.02em] text-[#1f2022] lg:text-[48px]">
              ความเป็นมาของสมาคม
            </h1>
            <p className="text-[18px] font-light leading-[1.6] text-[#464646] lg:text-[20px]">
              จากการพบปะของศิษย์เก่า สู่การรวมตัวเพื่อโรงเรียน
            </p>
          </div>

          <div className="flex w-full max-w-[1440px] flex-col gap-[72px] lg:gap-[120px]">
            {events.map((item, index) => (
              <article
                key={`${item.year}-${index}`}
                className={`flex flex-col-reverse gap-[32px] lg:items-center lg:gap-[48px] 2xl:gap-[96px] ${
                  index % 2 === 0 ? 'lg:flex-row' : 'lg:flex-row-reverse'
                }`}
              >
                <div className="flex min-w-0 flex-col gap-[16px] break-words lg:flex-1">
                  <p className="text-[32px] font-bold leading-[1.2] tracking-[0.015em] text-[#c24a70] lg:text-[40px]">
                    พ.ศ. {item.year}
                  </p>
                  <h2 className="text-[24px] font-bold leading-[1.6] tracking-[0.015em] text-[#1f2022] lg:text-[32px]">
                    {item.title}
                  </h2>
                  {/* html ถูกกรองที่ backend ให้เหลือเฉพาะ p, strong, em, br */}
                  <div
                    className="text-justify text-[18px] font-light leading-[1.8] text-[#464646] lg:text-[20px] [&>p+p]:mt-[16px] [&>p]:indent-[40px]"
                    dangerouslySetInnerHTML={{ __html: item.html }}
                  />
                </div>

                {/* ช่องรูปในดีไซน์ 644x444: รูป 620x420 เว้นขอบนอกและขอบล่าง 24px */}
                {item.imageUrl && (
                  <div
                    className={`lg:w-[44.72%] lg:shrink-0 lg:pb-[24px] ${
                      index % 2 === 0 ? 'lg:pr-[24px]' : 'lg:pl-[24px]'
                    }`}
                  >
                    <img
                      src={resolveMediaUrl(item.imageUrl)}
                      alt={item.imageAlt ?? item.title}
                      width={620}
                      height={420}
                      className="aspect-[620/420] h-auto w-full object-cover"
                    />
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
