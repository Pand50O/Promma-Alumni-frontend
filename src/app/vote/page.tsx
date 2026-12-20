import Link from 'next/link';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import {
  fetchPublicPolls,
  formatRemainingTime,
  formatThaiShortDate,
  resolveMediaUrl,
} from '@/lib/voteApi';

export const dynamic = 'force-dynamic';

export default async function VoteListPage() {
  const polls = await fetchPublicPolls();

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />

      {/* Hero Banner */}
      <div className="relative flex h-[220px] sm:h-[280px] lg:h-[327px] w-full items-center justify-center overflow-hidden bg-[#10213b]">
        <img
          src="/assets/login-banner.png"
          alt="กิจกรรมโหวตและสำรวจความคิดเห็น"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'linear-gradient(180deg, rgba(16, 33, 59, 0.45) 0%, rgba(16, 33, 59, 0.78) 100%)',
          }}
        />
        <div className="relative z-10 mx-auto flex max-w-[1200px] flex-col items-center gap-3 px-5 text-center">
          <h1 className="font-bold text-[32px] sm:text-[42px] lg:text-[48px] leading-[1.2] text-white">
            กิจกรรมโหวตศิษย์เก่า
          </h1>
          <p className="text-[17px] sm:text-[20px] text-white/90">
            ร่วมแสดงความคิดเห็นและลงคะแนนในกิจกรรมต่างๆ ของสมาคมศิษย์เก่าโรงเรียนพรหมานุสรณ์จังหวัดเพชรบุรี
          </p>
        </div>
      </div>

      {/* Breadcrumb */}
      <div className="mx-auto w-full max-w-[1200px] px-5 sm:px-8 pt-8">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[16px] text-[#616161]">
          <Link href="/" className="hover:text-[#e0678a]">
            หน้าแรก
          </Link>
          <span>›</span>
          <span className="font-bold text-[#1f2022]">กิจกรรมโหวต</span>
        </nav>
      </div>

      {/* Poll List */}
      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-6 px-5 sm:px-8 pt-8 pb-[88px]">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {polls.map((poll) => {
            const previewImage = poll.options[0]?.imageUrl
              ? resolveMediaUrl(poll.options[0].imageUrl, '/assets/vote/shirt-1.png')
              : '/assets/vote/shirt-1.png';

            return (
              <Link
                key={poll.slug}
                href={`/vote/${poll.slug}`}
                className="group flex flex-col overflow-hidden rounded-[16px] border border-[#e2e4ec] bg-white shadow-[0px_4px_16px_0px_#0f213b12] transition-all hover:border-[#e0678a]"
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#fcf3ea]">
                  <img
                    src={previewImage}
                    alt={poll.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute left-4 top-4">
                    {poll.isOpen ? (
                      <span className="inline-flex items-center gap-2 rounded-full bg-[#e7f5ec] px-3.5 py-1 font-bold text-[14px] text-[#17693a]">
                        <span className="size-[7px] rounded-full bg-[#17693a]" />
                        เปิดรับการโหวต
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-2 rounded-full bg-[#f1f3f5] px-3.5 py-1 font-bold text-[14px] text-[#616161]">
                        <span className="size-[7px] rounded-full bg-[#616161]" />
                        ปิดรับการโหวตแล้ว
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-1 flex-col gap-3 p-6">
                  <h2 className="font-bold text-[22px] leading-[1.4] text-[#1f2022] transition-colors group-hover:text-[#e0678a]">
                    {poll.title}
                  </h2>
                  {poll.description && (
                    <p className="line-clamp-2 font-light text-[16px] leading-[1.6] text-[#616161]">
                      {poll.description}
                    </p>
                  )}
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[#eef0f5] pt-4 text-[14px] text-[#616161]">
                    <span>ปิดรับโหวต: {formatThaiShortDate(poll.endsAt)}</span>
                    <span className="font-bold text-[#c24a70]">
                      {poll.isOpen
                        ? `เหลือ ${formatRemainingTime(poll.endsAt, poll.isOpen)} • ร่วมโหวต →`
                        : 'ดูผลโหวต →'}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </main>

      <Footer />
    </div>
  );
}
