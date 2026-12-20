import Link from 'next/link';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import {
  fetchPublicNewsList,
  fetchPublicTags,
  formatThaiShortDate,
  resolveMediaUrl,
} from '@/lib/newsApi';
import { fetchPublicPolls, type PublicPoll } from '@/lib/voteApi';

export const dynamic = 'force-dynamic';

interface NewsPageProps {
  searchParams: Promise<{
    q?: string;
    tag?: string;
    page?: string;
    order?: string;
  }>;
}

export default async function PublicNewsListPage({ searchParams }: NewsPageProps) {
  const sp = await searchParams;
  const query = sp.q?.trim() ?? '';
  const activeTag = sp.tag?.trim() ?? '';
  const page = Math.max(1, Number(sp.page ?? 1) || 1);
  const order = sp.order === 'asc' ? 'asc' : 'desc';

  const isVoteOnly = activeTag === 'vote';

  const [{ items, meta }, tags, allPolls] = await Promise.all([
    isVoteOnly
      ? Promise.resolve({
          items: [],
          meta: { page: 1, limit: 12, total: 0, totalPages: 1 },
        })
      : fetchPublicNewsList({
          q: query || undefined,
          tag: activeTag || undefined,
          page,
          limit: 12,
          order,
        }),
    fetchPublicTags(),
    !activeTag || isVoteOnly ? fetchPublicPolls() : Promise.resolve([] as PublicPoll[]),
  ]);

  const matchingPolls = allPolls.filter((poll) => {
    if (!query) return true;
    const qLower = query.toLowerCase();
    return (
      poll.title.toLowerCase().includes(qLower) ||
      (poll.description ?? '').toLowerCase().includes(qLower)
    );
  });

  const showPolls = isVoteOnly || (!activeTag && page === 1);
  const displayedPolls = showPolls ? matchingPolls : [];

  function buildHref(overrides: { q?: string; tag?: string; page?: number; order?: string }) {
    const next = new URLSearchParams();
    const nextQ = overrides.q !== undefined ? overrides.q : query;
    const nextTag = overrides.tag !== undefined ? overrides.tag : activeTag;
    const nextPage = overrides.page !== undefined ? overrides.page : 1;
    const nextOrder = overrides.order !== undefined ? overrides.order : order;

    if (nextQ) next.set('q', nextQ);
    if (nextTag) next.set('tag', nextTag);
    if (nextPage > 1) next.set('page', String(nextPage));
    if (nextOrder !== 'desc') next.set('order', nextOrder);

    const qs = next.toString();
    return qs ? `/news?${qs}` : '/news';
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />

      {/* Top School Banner (327px matching Figma 388:12455) */}
      <div className="relative h-[200px] sm:h-[260px] lg:h-[327px] w-full overflow-hidden bg-[#10213b]">
        <img
          src="/assets/login-banner.png"
          alt="ข่าวสารสมาคมศิษย์เก่าโรงเรียนพรหมานุสรณ์จังหวัดเพชรบุรี"
          className="h-full w-full object-cover"
        />
      </div>

      <main className="mx-auto flex w-full max-w-[1590px] flex-1 flex-col px-5 sm:px-8 lg:px-12 2xl:px-0 pt-[48px] pb-[88px]">
        {/* Page Heading */}
        <h1 className="mb-6 font-bold text-[36px] lg:text-[48px] leading-[1.2] tracking-[0.96px] text-[#1f2022]">
          ข่าวสาร
        </h1>

        {/* Category Filter Tabs + Search Bar */}
        <div className="mb-10 flex flex-wrap items-center justify-between gap-4 border-b border-[#e4e7ee] pb-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href={buildHref({ tag: '', page: 1 })}
              className={`rounded-full px-4 py-1.5 text-[16px] font-medium transition-colors ${
                !activeTag
                  ? 'bg-[#c24a70] font-bold text-white'
                  : 'border border-[#e2e4ec] bg-white text-[#464646] hover:border-[#e0678a] hover:text-[#e0678a]'
              }`}
            >
              ทั้งหมด
            </Link>
            <Link
              href={buildHref({ tag: 'vote', page: 1 })}
              className={`rounded-full px-4 py-1.5 text-[16px] font-medium transition-colors ${
                isVoteOnly
                  ? 'bg-[#c24a70] font-bold text-white'
                  : 'border border-[#f3c6d3] bg-[#fff5f8] text-[#c24a70] hover:border-[#e0678a] hover:text-[#e0678a]'
              }`}
            >
              โหวต
            </Link>
            {tags.map((tag) => {
              const isSelected = activeTag === tag.slug || activeTag === String(tag.id);
              return (
                <Link
                  key={tag.id}
                  href={buildHref({ tag: tag.slug, page: 1 })}
                  className={`rounded-full px-4 py-1.5 text-[16px] font-medium transition-colors ${
                    isSelected
                      ? 'bg-[#c24a70] font-bold text-white'
                      : 'border border-[#e2e4ec] bg-white text-[#464646] hover:border-[#e0678a] hover:text-[#e0678a]'
                  }`}
                >
                  {tag.name}
                </Link>
              );
            })}
          </div>

          <form action="/news" method="GET" className="flex items-center gap-2">
            {activeTag && <input type="hidden" name="tag" value={activeTag} />}
            <input
              type="text"
              name="q"
              defaultValue={query}
              placeholder="ค้นหาข่าวสาร..."
              className="h-[42px] w-[220px] sm:w-[280px] rounded-[10px] border border-[#c9ccd8] bg-white px-4 text-[15px] text-[#1f2022] placeholder:text-[#616161] focus:border-[#2c3882] focus:outline-none"
            />
            <button
              type="submit"
              className="h-[42px] rounded-[10px] bg-[#2c3882] px-4 text-[15px] font-bold text-white transition-colors hover:bg-[#e0678a] cursor-pointer"
            >
              ค้นหา
            </button>
          </form>
        </div>

        {/* 3-Column News & Vote Card Grid */}
        {items.length === 0 && displayedPolls.length === 0 ? (
          <div className="rounded-[16px] border border-dashed border-[#c9ccd8] bg-[#faf9fd] py-20 text-center">
            <p className="font-bold text-[20px] text-[#1f2022]">
              {isVoteOnly ? 'ยังไม่มีกิจกรรมโหวตในขณะนี้' : 'ยังไม่มีข่าวสารในหมวดหมู่นี้'}
            </p>
            <p className="mt-2 text-[16px] font-light text-[#616161]">
              {isVoteOnly
                ? 'สามารถสร้างกิจกรรมโหวตใหม่ได้จากหน้า Admin (/admin/vote)'
                : 'ลองเลือกหมวดหมู่อื่น หรือเพิ่มข่าวใหม่ได้จากหน้า Admin'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-[36px] xl:gap-x-[51px] gap-y-[44px]">
            {displayedPolls.map((poll) => {
              const previewImage = poll.options[0]?.imageUrl
                ? resolveMediaUrl(poll.options[0].imageUrl, '/assets/vote/shirt-1.png')
                : '/assets/vote/shirt-1.png';
              return (
                <article
                  key={`poll-${poll.slug}`}
                  className="group flex flex-col overflow-hidden rounded-[8px] border border-[#f3c6d3] bg-white transition-shadow hover:shadow-md"
                >
                  <Link
                    href={`/vote/${poll.slug}`}
                    className="relative block aspect-[496/279] w-full overflow-hidden bg-[#fcf3ea]"
                  >
                    <img
                      src={previewImage}
                      alt={poll.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <span
                      className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[13px] font-bold ${
                        poll.isOpen
                          ? 'bg-[#e7f5ec] text-[#17693a]'
                          : 'bg-[#f1f3f5] text-[#616161]'
                      }`}
                    >
                      <span
                        className={`size-1.5 rounded-full ${
                          poll.isOpen ? 'bg-[#17693a]' : 'bg-[#616161]'
                        }`}
                      />
                      {poll.isOpen ? 'เปิดรับการโหวต' : 'ปิดรับโหวตแล้ว'}
                    </span>
                  </Link>

                  <div className="flex flex-1 flex-col gap-[10px] px-[20px] pt-[20px] pb-[24px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center rounded-[4px] border-[1.5px] border-[#c24a70] bg-[#fff5f8] px-[10px] py-[2px] font-bold text-[14px] text-[#c24a70]">
                        โหวต
                      </span>
                      <time className="font-medium text-[16px] text-[#464646] whitespace-nowrap">
                        ปิดรับ {formatThaiShortDate(poll.endsAt)}
                      </time>
                    </div>

                    <Link href={`/vote/${poll.slug}`}>
                      <h2 className="line-clamp-2 font-bold text-[22px] leading-[1.55] text-[#1f2022] transition-colors group-hover:text-[#e0678a]">
                        {poll.title}
                      </h2>
                    </Link>

                    <p className="line-clamp-2 font-medium text-[16px] leading-[1.6] text-[#464646]">
                      {poll.description ?? ''}
                    </p>
                  </div>
                </article>
              );
            })}

            {items.map((item) => {
              const primaryTag = item.tags?.[0];
              return (
                <article
                  key={item.id}
                  className="group flex flex-col overflow-hidden rounded-[8px] border border-[#eef0f5] bg-white transition-shadow hover:shadow-md"
                >
                  <Link
                    href={`/news/${item.slug}`}
                    className="block aspect-[496/279] w-full overflow-hidden bg-[#f3f4f6]"
                  >
                    <img
                      src={resolveMediaUrl(item.coverImageUrl, '/assets/featured-card.png')}
                      alt={item.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </Link>

                  <div className="flex flex-1 flex-col gap-[10px] px-[20px] pt-[20px] pb-[24px]">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="inline-flex items-center rounded-[4px] border-[1.5px] px-[10px] py-[2px] font-bold text-[14px]"
                        style={{
                          borderColor: primaryTag?.color ?? '#60a5fa',
                          color: primaryTag?.color ?? '#60a5fa',
                        }}
                      >
                        {primaryTag?.name ?? 'ข่าวประชาสัมพันธ์'}
                      </span>
                      <time className="font-medium text-[16px] text-[#464646] whitespace-nowrap">
                        {formatThaiShortDate(item.publishedAt ?? item.createdAt)}
                      </time>
                    </div>

                    <Link href={`/news/${item.slug}`}>
                      <h2 className="line-clamp-2 font-bold text-[22px] leading-[1.55] text-[#1f2022] transition-colors group-hover:text-[#e0678a]">
                        {item.title}
                      </h2>
                    </Link>

                    <p className="line-clamp-2 font-medium text-[16px] leading-[1.6] text-[#464646]">
                      {item.summary ?? ''}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {meta.totalPages > 1 && (
          <div className="mt-12 flex items-center justify-center gap-2">
            {Array.from({ length: meta.totalPages }, (_, i) => i + 1).map((p) => (
              <Link
                key={p}
                href={buildHref({ page: p })}
                className={`flex h-[38px] min-w-[38px] items-center justify-center rounded-[8px] px-3 text-[15px] font-bold transition-colors ${
                  p === meta.page
                    ? 'bg-[#e0678a] text-white'
                    : 'border border-[#e2e4ec] bg-white text-[#464646] hover:border-[#e0678a] hover:text-[#e0678a]'
                }`}
              >
                {p}
              </Link>
            ))}
            {meta.page < meta.totalPages && (
              <Link
                href={buildHref({ page: meta.page + 1 })}
                className="flex h-[38px] items-center rounded-[8px] border border-[#e2e4ec] bg-white px-4 text-[15px] font-medium text-[#464646] hover:border-[#e0678a] hover:text-[#e0678a]"
              >
                ถัดไป ›
              </Link>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
