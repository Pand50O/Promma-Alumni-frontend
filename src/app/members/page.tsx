import type { Metadata } from 'next';
import { MemberGrid, PresidentCard } from '@/components/CommitteeCards';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { fetchCommitteeMembers, fetchMembersBanner, resolveMediaUrl } from '@/lib/api';
import { COMMITTEE_TERM, groupCommittee } from '@/lib/committee';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'คณะกรรมการบริหาร | สมาคมศิษย์เก่าโรงเรียนพรหมานุสรณ์จังหวัดเพชรบุรี',
};

export default async function MembersPage() {
  const [members, banner] = await Promise.all([fetchCommitteeMembers(), fetchMembersBanner()]);
  const { president, executives, committee, advisors } = groupCommittee(members);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex-1">
        <img
          src={resolveMediaUrl(banner, '/assets/members/hero.webp')}
          alt="อาคารเรียนโรงเรียนพรหมานุสรณ์จังหวัดเพชรบุรี"
          width={1920}
          height={327}
          className="h-[200px] w-full object-cover md:h-[260px] xl:h-[327px]"
        />

        <section className="flex flex-col items-center gap-[8px] px-6 pb-[48px] pt-[56px] text-center lg:pb-[72px] lg:pt-[88px]">
          <h1 className="text-[34px] font-bold leading-[1.2] tracking-[0.02em] text-[#1f2022] lg:text-[48px]">
            คณะกรรมการบริหาร
          </h1>
          <p className="text-[18px] font-light leading-[1.6] text-[#464646] lg:text-[20px]">
            สมาคมศิษย์เก่าโรงเรียนพรหมานุสรณ์จังหวัดเพชรบุรี วาระปี {COMMITTEE_TERM}
          </p>
        </section>

        <section
          aria-label="ผู้บริหาร"
          className="flex flex-col items-center gap-[64px] bg-[#f9f9f9] px-6 pb-[72px] pt-[56px] lg:gap-[96px] lg:pb-[104px] lg:pt-[88px]"
        >
          {president && <PresidentCard member={president} />}
          <MemberGrid members={executives} />
        </section>

        <section
          aria-label="กรรมการ"
          className="flex flex-col items-center bg-white px-6 pb-[80px] pt-[64px] lg:pb-[120px] lg:pt-[96px]"
        >
          <MemberGrid members={committee} />
        </section>

        {advisors.length > 0 && (
          <section
            aria-label="ที่ปรึกษาสมาคม"
            className="flex flex-col items-center gap-[40px] bg-[#f9f9f9] px-6 pb-[80px] pt-[64px] lg:pb-[120px] lg:pt-[96px]"
          >
            <h2 className="text-[28px] font-bold leading-[1.2] text-[#1f2022] lg:text-[36px]">
              ที่ปรึกษาสมาคม
            </h2>
            <MemberGrid members={advisors} />
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}
