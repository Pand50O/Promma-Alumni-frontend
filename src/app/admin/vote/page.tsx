'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import {
  adminApi,
  type AdminPollRecord,
  type AdminPollVoteRecord,
} from '@/lib/adminApi';
import { formatThaiShortDate } from '@/lib/api';

function formatThaiDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${formatThaiShortDate(iso)} ${hh}:${mm} น.`;
}

export default function AdminVoteListPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [polls, setPolls] = useState<AdminPollRecord[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OPEN' | 'CLOSED' | 'DRAFT'>('ALL');

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState<AdminPollRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Results & Voter list modal
  const [resultsPoll, setResultsPoll] = useState<AdminPollRecord | null>(null);
  const [votesLoading, setVotesLoading] = useState(false);
  const [votesList, setVotesList] = useState<AdminPollVoteRecord[]>([]);
  const [votesError, setVotesError] = useState<string | null>(null);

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

      const items = await adminApi.listAllPolls();
      setPolls(items);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('authentication') || msg.includes('401')) {
        router.replace('/admin/login');
        return;
      }
      setErrorMessage(msg || 'ไม่สามารถโหลดรายการกิจกรรมโหวตได้');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const stats = useMemo(() => {
    let open = 0;
    let closed = 0;
    let draft = 0;
    let totalVotes = 0;
    for (const poll of polls) {
      totalVotes += poll.totalVotes ?? 0;
      if (poll.status === 'DRAFT') draft++;
      else if (poll.isOpen) open++;
      else closed++;
    }
    return { total: polls.length, open, closed, draft, totalVotes };
  }, [polls]);

  const filteredPolls = useMemo(() => {
    const q = search.trim().toLowerCase();
    return polls.filter((poll) => {
      if (statusFilter === 'OPEN' && !poll.isOpen) return false;
      if (statusFilter === 'DRAFT' && poll.status !== 'DRAFT') return false;
      if (statusFilter === 'CLOSED' && (poll.status === 'DRAFT' || poll.isOpen)) return false;
      if (q) {
        return (
          poll.title.toLowerCase().includes(q) ||
          (poll.description ?? '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [polls, search, statusFilter]);

  async function handleOpenResults(poll: AdminPollRecord) {
    setResultsPoll(poll);
    setVotesLoading(true);
    setVotesError(null);
    setVotesList([]);
    try {
      const records = await adminApi.listPollVotes(poll.id);
      setVotesList(records);
    } catch (err) {
      setVotesError(err instanceof Error ? err.message : 'ไม่สามารถโหลดรายชื่อผู้โหวตได้');
    } finally {
      setVotesLoading(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.deletePoll(deleteTarget.id);
      setPolls((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'ลบกิจกรรมโหวตไม่สำเร็จ');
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
      <AdminSidebar active="Vote" />

      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Bar */}
        <header className="z-30 border-b border-[#e2e4ec] bg-white px-5 sm:px-8 py-5 lg:sticky lg:top-0">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="font-bold text-[24px] sm:text-[26px] text-[#1f2022]">
                  จัดการกิจกรรมโหวต
                </h1>
                <span className="inline-flex items-center rounded-full border border-[#f3c6d3] bg-[#fff0f4] px-3 py-0.5 text-[13px] font-bold text-[#c24a70]">
                  โหวต
                </span>
              </div>
              <p className="mt-0.5 text-[14px] font-light text-[#616161]">
                สร้าง แก้ไข เปิด/ปิดรับโหวต และตรวจสอบผลคะแนนรวมถึงรายชื่อศิษย์เก่าที่ร่วมโหวต
              </p>
            </div>

            <Link
              href="/admin/vote/new"
              className="inline-flex h-[44px] items-center gap-[8px] rounded-[10px] bg-[#c24a70] px-[20px] font-bold text-[15px] text-white transition-colors hover:bg-[#e0678a]"
            >
              <img
                src="/assets/admin/icon-plus-white.svg"
                alt=""
                width={16}
                height={16}
                className="h-[16px] w-[16px]"
              />
              <span>สร้างโหวตใหม่</span>
            </Link>
          </div>

          {errorMessage && (
            <div className="mt-3 rounded-[10px] border border-[#f5c2cf] bg-[#fff3f6] px-4 py-2.5 text-[14px] font-medium text-[#b4234e]">
              {errorMessage}
            </div>
          )}
        </header>

        <main className="flex flex-col gap-6 px-5 sm:px-8 py-6">
          {/* 4 Stat Cards */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-[14px] border border-[#e2e4ec] bg-white px-5 py-4">
              <p className="text-[14px] font-light text-[#616161]">กิจกรรมโหวตทั้งหมด</p>
              <p className="mt-1 font-bold text-[32px] leading-tight text-[#1f2022]">
                {stats.total}
              </p>
            </div>
            <div className="rounded-[14px] border border-[#e2e4ec] bg-white px-5 py-4">
              <p className="text-[14px] font-light text-[#616161]">กำลังเปิดรับโหวต</p>
              <p className="mt-1 font-bold text-[32px] leading-tight text-[#17693a]">
                {stats.open}
              </p>
            </div>
            <div className="rounded-[14px] border border-[#e2e4ec] bg-white px-5 py-4">
              <p className="text-[14px] font-light text-[#616161]">ปิดรับโหวตแล้ว</p>
              <p className="mt-1 font-bold text-[32px] leading-tight text-[#616161]">
                {stats.closed}
              </p>
            </div>
            <div className="rounded-[14px] border border-[#e2e4ec] bg-white px-5 py-4">
              <p className="text-[14px] font-light text-[#616161]">คะแนนโหวตรวมทั้งหมด</p>
              <p className="mt-1 font-bold text-[32px] leading-tight text-[#c24a70]">
                {stats.totalVotes.toLocaleString('th-TH')}
              </p>
            </div>
          </section>

          {/* Filter & Poll List Card */}
          <section className="rounded-[14px] border border-[#e2e4ec] bg-white overflow-hidden">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e2e4ec] px-5 py-4">
              <div className="relative flex-1 min-w-[220px] max-w-[380px]">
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
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="ค้นหาชื่อกิจกรรมโหวต..."
                  className="h-[42px] w-full rounded-[10px] border border-[#c9ccd8] bg-white pl-10 pr-3 text-[14px] text-[#1f2022] placeholder:text-[#616161] focus:border-[#2c3882] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { key: 'ALL', label: 'ทั้งหมด' },
                    { key: 'OPEN', label: 'กำลังเปิดโหวต' },
                    { key: 'CLOSED', label: 'ปิดรับโหวต' },
                    { key: 'DRAFT', label: 'ฉบับร่าง' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setStatusFilter(tab.key)}
                    className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
                      statusFilter === tab.key
                        ? 'bg-[#2c3882] text-white'
                        : 'border border-[#e2e4ec] bg-white text-[#464646] hover:border-[#e0678a] hover:text-[#e0678a]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="p-12 text-center text-[15px] text-[#616161]">
                กำลังโหลดรายการกิจกรรมโหวต...
              </div>
            ) : filteredPolls.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 p-12 text-center">
                <p className="text-[16px] font-medium text-[#464646]">
                  ยังไม่มีกิจกรรมโหวตในระบบ
                </p>
                <p className="text-[14px] font-light text-[#616161]">
                  กดปุ่ม &ldquo;สร้างโหวตใหม่&rdquo; เพื่อสร้างโพลพร้อมตัวเลือกรูปภาพให้ศิษย์เก่าเข้ามาร่วมโหวต
                </p>
                <Link
                  href="/admin/vote/new"
                  className="mt-1 inline-flex items-center gap-2 rounded-[10px] bg-[#c24a70] px-5 py-2.5 text-[14px] font-bold text-white hover:bg-[#e0678a]"
                >
                  + สร้างโหวตใหม่
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-[#eef0f5]">
                {filteredPolls.map((poll) => {
                  const previewImg = poll.options[0]?.imageUrl
                    ? adminApi.resolveUrl(poll.options[0].imageUrl, '/assets/vote/shirt-1.png')
                    : '/assets/vote/shirt-1.png';

                  return (
                    <div
                      key={poll.id}
                      className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 px-5 py-4 hover:bg-[#fafbfd] transition-colors"
                    >
                      <div className="flex items-start gap-4 min-w-0 flex-1">
                        <div className="h-[72px] w-[72px] shrink-0 overflow-hidden rounded-[10px] border border-[#e2e4ec] bg-[#fcf3ea]">
                          <img
                            src={previewImg}
                            alt={poll.title}
                            className="h-full w-full object-cover"
                          />
                        </div>

                        <div className="flex flex-col gap-1.5 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center rounded-full border border-[#f3c6d3] bg-[#fff0f4] px-2.5 py-0.5 text-[12px] font-bold text-[#c24a70]">
                              โหวต
                            </span>
                            {poll.status === 'DRAFT' ? (
                              <span className="rounded-full bg-[#fff4dc] px-2.5 py-0.5 text-[12px] font-bold text-[#8a5a00]">
                                ฉบับร่าง
                              </span>
                            ) : poll.isOpen ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e7f5ec] px-2.5 py-0.5 text-[12px] font-bold text-[#17693a]">
                                <span className="size-1.5 rounded-full bg-[#17693a]" />
                                เปิดรับการโหวต
                              </span>
                            ) : (
                              <span className="rounded-full bg-[#f1f3f5] px-2.5 py-0.5 text-[12px] font-bold text-[#616161]">
                                ปิดรับโหวตแล้ว
                              </span>
                            )}
                            <span className="text-[12px] font-medium text-[#2c3882]">
                              {poll.options.length} ตัวเลือก
                            </span>
                          </div>

                          <Link
                            href={`/admin/vote/${poll.id}`}
                            className="truncate font-bold text-[17px] text-[#1f2022] hover:text-[#e0678a]"
                          >
                            {poll.title}
                          </Link>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] font-light text-[#616161]">
                            <span>
                              ช่วงโหวต: {formatThaiShortDate(poll.startsAt)} –{' '}
                              {formatThaiShortDate(poll.endsAt)}
                            </span>
                            <span className="font-medium text-[#1f2022]">
                              ผู้ร่วมโหวต: {(poll.totalVotes ?? 0).toLocaleString('th-TH')} เสียง
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleOpenResults(poll)}
                          className="inline-flex h-[36px] items-center gap-1.5 rounded-[8px] border border-[#2c3882] bg-white px-3 text-[13px] font-bold text-[#2c3882] transition-colors hover:border-[#e0678a] hover:text-[#e0678a] cursor-pointer"
                        >
                          <span>ดูผล &amp; รายชื่อ</span>
                        </button>

                        <Link
                          href={`/vote/${poll.slug}`}
                          target="_blank"
                          className="inline-flex h-[36px] items-center gap-1.5 rounded-[8px] border border-[#d6d9e2] bg-white px-3 text-[13px] font-medium text-[#464646] transition-colors hover:border-[#e0678a] hover:text-[#e0678a]"
                        >
                          <img
                            src="/assets/admin/icon-eye.svg"
                            alt=""
                            width={15}
                            height={15}
                            className="h-[15px] w-[15px]"
                          />
                          <span>ดูหน้าโหวต</span>
                        </Link>

                        <Link
                          href={`/admin/vote/${poll.id}`}
                          className="inline-flex h-[36px] items-center gap-1.5 rounded-[8px] border border-[#d6d9e2] bg-white px-3 text-[13px] font-medium text-[#1f2022] transition-colors hover:border-[#e0678a] hover:text-[#e0678a]"
                        >
                          <img
                            src="/assets/admin/icon-pencil.svg"
                            alt=""
                            width={14}
                            height={14}
                            className="h-[14px] w-[14px]"
                          />
                          <span>แก้ไข</span>
                        </Link>

                        <button
                          type="button"
                          title="ลบกิจกรรมโหวต"
                          onClick={() => setDeleteTarget(poll)}
                          className="inline-flex h-[36px] w-[36px] items-center justify-center rounded-[8px] border border-[#f5c2cf] bg-[#fff5f8] transition-colors hover:bg-[#fce7ef] cursor-pointer"
                        >
                          <img
                            src="/assets/admin/icon-trash.svg"
                            alt="ลบ"
                            width={15}
                            height={15}
                            className="h-[15px] w-[15px]"
                          />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </main>
      </div>

      {/* Results & Voters Modal */}
      {resultsPoll && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setResultsPoll(null)}
        >
          <div
            className="flex max-h-[88vh] w-full max-w-[820px] flex-col overflow-hidden rounded-[16px] bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#e2e4ec] px-6 py-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#fff0f4] px-2.5 py-0.5 text-[12px] font-bold text-[#c24a70]">
                    ผลคะแนนโหวต
                  </span>
                  <span className="text-[13px] text-[#616161]">
                    รวม {(resultsPoll.totalVotes ?? 0).toLocaleString('th-TH')} เสียง
                  </span>
                </div>
                <h2 className="mt-1 truncate font-bold text-[20px] text-[#1f2022]">
                  {resultsPoll.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setResultsPoll(null)}
                className="flex size-9 items-center justify-center rounded-full hover:bg-[#f5f6f9] cursor-pointer"
              >
                <img src="/assets/admin/icon-x.svg" alt="ปิด" width={16} height={16} />
              </button>
            </div>

            <div className="flex flex-1 flex-col gap-6 overflow-y-auto p-6">
              {/* Option Vote Breakdown */}
              <div className="flex flex-col gap-3">
                <h3 className="font-bold text-[16px] text-[#1f2022]">สรุปคะแนนแต่ละตัวเลือก</h3>
                {resultsPoll.options.map((opt, idx) => (
                  <div
                    key={opt.id}
                    className="flex flex-col gap-1.5 rounded-[10px] border border-[#eef0f5] bg-[#fafbfc] p-3.5"
                  >
                    <div className="flex items-center justify-between gap-3 text-[14px]">
                      <span className="font-bold text-[#1f2022]">
                        แบบที่ {idx + 1}: {opt.label}
                      </span>
                      <span className="shrink-0 font-bold text-[#c24a70]">
                        {(opt.voteCount ?? 0).toLocaleString('th-TH')} เสียง ({opt.percentage ?? 0}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#e6e9f2]">
                      <div
                        className="h-full rounded-full bg-[#c24a70]"
                        style={{ width: `${Math.min(100, opt.percentage ?? 0)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Voter Records Table */}
              <div className="flex flex-col gap-3">
                <h3 className="font-bold text-[16px] text-[#1f2022]">
                  รายชื่อผู้ร่วมโหวต ({votesList.length})
                </h3>
                {votesLoading ? (
                  <p className="py-6 text-center text-[14px] text-[#616161]">
                    กำลังโหลดรายชื่อผู้โหวต...
                  </p>
                ) : votesError ? (
                  <div className="rounded-[10px] border border-[#f5c2cf] bg-[#fff3f6] px-4 py-3 text-[14px] text-[#b4234e]">
                    {votesError}
                  </div>
                ) : votesList.length === 0 ? (
                  <p className="rounded-[10px] border border-dashed border-[#d6d9e2] py-8 text-center text-[14px] text-[#616161]">
                    ยังไม่มีผู้ร่วมโหวตในหัวข้อนี้
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-[10px] border border-[#e2e4ec]">
                    <table className="w-full text-left text-[14px]">
                      <thead className="bg-[#f9fafb] text-[13px] text-[#616161]">
                        <tr>
                          <th className="px-4 py-2.5 font-bold">ชื่อ-นามสกุล</th>
                          <th className="px-4 py-2.5 font-bold">รุ่น</th>
                          <th className="px-4 py-2.5 font-bold">เบอร์โทรศัพท์</th>
                          <th className="px-4 py-2.5 font-bold">ตัวเลือกที่โหวต</th>
                          <th className="px-4 py-2.5 font-bold">เวลา</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#eef0f5] text-[#1f2022]">
                        {votesList.map((v) => (
                          <tr key={v.id}>
                            <td className="px-4 py-2.5 font-medium whitespace-nowrap">
                              {v.firstName} {v.lastName}
                            </td>
                            <td className="px-4 py-2.5 whitespace-nowrap">รุ่น {v.generation}</td>
                            <td className="px-4 py-2.5 whitespace-nowrap">{v.phone}</td>
                            <td className="px-4 py-2.5">
                              แบบที่ {v.option.displayOrder} · {v.option.label}
                            </td>
                            <td className="px-4 py-2.5 text-[13px] text-[#616161] whitespace-nowrap">
                              {formatThaiDateTime(v.createdAt)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => !deleting && setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-[440px] rounded-[16px] bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-bold text-[20px] text-[#1f2022]">ยืนยันการลบกิจกรรมโหวต</h2>
            <p className="mt-2 text-[15px] text-[#464646]">
              คุณต้องการลบหัวข้อโหวต{' '}
              <span className="font-bold text-[#1f2022]">&ldquo;{deleteTarget.title}&rdquo;</span>{' '}
              ใช่หรือไม่? คะแนนโหวตและรายชื่อผู้โหวตทั้งหมดในหัวข้อนี้จะถูกลบถาวร
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="h-[42px] rounded-[10px] border border-[#c9ccd8] bg-white px-5 text-[14px] font-bold text-[#1f2022] hover:bg-[#f6f7fb] cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="h-[42px] rounded-[10px] bg-[#dc2626] px-5 text-[14px] font-bold text-white hover:bg-[#b91c1c] disabled:opacity-50 cursor-pointer"
              >
                {deleting ? 'กำลังลบ...' : 'ลบกิจกรรมโหวต'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
