'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import {
  AboutEventForm,
  MAX_STORY_LENGTH,
  type AboutEventDraft,
} from '@/components/admin/AboutEventForm';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { toAboutPageData, type AboutPageRecord } from '@/lib/aboutContent';
import { adminApi } from '@/lib/adminApi';
import { resolveMediaUrl } from '@/lib/api';

interface PageState {
  bannerUrl: string;
  events: AboutEventDraft[];
}

function toPageState(record: AboutPageRecord | null): PageState {
  const data = toAboutPageData(record);
  return {
    bannerUrl: data.bannerImageUrl,
    events: data.events.map((item, index) => ({
      id: index + 1,
      year: item.year,
      title: item.title,
      html: item.html,
      text: Array.from(new DOMParser().parseFromString(item.html, 'text/html').body.children)
        .map((node) => node.textContent ?? '')
        .join('\n'),
      imageUrl: item.imageUrl,
    })),
  };
}

function formatUpdatedAt(iso: string) {
  const date = new Date(iso);
  const day = date.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });
  const time = date.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
  return `แก้ไขล่าสุด ${day} เวลา ${time} น.`;
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const CARD_CLASS = 'rounded-[14px] border border-[#e2e4ec] bg-white p-[16px] sm:p-[24px]';
const CARD_TITLE_CLASS = 'text-[20px] font-bold leading-[1.6] tracking-[0.005em] text-[#1f2022]';
const ICON_BUTTON_CLASS =
  'flex size-[36px] cursor-pointer items-center justify-center rounded-[8px] border bg-white hover:bg-[#f5f6f9]';

function isSameEvent(a: AboutEventDraft, b: AboutEventDraft) {
  return (
    a.year === b.year && a.title === b.title && a.html === b.html && a.imageUrl === b.imageUrl
  );
}

function imageError(file: File) {
  if (!['image/jpeg', 'image/png'].includes(file.type)) return 'รองรับเฉพาะไฟล์ JPG หรือ PNG';
  if (file.size > MAX_IMAGE_BYTES) return 'ไฟล์ต้องมีขนาดไม่เกิน 5 MB';
  return null;
}

