'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { DeleteNewsModal } from '@/components/admin/DeleteNewsModal';
import {
  adminApi,
  type AdminNewsRecord,
  type AdminTagRecord,
} from '@/lib/adminApi';
import { formatThaiShortDate } from '@/lib/api';

const PAGE_SIZE = 8;

function getFeaturedBadge(item: AdminNewsRecord): {
  type: 'PRIMARY' | 'SECONDARY' | null;
  label: string | null;
} {
  if (!item.featuredNews) return { type: null, label: null };
  if (item.featuredNews.displayOrder === 1) {
    return { type: 'PRIMARY', label: 'ข่าวเด่น' };
  }
  return {
    type: 'SECONDARY',
    label: `ข่าวรอง #${item.featuredNews.displayOrder - 1}`,
  };
}

export default function AdminNewsListPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [newsList, setNewsList] = useState<AdminNewsRecord[]>([]);
  const [tags, setTags] = useState<AdminTagRecord[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filters & Pagination
  const [search, setSearch] = useState('');
  const [tagFilter, setTagFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [page, setPage] = useState(1);

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState<AdminNewsRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const { user } = await adminApi.getMe();
      if (user.role !== 'ADMIN') {
        router.replace('/admin/login');
        return;
      }
      setAuthorized(true);

      const [items, tagItems] = await Promise.all([
        adminApi.listAllNews(),
        adminApi.listTags(),
      ]);
      setNewsList(items);
      setTags(tagItems);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('authentication') || msg.includes('401')) {
        router.replace('/admin/login');
        return;
      }
      setErrorMessage(msg || 'ไม่สามารถโหลดรายการข่าวสารได้');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Stats
  const stats = useMemo(() => {
    let published = 0;
    let scheduled = 0;
    let draft = 0;
    for (const item of newsList) {
      if (item.status === 'PUBLISHED') published++;
      else if (item.status === 'SCHEDULED') scheduled++;
      else draft++;
    }
    return { total: newsList.length, published, scheduled, draft };
  }, [newsList]);

  // Filtered + Sorted list
  const filteredNews = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = newsList.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (tagFilter !== 'ALL' && !(item.tags ?? []).some((t) => String(t.id) === tagFilter)) {
        return false;
      }
      if (q) {
        return (
          item.title.toLowerCase().includes(q) ||
          (item.summary ?? '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    list.sort((a, b) => {
      const timeA = new Date(a.publishedAt ?? a.createdAt).getTime();
      const timeB = new Date(b.publishedAt ?? b.createdAt).getTime();
      return sortOrder === 'desc' ? timeB - timeA : timeA - timeB;
    });

    return list;
  }, [newsList, search, tagFilter, statusFilter, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(filteredNews.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedNews = filteredNews.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const rangeStart = filteredNews.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(safePage * PAGE_SIZE, filteredNews.length);

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.deleteNews(deleteTarget.id);
      setNewsList((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'ลบข่าวไม่สำเร็จ');
    } finally {
      setDeleting(false);
    }
  }

  if (!authorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f5f6f9] text-[15px] text-[#616161]">
        กำลังตรวจสอบสิทธิ์ผู้ดูแลระบบ...
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col lg:flex-row bg-[#f5f6f9]">
      <AdminSidebar active="News" />

      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Bar */}
        <header className="z-30 border-b border-[#e2e4ec] bg-white px-5 sm:px-8 py-5 lg:sticky lg:top-0">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-bold text-[24px] sm:text-[26px] text-[#1f2022]">
                ข่าวสารและกิจกรรม
              </h1>
              <p className="text-[14px] font-light text-[#616161]">
                เพิ่ม แก้ไข หรือลบข่าวที่แสดงในหน้า “ข่าวสาร” ของเว็บไซต์
              </p>
            </div>

            <Link
              href="/admin/news/new"
              className="inline-flex h-[44px] items-center gap-[8px] rounded-[10px] bg-[#c24a70] px-[20px] font-bold text-[15px] text-white transition-colors hover:bg-[#e0678a]"
            >
              <img
                src="/assets/admin/icon-plus-white.svg"
                alt=""
                width={16}
                height={16}
                className="h-[16px] w-[16px]"
              />
              <span>เพิ่มข่าวใหม่</span>
            </Link>
          </div>

          {errorMessage && (
            <div className="mt-3 rounded-[10px] border border-[#f5c2cf] bg-[#fff3f6] px-4 py-2.5 text-[14px] font-medium text-[#b4234e]">
              {errorMessage}
            </div>
          )}
        </header>

        <main className="flex flex-col gap-6 px-5 sm:px-8 py-6">
          {/* Page Header Banner Card */}
          <section className="rounded-[14px] border border-[#e2e4ec] bg-white p-6">
            <h2 className="mb-1 font-bold text-[18px] text-[#1f2022]">ส่วนหัวของหน้า</h2>
            <p className="mb-3 text-[14px] font-medium text-[#464646]">ภาพแบนเนอร์</p>
            <div className="relative h-[160px] sm:h-[200px] w-full overflow-hidden rounded-[12px] bg-[#10213b]">
              <img
                src="/assets/login-banner.png"
                alt="แบนเนอร์หน้าข่าวสาร"
                className="h-full w-full object-cover"
              />
              <Link
                href="/admin"
                className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-[8px] bg-white/95 px-3 py-1.5 text-[13px] font-bold text-[#1f2022] shadow hover:bg-white hover:text-[#e0678a]"
              >
                <img
                  src="/assets/admin/icon-image.svg"
                  alt=""
                  width={15}
                  height={15}
                  className="h-[15px] w-[15px]"
                />
                <span>เปลี่ยนรูป</span>
              </Link>
            </div>
            <p className="mt-2 text-[12px] font-light text-[#616161]">
              แนะนำขนาด 1920 × 327 px · JPG, PNG ไม่เกิน 10 MB
            </p>
          </section>

          {/* 4 Stat Cards */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-[14px] border border-[#e2e4ec] bg-white px-5 py-4">
              <p className="text-[14px] font-light text-[#616161]">ข่าวทั้งหมด</p>
              <p className="mt-1 font-bold text-[32px] leading-tight text-[#1f2022]">
                {stats.total}
              </p>
            </div>
            <div className="rounded-[14px] border border-[#e2e4ec] bg-white px-5 py-4">
              <p className="text-[14px] font-light text-[#616161]">เผยแพร่แล้ว</p>
              <p className="mt-1 font-bold text-[32px] leading-tight text-[#17693a]">
                {stats.published}
              </p>
            </div>
            <div className="rounded-[14px] border border-[#e2e4ec] bg-white px-5 py-4">
              <p className="text-[14px] font-light text-[#616161]">ตั้งเวลาเผยแพร่</p>
              <p className="mt-1 font-bold text-[32px] leading-tight text-[#2c3882]">
                {stats.scheduled}
              </p>
            </div>
            <div className="rounded-[14px] border border-[#e2e4ec] bg-white px-5 py-4">
              <p className="text-[14px] font-light text-[#616161]">ฉบับร่าง</p>
              <p className="mt-1 font-bold text-[32px] leading-tight text-[#8a5a00]">
                {stats.draft}
              </p>
            </div>
          </section>

          {/* Table Card */}
          <section className="rounded-[14px] border border-[#e2e4ec] bg-white overflow-hidden">
            {/* Filter Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e2e4ec] px-5 py-4">
              <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[min(260px,100%)]">
                <div className="relative w-full sm:w-[320px]">
                  <img
                    src="/assets/admin/icon-search.svg"
                    alt=""
                    width={16}
                    height={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 h-[16px] w-[16px] -translate-y-1/2 opacity-60"
                  />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    placeholder="ค้นหาชื่อข่าว..."
                    className="h-[42px] w-full rounded-[10px] border border-[#c9ccd8] bg-white pl-10 pr-3 text-[14px] text-[#1f2022] placeholder:text-[#616161] focus:border-[#2c3882] focus:outline-none"
                  />
                </div>

                <select
                  aria-label="กรองตามหมวดหมู่"
                  value={tagFilter}
                  onChange={(e) => {
                    setTagFilter(e.target.value);
                    setPage(1);
                  }}
                  className="h-[42px] rounded-[10px] border border-[#c9ccd8] bg-white px-3.5 text-[14px] font-medium text-[#1f2022] focus:border-[#2c3882] focus:outline-none"
                >
                  <option value="ALL">หมวดหมู่: ทั้งหมด</option>
                  {tags.map((tag) => (
                    <option key={tag.id} value={String(tag.id)}>
                      หมวดหมู่: {tag.name}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="กรองตามสถานะ"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  className="h-[42px] rounded-[10px] border border-[#c9ccd8] bg-white px-3.5 text-[14px] font-medium text-[#1f2022] focus:border-[#2c3882] focus:outline-none"
                >
                  <option value="ALL">สถานะ: ทั้งหมด</option>
                  <option value="PUBLISHED">สถานะ: เผยแพร่แล้ว</option>
                  <option value="SCHEDULED">สถานะ: ตั้งเวลาเผยแพร่</option>
                  <option value="DRAFT">สถานะ: ฉบับร่าง</option>
                </select>
              </div>

              <select
                aria-label="เรียงลำดับ"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as 'desc' | 'asc')}
                className="h-[42px] rounded-[10px] border border-[#c9ccd8] bg-white px-3.5 text-[14px] font-medium text-[#1f2022] focus:border-[#2c3882] focus:outline-none"
              >
                <option value="desc">เรียง: ล่าสุดก่อน</option>
                <option value="asc">เรียง: เก่าสุดก่อน</option>
              </select>
            </div>

            {/* Table (จอแคบกว่า xl แสดงแต่ละแถวเป็นการ์ด) */}
            <div className="overflow-x-auto">
              <table className="block w-full border-collapse text-left xl:table xl:min-w-[880px]">
                <thead className="hidden xl:table-header-group">
                  <tr className="whitespace-nowrap border-b border-[#e2e4ec] bg-[#fafbfc] text-[13px] font-bold text-[#616161]">
                    <th className="px-5 py-3.5">ข่าว</th>
                    <th className="px-4 py-3.5">หมวดหมู่</th>
                    <th className="px-4 py-3.5">วันที่เผยแพร่</th>
                    <th className="px-4 py-3.5">สถานะ</th>
                    <th className="px-4 py-3.5">หน้าแรก</th>
                    <th className="px-5 py-3.5 text-right">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="block divide-y divide-[#eef0f5] xl:table-row-group">
                  {loading ? (
                    <tr className="block xl:table-row">
                      <td colSpan={6} className="block xl:table-cell py-12 text-center text-[15px] text-[#616161]">
                        กำลังโหลดรายการข่าวสาร...
                      </td>
                    </tr>
                  ) : paginatedNews.length === 0 ? (
                    <tr className="block xl:table-row">
                      <td colSpan={6} className="block xl:table-cell py-12 text-center text-[15px] text-[#616161]">
                        ไม่พบข่าวสารที่ตรงกับเงื่อนไข
                      </td>
                    </tr>
                  ) : (
                    paginatedNews.map((item) => {
                      const primaryTag = item.tags?.[0];
                      const featured = getFeaturedBadge(item);

                      return (
                        <tr
                          key={item.id}
                          className="flex flex-wrap items-center gap-x-3 gap-y-2 p-4 transition-colors hover:bg-[#faf9fd] xl:table-row xl:p-0"
                        >
                          {/* News Thumbnail + Title + Summary */}
                          <td className="w-full min-w-0 xl:max-w-0 xl:px-5 xl:py-4">
                            <Link
                              href={`/admin/news/${item.id}`}
                              className="group flex items-center gap-3.5"
                            >
                              <img
                                src={adminApi.resolveUrl(
                                  item.coverImageUrl,
                                  '/assets/featured-card.png'
                                )}
                                alt={item.title}
                                className="h-[52px] w-[82px] shrink-0 rounded-[6px] object-cover bg-[#f3f4f6]"
                              />
                              <div className="min-w-0">
                                <p className="line-clamp-2 break-words font-bold xl:block xl:truncate text-[15px] text-[#1f2022] transition-colors group-hover:text-[#e0678a]">
                                  {item.title}
                                </p>
                                <p className="truncate text-[13px] font-light text-[#616161]">
                                  {item.summary || 'ไม่มีคำโปรย'}
                                </p>
                              </div>
                            </Link>
                          </td>

                          {/* Category */}
                          <td
                            className={`whitespace-nowrap xl:px-4 xl:py-4 ${primaryTag ? '' : 'hidden xl:table-cell'}`}
                          >
                            {primaryTag ? (
                              <span
                                className="inline-flex items-center rounded-[4px] border-[1.5px] px-2.5 py-0.5 text-[13px] font-bold"
                                style={{
                                  borderColor: primaryTag.color,
                                  color: primaryTag.color,
                                }}
                              >
                                {primaryTag.name}
                              </span>
                            ) : (
                              <span className="text-[14px] text-[#9aa0ac]">—</span>
                            )}
                          </td>

                          {/* Published Date */}
                          <td
                            className={`whitespace-nowrap text-[14px] font-medium text-[#464646] xl:px-4 xl:py-4 ${
                              item.status === 'DRAFT' && !item.publishedAt ? 'hidden xl:table-cell' : ''
                            }`}
                          >
                            {item.status === 'DRAFT' && !item.publishedAt
                              ? '—'
                              : formatThaiShortDate(item.publishedAt ?? item.createdAt)}
                          </td>

                          {/* Status */}
                          <td className="whitespace-nowrap xl:px-4 xl:py-4">
                            {item.status === 'PUBLISHED' && (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e7f5ec] px-3 py-1 text-[13px] font-bold text-[#17693a]">
                                <span className="h-2 w-2 rounded-full bg-[#17693a]" />
                                เผยแพร่แล้ว
                              </span>
                            )}
                            {item.status === 'SCHEDULED' && (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e6e9f5] px-3 py-1 text-[13px] font-bold text-[#2c3882]">
                                <span className="h-2 w-2 rounded-full bg-[#2c3882]" />
                                ตั้งเวลาเผยแพร่
                              </span>
                            )}
                            {item.status === 'DRAFT' && (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fff4dc] px-3 py-1 text-[13px] font-bold text-[#8a5a00]">
                                <span className="h-2 w-2 rounded-full bg-[#d98a00]" />
                                ฉบับร่าง
                              </span>
                            )}
                          </td>

                          {/* Homepage Featured Badge */}
                          <td
                            className={`whitespace-nowrap xl:px-4 xl:py-4 ${featured.type ? '' : 'hidden xl:table-cell'}`}
                          >
                            {featured.type === 'PRIMARY' ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#c24a70] px-2.5 py-1 text-[13px] font-bold text-white">
                                <img
                                  src="/assets/admin/icon-star.svg"
                                  alt=""
                                  width={13}
                                  height={13}
                                  className="h-[13px] w-[13px]"
                                />
                                {featured.label}
                              </span>
                            ) : featured.type === 'SECONDARY' ? (
                              <span className="inline-flex items-center rounded-full bg-[#e6e9f5] px-2.5 py-1 text-[13px] font-bold text-[#2c3882]">
                                {featured.label}
                              </span>
                            ) : (
                              <span className="text-[14px] text-[#9aa0ac]">—</span>
                            )}
                          </td>

                          {/* Actions: Edit + Delete */}
                          <td className="ml-auto whitespace-nowrap text-right xl:px-5 xl:py-4">
                            <div className="inline-flex items-center gap-2">
                              <Link
                                href={`/admin/news/${item.id}`}
                                title="แก้ไขข่าว"
                                aria-label={`แก้ไขข่าว ${item.title}`}
                                className="flex h-[34px] w-[34px] items-center justify-center rounded-[8px] border border-[#e2e4ec] bg-white transition-colors hover:border-[#2c3882] hover:bg-[#f4f6fd]"
                              >
                                <img
                                  src="/assets/admin/icon-pencil.svg"
                                  alt=""
                                  width={16}
                                  height={16}
                                  className="h-[16px] w-[16px]"
                                />
                              </Link>
                              <button
                                type="button"
                                title="ลบข่าว"
                                aria-label={`ลบข่าว ${item.title}`}
                                onClick={() => setDeleteTarget(item)}
                                className="flex h-[34px] w-[34px] items-center justify-center rounded-[8px] border border-[#f5c2cf] bg-white transition-colors hover:bg-[#fde8eb] cursor-pointer"
                              >
                                <img
                                  src="/assets/admin/icon-trash.svg"
                                  alt=""
                                  width={16}
                                  height={16}
                                  className="h-[16px] w-[16px]"
                                />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e2e4ec] px-5 py-4 text-[14px] text-[#616161]">
              <p>
                แสดง {rangeStart}–{rangeEnd} จาก {filteredNews.length} ข่าว
              </p>

              <div className="flex items-center gap-1.5">
                {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPage(p)}
                    className={`flex h-[34px] min-w-[34px] items-center justify-center rounded-[8px] px-2.5 text-[14px] font-bold transition-colors cursor-pointer ${
                      p === safePage
                        ? 'bg-[#e0678a] text-white'
                        : 'border border-[#e2e4ec] bg-white text-[#464646] hover:border-[#e0678a] hover:text-[#e0678a]'
                    }`}
                  >
                    {p}
                  </button>
                ))}
                {safePage < totalPages && (
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="flex h-[34px] items-center gap-1 rounded-[8px] border border-[#e2e4ec] bg-white px-3 text-[14px] font-medium text-[#464646] hover:border-[#e0678a] hover:text-[#e0678a] cursor-pointer"
                  >
                    <span>ถัดไป ›</span>
                  </button>
                )}
              </div>
            </div>
          </section>
        </main>
      </div>

      {/* Delete Confirmation Modal */}
      <DeleteNewsModal
        open={Boolean(deleteTarget)}
        newsTitle={deleteTarget?.title ?? ''}
        featuredLabel={deleteTarget ? getFeaturedBadge(deleteTarget).label : null}
        deleting={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
