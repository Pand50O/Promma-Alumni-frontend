'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { DeleteMemberModal, MemberFormModal } from '@/components/admin/MemberModals';
import { BannerCard, CARD_TITLE_CLASS, imageError } from '@/components/admin/PageEditor';
import { adminApi, type AdminMemberRecord } from '@/lib/adminApi';
import { resolveMediaUrl } from '@/lib/api';
import { COMMITTEE_TERM, groupCommittee } from '@/lib/committee';

const GROUP_NOTICE = 'ยังจัดลำดับกลุ่มไม่ได้ หน้าเว็บไซต์เรียงกลุ่มตามตำแหน่งแบบคงที่';

type GroupKey = 'president' | 'executives' | 'committee' | 'advisors';

const GROUPS: { key: GroupKey; title: string }[] = [
  { key: 'president', title: 'ประธานสมาคม' },
  { key: 'executives', title: 'ฝ่ายบริหาร' },
  { key: 'committee', title: 'กรรมการ' },
  { key: 'advisors', title: 'ที่ปรึกษาสมาคม' },
];

const SQUARE_CLASS =
  'flex size-[32px] shrink-0 cursor-pointer items-center justify-center rounded-[8px] border border-[#e2e4ec] bg-white disabled:cursor-default disabled:opacity-40';