export default function AdminAboutPage() {
  const router = useRouter();
  /** ข้อมูลล่าสุดฝั่งเซิร์ฟเวอร์ เป็น null จนกว่าจะโหลดสำเร็จ (กันบันทึกเนื้อหาตั้งต้นทับของจริง) */
  const [saved, setSaved] = useState<PageState | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [bannerUrl, setBannerUrl] = useState('');
  const [events, setEvents] = useState<AboutEventDraft[]>([]);
  const [editing, setEditing] = useState<AboutEventDraft | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const apply = useCallback((record: AboutPageRecord | null) => {
    const state = toPageState(record);
    setSaved(state);
    setBannerUrl(state.bannerUrl);
    setEvents(state.events);
    setUpdatedAt(record?.updatedAt ?? null);
  }, []);

  useEffect(() => {
    async function load() {
      try {
        const { user } = await adminApi.getMe();
        if (user.role !== 'ADMIN') return router.replace('/admin/login');
        apply(await adminApi.getAboutPage());
      } catch {
        setLoadError(true);
      }
    }
    void load();
  }, [apply, router]);

  const unsavedCount = saved
    ? (bannerUrl !== saved.bannerUrl ? 1 : 0) +
      events.filter((event) => {
        const original = saved.events.find((item) => item.id === event.id);
        return !original || !isSameEvent(original, event);
      }).length +
      saved.events.filter((item) => !events.some((event) => event.id === item.id)).length
    : 0;

  const isNew = editing !== null && !events.some((event) => event.id === editing.id);
  const rows = isNew ? [...events, editing] : events;

  function isFormDirty() {
    if (!editing) return false;
    const stored = events.find((event) => event.id === editing.id);
    return stored
      ? !isSameEvent(stored, editing)
      : Boolean(editing.year || editing.title || editing.text || editing.imageUrl);
  }

  /** ถามก่อนทิ้งข้อมูลในฟอร์มที่ยังไม่ได้กดบันทึกช่วงเวลา */
  function canLeaveForm() {
    return !isFormDirty() || window.confirm('ทิ้งการแก้ไขในช่วงเวลาที่เปิดอยู่หรือไม่?');
  }

  function openForm(event: AboutEventDraft) {
    if (editing?.id === event.id || !canLeaveForm()) return;
    setFormError(null);
    setEditing({ ...event });
  }

  function addEvent() {
    if (isNew || !canLeaveForm()) return;
    setFormError(null);
    setEditing({
      id: Math.max(0, ...events.map((event) => event.id)) + 1,
      year: '',
      title: '',
      html: '',
      text: '',
      imageUrl: null,
    });
  }

  function removeEvent(event: AboutEventDraft) {
    if (!window.confirm(`ลบช่วงเวลา “${event.title}” หรือไม่?`)) return;
    setEvents((prev) => prev.filter((item) => item.id !== event.id));
    if (editing?.id === event.id) setEditing(null);
    setNotice(null);
  }

  function saveEvent() {
    if (!editing) return;
    if (editing.year.length !== 4) return setFormError('กรอกปี พ.ศ. 4 หลัก');
    if (!editing.title.trim()) return setFormError('กรอกชื่อช่วงเวลา');
    if (!editing.text.trim()) return setFormError('กรอกเนื้อเรื่อง');
    if (editing.text.replace(/\n/g, '').length > MAX_STORY_LENGTH) {
      return setFormError(`เนื้อเรื่องยาวเกิน ${MAX_STORY_LENGTH} ตัวอักษร`);
    }

    setEvents((prev) =>
      [...prev.filter((event) => event.id !== editing.id), editing].sort(
        (a, b) => Number(a.year) - Number(b.year) || a.id - b.id
      )
    );
    setEditing(null);
    setNotice(null);
  }

  /** อัปโหลดเข้าคลังภาพ แล้วคืน URL ถ้าไม่สำเร็จคืน null พร้อมแจ้งเหตุผล */
  async function upload(file: File, showError: (message: string | null) => void) {
    const error = imageError(file);
    showError(error);
    if (error) return null;
    setBusy(true);
    try {
      return (await adminApi.uploadImage(file)).fileUrl;
    } catch (err) {
      showError(`อัปโหลดรูปไม่สำเร็จ: ${err instanceof Error ? err.message : ''}`);
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function pickEventImage(file: File) {
    const targetId = editing?.id;
    const imageUrl = await upload(file, setFormError);
    if (imageUrl) {
      setEditing((prev) => (prev?.id === targetId ? prev && { ...prev, imageUrl } : prev));
    }
  }

  async function pickBanner(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const imageUrl = await upload(file, setNotice);
    if (imageUrl) setBannerUrl(imageUrl);
  }

  async function savePage() {
    if (isFormDirty()) return setNotice('กด “บันทึกช่วงเวลา” หรือ “ยกเลิก” ในฟอร์มที่เปิดอยู่ก่อน');
    if (unsavedCount === 0) return setNotice('ยังไม่มีการแก้ไข');
    setBusy(true);
    setNotice(null);
    try {
      apply(
        await adminApi.saveAboutPage({
          bannerImageUrl: bannerUrl,
          events: events.map(({ year, title, html, imageUrl }) => ({
            year,
            title,
            html,
            imageUrl,
          })),
        })
      );
      setEditing(null);
      setNotice('บันทึกแล้ว หน้าเว็บไซต์แสดงเนื้อหาใหม่ทันที');
    } catch (err) {
      setNotice(`บันทึกไม่สำเร็จ: ${err instanceof Error ? err.message : ''}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f6f9] lg:flex-row">
      <AdminSidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="z-30 border-b border-[#e2e4ec] bg-white px-[16px] py-[24px] sm:px-[32px] lg:sticky lg:top-0">
          <div className="flex flex-wrap items-center gap-[12px]">
            <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
              <div className="flex flex-wrap items-center gap-[12px]">
                <h1 className="text-[28px] font-bold leading-normal text-[#1f2022]">
                  เกี่ยวกับสมาคม
                </h1>
                <span className="flex items-center gap-[6px] rounded-full bg-[#e7f5ec] px-[12px] py-[4px] text-[14px] font-medium text-[#17693a]">
                  <img src="/assets/admin/about-status-published.svg" alt="" width={8} height={8} />
                  เผยแพร่แล้ว
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-[10px] text-[15px]">
                {updatedAt && (
                  <p className="font-light text-[#616161]">{formatUpdatedAt(updatedAt)}</p>
                )}
                {unsavedCount > 0 && (
                  <p className="flex items-center gap-[6px] font-medium text-[#8a5a00]">
                    <img src="/assets/admin/about-status-unsaved.svg" alt="" width={8} height={8} />
                    มีการแก้ไขที่ยังไม่ได้บันทึก {unsavedCount} รายการ
                  </p>
                )}
              </div>
            </div>
            {/* เปิดแท็บใหม่ เพื่อไม่ให้การแก้ไขที่ค้างอยู่หาย */}
            <a
              href="/about"
              target="_blank"
              rel="noreferrer"
              className="flex h-[44px] items-center gap-[8px] rounded-[10px] border border-[#c9ccd8] bg-white px-[18px] text-[16px] font-medium text-[#1f2022] hover:bg-[#f5f6f9]"
            >
              <img src="/assets/admin/about-eye.svg" alt="" width={18} height={18} />
              ดูหน้าเว็บไซต์
            </a>
            <button
              type="button"
              onClick={() => void savePage()}
              disabled={!saved || busy}
              className="flex h-[44px] cursor-pointer disabled:cursor-default disabled:opacity-60 items-center gap-[8px] rounded-[10px] bg-[#c24a70] px-[18px] text-[16px] font-bold text-white hover:bg-[#e0678a]"
            >
              <img src="/assets/admin/about-check.svg" alt="" width={18} height={18} />
              บันทึกการเปลี่ยนแปลง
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

        {!saved ? (
          <p className="p-[48px] text-center text-[16px] text-[#616161]">
            {loadError
              ? 'โหลดข้อมูลไม่สำเร็จ ตรวจว่า backend รันอยู่ แล้วรีเฟรชหน้า'
              : 'กำลังโหลด...'}
          </p>
        ) : (
        <main className="flex flex-col gap-[24px] px-[16px] pb-[48px] pt-[32px] sm:px-[32px]">
          <section className={`flex flex-col gap-[20px] ${CARD_CLASS}`}>
            <h2 className={CARD_TITLE_CLASS}>ส่วนหัวของหน้า</h2>
            <div className="flex flex-col gap-[8px]">
              <p className="text-[18px] font-medium leading-[1.6] text-[#1f2022]">ภาพแบนเนอร์</p>
              <div className="relative h-[180px] overflow-hidden rounded-[12px]">
                <img src={resolveMediaUrl(bannerUrl)} alt="ภาพแบนเนอร์ปัจจุบัน" className="size-full object-cover" />
                <label className="absolute left-[16px] top-[124px] flex cursor-pointer items-center gap-[6px] rounded-[8px] bg-white px-[12px] py-[8px] text-[14px] font-medium text-[#1f2022] drop-shadow-[0px_2px_4px_#00000026]">
                  <img src="/assets/admin/about-image.svg" alt="" width={16} height={16} />
                  เปลี่ยนรูป
                  <input
                    type="file"
                    accept="image/jpeg,image/png"
                    onChange={(e) => void pickBanner(e)}
                    className="sr-only"
                  />
                </label>
              </div>
              <p className="text-[13px] font-light text-[#616161]">
                แนะนำขนาด 1920 × 327 px · JPG, PNG ไม่เกิน 5 MB
              </p>
            </div>
          </section>

          <section className={`flex flex-col ${CARD_CLASS}`}>
            <div className="flex flex-wrap items-center gap-[12px] pb-[16px]">
              <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
                <h2 className={CARD_TITLE_CLASS}>เรื่องราวความเป็นมา</h2>
                <p className="text-[14px] font-light text-[#616161]">
                  {events.length} ช่วงเวลา · เรียงตามปี พ.ศ. ให้อัตโนมัติ ·
                  รูปจะวางสลับซ้าย–ขวาให้เอง
                </p>
              </div>
              <button
                type="button"
                onClick={addEvent}
                className="flex h-[40px] cursor-pointer items-center gap-[8px] rounded-[10px] border border-[#eab9c9] bg-white px-[18px] text-[16px] font-bold text-[#c24a70] hover:bg-[#fbeaf0]"
              >
                <img src="/assets/admin/about-plus.svg" alt="" width={18} height={18} />
                เพิ่มช่วงเวลา
              </button>
            </div>

            <ol>
              {rows.map((event, index) => {
                const open = editing?.id === event.id;
                const view = open ? editing : event;
                const paragraphs = view.text.split('\n').filter((line) => line.trim());
                return (
                  <li key={event.id} className="flex gap-[8px] sm:gap-[16px]">
                    <div aria-hidden className="flex w-[24px] shrink-0 flex-col items-center">
                      <div
                        className={`h-[43px] w-[2px] shrink-0 ${index > 0 ? 'bg-[#eab9c9]' : ''}`}
                      />
                      <img
                        src={`/assets/admin/about-dot${open ? '-active' : ''}.svg`}
                        alt=""
                        width={14}
                        height={14}
                        className="shrink-0"
                      />
                      <div
                        className={`w-[2px] flex-1 ${index < rows.length - 1 ? 'bg-[#eab9c9]' : ''}`}
                      />
                    </div>

                    <div className={`min-w-0 flex-1 ${index < rows.length - 1 ? 'pb-[14px]' : ''}`}>
                      <div
                        className={`flex flex-col gap-[16px] rounded-[12px] bg-white p-[14px] ${
                          open ? 'border-2 border-[#c24a70]' : 'border border-[#e2e4ec]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center gap-[16px]">
                          <div className="flex h-[72px] w-[104px] shrink-0 flex-col items-center justify-center rounded-[10px] bg-[#fbeaf0] leading-normal text-[#c24a70]">
                            <span className="text-[12px] font-medium">พ.ศ.</span>
                            <span className="text-[28px] font-bold">{view.year || '----'}</span>
                          </div>
                          {view.imageUrl && (
                            <img
                              src={resolveMediaUrl(view.imageUrl)}
                              alt=""
                              className="h-[72px] w-[108px] shrink-0 rounded-[8px] object-cover"
                            />
                          )}
                          <div className="flex min-w-[180px] flex-1 flex-col gap-[4px]">
                            <div className="flex items-center gap-[8px]">
                              <h3 className="min-w-0 flex-1 truncate text-[18px] font-bold leading-normal text-[#1f2022]">
                                {view.title || 'ช่วงเวลาใหม่'}
                              </h3>
                              {view.imageUrl && (
                                <span className="shrink-0 rounded-full bg-[#f5f6f9] px-[10px] py-[2px] text-[12px] font-medium text-[#616161]">
                                  {index % 2 === 0 ? 'รูปขวา' : 'รูปซ้าย'}
                                </span>
                              )}
                            </div>
                            <p className="truncate text-[14px] font-light text-[#616161]">
                              {paragraphs.length > 0
                                ? `${paragraphs[0]} · ${paragraphs.length} ย่อหน้า`
                                : 'ยังไม่มีเนื้อเรื่อง'}
                            </p>
                          </div>
                          {open ? (
                            <span className="shrink-0 rounded-full bg-[#e6e9f5] px-[12px] py-[4px] text-[13px] font-bold text-[#2c3882]">
                              กำลังแก้ไข
                            </span>
                          ) : (
                            <div className="flex shrink-0 gap-[8px]">
                              <button
                                type="button"
                                onClick={() => openForm(event)}
                                aria-label={`แก้ไข ${event.title}`}
                                className={`${ICON_BUTTON_CLASS} border-[#c9ccd8]`}
                              >
                                <img
                                  src="/assets/admin/about-pencil.svg"
                                  alt=""
                                  width={18}
                                  height={18}
                                />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeEvent(event)}
                                aria-label={`ลบ ${event.title}`}
                                className={`${ICON_BUTTON_CLASS} border-[#f1c4cc]`}
                              >
                                <img
                                  src="/assets/admin/about-trash.svg"
                                  alt=""
                                  width={18}
                                  height={18}
                                />
                              </button>
                            </div>
                          )}
                        </div>

                        {open && (
                          <>
                            <div className="h-px w-full bg-[#e2e4ec]" />
                            <AboutEventForm
                              key={editing.id}
                              value={editing}
                              error={formError}
                              onChange={(patch) =>
                                setEditing((prev) => prev && { ...prev, ...patch })
                              }
                              onPickImage={(file) => void pickEventImage(file)}
                              onCancel={() => setEditing(null)}
                              onSave={saveEvent}
                            />
                          </>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>

            <div className="flex gap-[8px] pt-[16px] sm:gap-[16px]">
              <div className="w-[24px] shrink-0" />
              <button
                type="button"
                onClick={addEvent}
                className="flex flex-1 cursor-pointer items-center justify-center gap-[8px] rounded-[12px] border-[1.5px] border-dashed border-[#c9ccd8] p-[16px] text-[16px] font-bold text-[#c24a70] hover:bg-[#fbeaf0]"
              >
                <img src="/assets/admin/about-plus.svg" alt="" width={18} height={18} />
                เพิ่มช่วงเวลาใหม่
              </button>
            </div>
          </section>
        </main>
        )}
      </div>
    </div>
  );
}