export default function AdminCommitteePage() {
  const router = useRouter();
  const [members, setMembers] = useState<AdminMemberRecord[] | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [dragged, setDragged] = useState<{ group: GroupKey; id: number } | null>(null);
  /** undefined = ปิด, null = เพิ่มใหม่ */
  const [editing, setEditing] = useState<AdminMemberRecord | null | undefined>(undefined);
  const [deleting, setDeleting] = useState<AdminMemberRecord | null>(null);

  const reload = useCallback(async () => {
    setMembers(await adminApi.listCommitteeMembers());
  }, []);

  useEffect(() => {
    async function load() {
      try {
        const { user } = await adminApi.getMe();
        if (user.role !== 'ADMIN') return router.replace('/admin/login');
        await reload();
        setBanner((await adminApi.getMembersPage())?.bannerImageUrl ?? null);
      } catch {
        setNotice('โหลดข้อมูลไม่สำเร็จ ลองรีเฟรชหน้าอีกครั้ง');
      }
    }
    void load();
  }, [reload, router]);

  const grouped = groupCommittee(members ?? []);
  const lists: Record<GroupKey, AdminMemberRecord[]> = {
    president: grouped.president ? [grouped.president] : [],
    executives: grouped.executives,
    committee: grouped.committee,
    advisors: grouped.advisors,
  };
  /** ลำดับตามที่แสดงบนหน้า ใช้เป็นเลข "ลำดับที่" และ displayOrder */
  const ordered = GROUPS.flatMap(({ key }) => lists[key]);

  async function move(group: GroupKey, id: number, toIndex: number) {
    const list = [...lists[group]];
    const from = list.findIndex((m) => m.id === id);
    if (busy || from < 0 || toIndex < 0 || toIndex >= list.length || from === toIndex) return;
    list.splice(toIndex, 0, ...list.splice(from, 1));
    const next = GROUPS.flatMap(({ key }) => (key === group ? list : lists[key]));

    setBusy(true);
    setNotice(null);
    setMembers(next);
    try {
      for (const [index, member] of next.entries()) {
        if (member.displayOrder !== index + 1) {
          await adminApi.updateCommitteeMember(member.id, { displayOrder: index + 1 });
        }
      }
    } catch (err) {
      setNotice(`บันทึกลำดับไม่สำเร็จ: ${err instanceof Error ? err.message : ''}`);
    }
    await reload().catch(() => undefined);
    setBusy(false);
  }

  async function pickBanner(file: File) {
    const error = imageError(file);
    if (error) return setNotice(error);
    setNotice('กำลังอัปโหลดภาพแบนเนอร์...');
    try {
      const { fileUrl } = await adminApi.uploadImage(file);
      await adminApi.saveMembersBanner(fileUrl);
      setBanner(fileUrl);
      setNotice('บันทึกภาพแบนเนอร์แล้ว');
    } catch (err) {
      setNotice(`เปลี่ยนภาพแบนเนอร์ไม่สำเร็จ: ${err instanceof Error ? err.message : ''}`);
    }
  }

  async function closeAndReload() {
    await reload();
    setEditing(undefined);
    setDeleting(null);
    setNotice(null);
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f6f9] lg:flex-row">
      <AdminSidebar active="Member" />
      <main className="min-w-0 flex-1">
        <header className="z-30 border-b border-[#e2e4ec] bg-white px-[16px] py-[24px] sm:px-[32px] lg:sticky lg:top-0">
          <div className="flex flex-wrap items-center gap-[12px]">
            <div className="flex min-w-0 flex-1 basis-[320px] flex-col gap-[4px]">
              <h1 className="text-[28px] font-bold leading-normal text-[#1f2022]">คณะกรรมการบริหาร</h1>
              <p className="text-[15px] font-light text-[#616161]">
                เพิ่ม แก้ไข และจัดลำดับรายชื่อคณะกรรมการที่แสดงในหน้า “เกี่ยวกับสมาชิก” ของเว็บไซต์
              </p>
            </div>
            <a
              href="/members"
              target="_blank"
              rel="noreferrer"
              className="flex h-[44px] items-center gap-[8px] rounded-[10px] border border-[#c9ccd8] bg-white px-[18px] text-[16px] font-medium text-[#1f2022] hover:bg-[#f5f6f9]"
            >
              <img src="/assets/admin/about-eye.svg" alt="" width={18} height={18} />
              ดูหน้าเว็บไซต์
            </a>
            <button
              type="button"
              onClick={() => setEditing(null)}
              disabled={!members}
              className="flex h-[44px] cursor-pointer items-center gap-[8px] rounded-[10px] bg-[#c24a70] px-[18px] text-[16px] font-bold text-white hover:bg-[#e0678a] disabled:cursor-default disabled:opacity-60"
            >
              <img src="/assets/admin/icon-plus-white.svg" alt="" width={18} height={18} />
              เพิ่มกรรมการ
            </button>
          </div>
          {notice && (
            <p
              role="alert"
              className="mt-[12px] rounded-[10px] bg-[#fff4dc] px-[16px] py-[10px] text-[14px] font-medium text-[#8a5a00]"
            >
              {notice}
            </p>
          )}
        </header>

        <div className="flex flex-col gap-[28px] px-[16px] pb-[48px] pt-[32px] sm:px-[32px]">
          <BannerCard
            src={resolveMediaUrl(banner, '/assets/members/hero.webp')}
            onPick={pickBanner}
          />

          <div className="flex flex-wrap items-center gap-[16px] rounded-[14px] border border-[#e2e4ec] bg-white px-[20px] py-[16px]">
            <label htmlFor="committee-term" className="text-[16px] font-medium text-[#464646]">
              วาระ
            </label>
            <div className="relative w-[260px] max-w-full">
              <select
                id="committee-term"
                defaultValue={COMMITTEE_TERM}
                className="h-[44px] w-full cursor-pointer appearance-none rounded-[10px] border border-[#c9ccd8] bg-white pl-[16px] pr-[40px] text-[16px] font-medium text-[#1f2022]"
              >
                <option value={COMMITTEE_TERM}>วาระปี {COMMITTEE_TERM}</option>
              </select>
              <img
                src="/assets/admin/committee-chev.svg"
                alt=""
                width={18}
                height={18}
                className="pointer-events-none absolute right-[14px] top-[13px]"
              />
            </div>
            <p className="rounded-full bg-[#e7f5ec] px-[12px] py-[4px] text-[14px] font-medium text-[#17693a]">
              แสดงบนเว็บไซต์อยู่
            </p>
            <p className="ml-auto flex items-center gap-[8px] text-[15px] text-[#464646]">
              <img src="/assets/admin/committee-users.svg" alt="" width={18} height={18} />
              ทั้งหมด {ordered.length} คน
            </p>
          </div>

          {members &&
            GROUPS.map(({ key, title }, groupIndex) => {
              const list = lists[key];
              const showAddCard = key === 'committee' || key === 'advisors' || list.length === 0;
              return (
                <section
                  key={key}
                  aria-label={title}
                  className="flex flex-col gap-[16px] rounded-[16px] border border-[#e2e4ec] bg-white px-[16px] pb-[24px] pt-[16px] sm:px-[24px]"
                >
                  <div className="flex flex-wrap items-center gap-[12px]">
                    <span className="flex size-[32px] shrink-0 items-center justify-center rounded-[8px] bg-[#f5f6f9]">
                      <img src="/assets/admin/committee-grip.svg" alt="" width={18} height={18} />
                    </span>
                    <h2 className={CARD_TITLE_CLASS}>{title}</h2>
                    {key !== 'president' && (
                      <span className="rounded-full bg-[#e6e9f5] px-[10px] py-[2px] text-[14px] font-bold text-[#2c3882]">
                        {list.length} คน
                      </span>
                    )}
                    {key === 'advisors' && list.length === 0 && (
                      <span className="rounded-full bg-[#fbeaf0] px-[10px] py-[2px] text-[13px] font-bold text-[#c24a70]">
                        เพิ่มใหม่
                      </span>
                    )}
                    <div className="ml-auto flex gap-[12px]">
                      <button
                        type="button"
                        aria-label={`ย้ายกลุ่ม${title}ขึ้น`}
                        disabled={groupIndex === 0}
                        onClick={() => setNotice(GROUP_NOTICE)}
                        className={SQUARE_CLASS}
                      >
                        <img src="/assets/admin/committee-up.svg" alt="" width={18} height={18} />
                      </button>
                      <button
                        type="button"
                        aria-label={`ย้ายกลุ่ม${title}ลง`}
                        disabled={groupIndex === GROUPS.length - 1}
                        onClick={() => setNotice(GROUP_NOTICE)}
                        className={SQUARE_CLASS}
                      >
                        <img src="/assets/admin/committee-chev.svg" alt="" width={18} height={18} />
                      </button>
                    </div>
                  </div>

                  <ul className="flex flex-wrap gap-[10px]">
                    {list.map((member, index) => (
                      <li
                        key={member.id}
                        draggable={!busy && list.length > 1}
                        onDragStart={(e) => {
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData('text/plain', String(member.id));
                          setDragged({ group: key, id: member.id });
                        }}
                        onDragEnd={() => setDragged(null)}
                        onDragOver={(e) => {
                          if (dragged?.group === key) e.preventDefault();
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          if (dragged?.group === key) void move(key, dragged.id, index);
                        }}
                        className={`flex w-full flex-col gap-[12px] rounded-[14px] border border-[#e2e4ec] bg-white p-[12px] sm:w-[299px] ${dragged?.id === member.id ? 'opacity-50' : ''}`}
                      >
                        <div className="relative h-[320px] overflow-hidden rounded-[10px]">
                          <img
                            src={resolveMediaUrl(member.imageUrl, '/assets/logo.png')}
                            alt={member.name}
                            draggable={false}
                            className="size-full object-cover"
                          />
                          <button
                            type="button"
                            aria-label={`ลากเพื่อจัดลำดับ ${member.name} หรือกดปุ่มลูกศรซ้าย/ขวา`}
                            onKeyDown={(e) => {
                              if (e.key === 'ArrowLeft') void move(key, member.id, index - 1);
                              if (e.key === 'ArrowRight') void move(key, member.id, index + 1);
                            }}
                            className="absolute left-[10px] top-[10px] flex size-[32px] cursor-grab items-center justify-center rounded-[8px] bg-white/90 drop-shadow-[0px_2px_3px_#0000001f]"
                          >
                            <img src="/assets/admin/committee-grip.svg" alt="" width={18} height={18} />
                          </button>
                        </div>
                        <div className="flex flex-col items-start gap-[8px] px-[4px]">
                          <p title={member.name} className="w-full truncate text-[20px] font-bold leading-[1.6] text-[#1f2022]">
                            {member.name}
                          </p>
                          <p className="rounded-full bg-[#eef0f3] px-[12px] py-[4px] text-[14px] font-medium text-[#464646]">
                            {member.position}
                          </p>
                        </div>
                        <div className="h-px bg-[#e2e4ec]" />
                        <div className="flex items-center justify-between">
                          <p className="text-[14px] font-light text-[#616161]">
                            ลำดับที่ {ordered.indexOf(member) + 1}
                          </p>
                          <div className="flex gap-[8px]">
                            <button
                              type="button"
                              aria-label={`แก้ไข ${member.name}`}
                              onClick={() => setEditing(member)}
                              className="flex size-[36px] cursor-pointer items-center justify-center rounded-[8px] border border-[#c9ccd8] bg-white hover:bg-[#f5f6f9]"
                            >
                              <img src="/assets/admin/committee-pencil.svg" alt="" width={18} height={18} />
                            </button>
                            <button
                              type="button"
                              aria-label={`ลบ ${member.name}`}
                              onClick={() => setDeleting(member)}
                              className="flex size-[36px] cursor-pointer items-center justify-center rounded-[8px] border border-[#f1c4cc] bg-white hover:bg-[#fde8eb]"
                            >
                              <img src="/assets/admin/about-trash.svg" alt="" width={18} height={18} />
                            </button>
                          </div>
                        </div>
                      </li>
                    ))}
                    {showAddCard && (
                      <li className="w-full sm:w-[299px]">
                        <button
                          type="button"
                          onClick={() => setEditing(null)}
                          className="flex h-[485px] w-full cursor-pointer flex-col items-center justify-center gap-[12px] rounded-[14px] border-[1.5px] border-dashed border-[#c9ccd8] bg-white p-[24px] hover:border-[#c24a70]"
                        >
                          <span className="flex size-[56px] items-center justify-center rounded-full bg-[#fbeaf0]">
                            <img src="/assets/admin/committee-plus-card.svg" alt="" width={26} height={26} />
                          </span>
                          <span className="text-[18px] font-bold text-[#c24a70]">เพิ่มกรรมการ</span>
                          <span className="text-center text-[14px] font-light text-[#616161]">
                            อัปโหลดรูป ใส่ชื่อ และเลือกตำแหน่ง
                          </span>
                        </button>
                      </li>
                    )}
                  </ul>
                </section>
              );
            })}
        </div>
      </main>

      {editing !== undefined && (
        <MemberFormModal
          member={editing}
          president={grouped.president}
          onClose={() => setEditing(undefined)}
          onSaved={closeAndReload}
        />
      )}
      {deleting && (
        <DeleteMemberModal member={deleting} onClose={() => setDeleting(null)} onDeleted={closeAndReload} />
      )}
    </div>
  );
}
