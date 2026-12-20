'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import {
  AdminPageHeader,
  BannerCard,
  CARD_CLASS,
  CARD_TITLE_CLASS,
  imageError,
} from '@/components/admin/PageEditor';
import { adminApi } from '@/lib/adminApi';
import { resolveMediaUrl } from '@/lib/api';
import {
  DEFAULT_CONTACT,
  toContactData,
  type ContactChannel,
  type ContactData,
  type ContactPageRecord,
} from '@/lib/contactContent';

type TextField = 'name' | 'address' | 'phone' | 'email' | 'hours' | 'fax';

const FIELD_ROWS: { key: TextField; label: string; required?: boolean; type?: string }[][] = [
  [{ key: 'name', label: 'ชื่อสมาคม', required: true }],
  [{ key: 'address', label: 'ที่อยู่', required: true }],
  [
    { key: 'phone', label: 'โทรศัพท์', required: true, type: 'tel' },
    { key: 'email', label: 'อีเมล', required: true, type: 'email' },
  ],
  [
    { key: 'hours', label: 'วัน-เวลาทำการ' },
    { key: 'fax', label: 'โทรสาร (ถ้ามี)', type: 'tel' },
  ],
];

const INPUT_CLASS =
  'w-full min-w-0 rounded-[10px] border border-[#c9ccd8] bg-white px-[16px] text-[#1f2022] placeholder:text-[#8c8f99] focus:border-[#c24a70] focus:outline-none';
const LABEL_CLASS = 'text-[16px] font-medium leading-normal text-[#1f2022]';
const SUBTITLE_CLASS = 'text-[14px] font-light leading-normal text-[#616161]';

/** รับได้ทั้ง URL และโค้ด <iframe> ที่คัดลอกจาก Google Maps */
function extractMapSrc(value: string) {
  return value.match(/src="([^"]+)"/)?.[1] ?? value;
}

export default function AdminContactsPage() {
  const router = useRouter();
  /** ข้อมูลล่าสุดฝั่งเซิร์ฟเวอร์ เป็น null จนกว่าจะโหลดสำเร็จ (กันบันทึกค่าตั้งต้นทับของจริง) */
  const [saved, setSaved] = useState<ContactData | null>(null);
  const [data, setData] = useState(DEFAULT_CONTACT);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const apply = useCallback((record: ContactPageRecord | null) => {
    const next = toContactData(record);
    setSaved(next);
    setData(next);
    setUpdatedAt(record?.updatedAt ?? null);
  }, []);

  useEffect(() => {
    async function load() {
      try {
        const { user } = await adminApi.getMe();
        if (user.role !== 'ADMIN') return router.replace('/admin/login');
        apply(await adminApi.getContactPage());
      } catch {
        setLoadError(true);
      }
    }
    void load();
  }, [apply, router]);

  const mapSrc = data.mapEmbedUrl.trim().startsWith('https://www.google.com/maps/embed')
    ? data.mapEmbedUrl.trim()
    : null;

  function countUnsaved(original: ContactData) {
    const keys = ['bannerImageUrl', 'mapEmbedUrl', ...FIELD_ROWS.flat().map((f) => f.key)] as const;
    const isSame = (a: ContactChannel, b: ContactChannel) =>
      a.name === b.name && a.url === b.url && a.enabled === b.enabled;
    return (
      keys.filter((key) => data[key] !== original[key]).length +
      data.channels.filter((channel) => {
        const before = original.channels.find((item) => item.id === channel.id);
        return !before || !isSame(before, channel);
      }).length +
      original.channels.filter((item) => !data.channels.some((c) => c.id === item.id)).length
    );
  }
  const unsavedCount = saved ? countUnsaved(saved) : 0;

  function update(patch: Partial<typeof data>) {
    setData((prev) => ({ ...prev, ...patch }));
    setNotice(null);
  }

  function updateChannel(id: string, patch: Partial<ContactChannel>) {
    setData((prev) => ({
      ...prev,
      channels: prev.channels.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
    setNotice(null);
  }

  function addChannel() {
    update({
      channels: [
        ...data.channels,
        { id: `custom-${Date.now()}`, name: '', url: '', enabled: false },
      ],
    });
  }

  async function pickBanner(file: File) {
    const error = imageError(file);
    if (error) return setNotice(error);
    setBusy(true);
    try {
      update({ bannerImageUrl: (await adminApi.uploadImage(file)).fileUrl });
    } catch (err) {
      setNotice(`อัปโหลดรูปไม่สำเร็จ: ${err instanceof Error ? err.message : ''}`);
    } finally {
      setBusy(false);
    }
  }

  function validate() {
    const missing = FIELD_ROWS.flat().find((f) => f.required && !data[f.key].trim());
    if (missing) return `กรอก${missing.label}`;
    if (!/^\S+@\S+\.\S+$/.test(data.email.trim())) return 'รูปแบบอีเมลไม่ถูกต้อง';
    if (data.channels.some((c) => !c.name.trim())) return 'กรอกชื่อช่องทางให้ครบ';
    const noUrl = data.channels.find((c) => c.enabled && !c.url.trim());
    if (noUrl) return `ใส่ลิงก์ของ ${noUrl.name} ก่อนเปิดใช้งาน`;
    if (data.mapEmbedUrl.trim() && !mapSrc) return 'ลิงก์แผนที่ต้องเป็นลิงก์ฝังของ Google Maps';
    return null;
  }

  async function save() {
    if (unsavedCount === 0) return setNotice('ยังไม่มีการแก้ไข');
    const error = validate();
    if (error) return setNotice(error);
    setBusy(true);
    setNotice(null);
    try {
      apply(await adminApi.saveContactPage(data));
      setNotice('บันทึกแล้ว หน้าติดต่อเราและส่วนท้ายเว็บไซต์แสดงข้อมูลใหม่เมื่อเปิดหน้าอีกครั้ง');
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
        <AdminPageHeader
          title="ติดต่อเรา"
          updatedAt={updatedAt}
          unsavedCount={unsavedCount}
          viewHref="/contacts"
          saveDisabled={!saved || busy}
          notice={notice}
          onSave={() => void save()}
        />

        {!saved ? (
          <p className="p-[48px] text-center text-[16px] text-[#616161]">
            {loadError
              ? 'โหลดข้อมูลไม่สำเร็จ ตรวจว่า backend รันอยู่ แล้วรีเฟรชหน้า'
              : 'กำลังโหลด...'}
          </p>
        ) : (
        <main className="flex flex-col gap-[24px] px-[16px] pb-[48px] pt-[32px] sm:px-[32px]">
          <BannerCard
            src={resolveMediaUrl(data.bannerImageUrl)}
            onPick={(file) => void pickBanner(file)}
          />

          <section className={`flex flex-col gap-[20px] ${CARD_CLASS}`}>
            <div className="flex flex-col gap-[4px]">
              <h2 className={CARD_TITLE_CLASS}>ข้อมูลติดต่อสมาคม</h2>
              <p className={SUBTITLE_CLASS}>
                ข้อมูลที่แสดงในส่วนท้ายเว็บไซต์ทุกหน้า และหน้า “ติดต่อเรา”
              </p>
            </div>
            {FIELD_ROWS.map((row) => (
              <div key={row[0].key} className="flex flex-col gap-[16px] md:flex-row">
                {row.map((field) => (
                  <label key={field.key} className="flex min-w-0 flex-1 flex-col gap-[8px]">
                    <span className={LABEL_CLASS}>
                      {field.label}
                      {field.required && <span className="ml-[4px] font-bold text-[#b20e26]">*</span>}
                    </span>
                    <input
                      type={field.type ?? 'text'}
                      required={field.required}
                      value={data[field.key]}
                      onChange={(e) => update({ [field.key]: e.target.value })}
                      className={`${INPUT_CLASS} py-[14px] text-[16px]`}
                    />
                  </label>
                ))}
              </div>
            ))}
          </section>

          <section className={`flex flex-col gap-[20px] ${CARD_CLASS}`}>
            <div className="flex flex-wrap items-center gap-[12px]">
              <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
                <h2 className={CARD_TITLE_CLASS}>ช่องทางติดตามสมาคม</h2>
                <p className={SUBTITLE_CLASS}>เปิดหรือปิดการแสดงผลของแต่ละช่องทางบนเว็บไซต์</p>
              </div>
              <button
                type="button"
                onClick={addChannel}
                className="flex cursor-pointer items-center gap-[8px] rounded-[10px] border-[1.5px] border-[#c24a70] bg-white px-[16px] py-[9px] text-[#c24a70] hover:bg-[#fbeaf0]"
              >
                <span className="text-[18px] font-medium">+</span>
                <span className="text-[15px] font-bold">เพิ่มช่องทาง</span>
              </button>
            </div>

            {data.channels.map((channel) => {
              const custom = channel.id.startsWith('custom-');
              return (
                <div
                  key={channel.id}
                  className="flex flex-col gap-[12px] rounded-[12px] border border-[#e2e4ec] bg-[#fafafc] px-[16px] py-[14px] md:flex-row md:items-center md:gap-[16px]"
                >
                  {custom ? (
                    <input
                      aria-label="ชื่อช่องทาง"
                      placeholder="ชื่อช่องทาง"
                      value={channel.name}
                      onChange={(e) => updateChannel(channel.id, { name: e.target.value })}
                      className={`${INPUT_CLASS} py-[10px] text-[15px] md:w-[190px] md:shrink-0`}
                    />
                  ) : (
                    <p
                      className={`text-[16px] font-bold md:w-[190px] md:shrink-0 ${
                        channel.enabled ? 'text-[#1f2022]' : 'text-[#616161]'
                      }`}
                    >
                      {channel.name}
                    </p>
                  )}
                  <input
                    aria-label={`ลิงก์ ${channel.name}`}
                    placeholder="ยังไม่ได้ตั้งค่า"
                    value={channel.url}
                    onChange={(e) => updateChannel(channel.id, { url: e.target.value })}
                    className={`${INPUT_CLASS} py-[10px] text-[15px] md:flex-1`}
                  />
                  <button
                    type="button"
                    role="switch"
                    aria-checked={channel.enabled}
                    aria-label={`แสดง ${channel.name}`}
                    onClick={() => updateChannel(channel.id, { enabled: !channel.enabled })}
                    className="flex shrink-0 cursor-pointer items-center gap-[10px]"
                  >
                    <img
                      src={`/assets/admin/contact-switch-${channel.enabled ? 'on' : 'off'}.svg`}
                      alt=""
                      width={44}
                      height={24}
                    />
                    <span
                      className={`whitespace-nowrap text-[15px] font-medium ${
                        channel.enabled ? 'text-[#17693b]' : 'text-[#616161]'
                      }`}
                    >
                      {channel.enabled ? 'เปิดใช้งาน' : 'ปิดใช้งาน'}
                    </span>
                  </button>
                  {custom && (
                    <button
                      type="button"
                      aria-label={`ลบช่องทาง ${channel.name}`}
                      onClick={() =>
                        update({ channels: data.channels.filter((c) => c.id !== channel.id) })
                      }
                      className="shrink-0 cursor-pointer self-start md:self-center"
                    >
                      <img src="/assets/admin/about-trash.svg" alt="" width={18} height={18} />
                    </button>
                  )}
                </div>
              );
            })}
          </section>

          <section className={`flex flex-col gap-[20px] ${CARD_CLASS}`}>
            <div className="flex flex-col gap-[4px]">
              <h2 className={CARD_TITLE_CLASS}>แผนที่ที่ตั้ง</h2>
              <p className={SUBTITLE_CLASS}>แสดงแผนที่ Google Maps ในหน้า “ติดต่อเรา”</p>
            </div>
            <label className="flex flex-col gap-[8px]">
              <span className={LABEL_CLASS}>ลิงก์ฝังแผนที่ (Embed URL)</span>
              <input
                value={data.mapEmbedUrl}
                onChange={(e) => update({ mapEmbedUrl: extractMapSrc(e.target.value) })}
                placeholder="https://www.google.com/maps/embed?pb=!1m18!1m12…"
                className={`${INPUT_CLASS} py-[14px] text-[16px]`}
              />
              <span className="text-[13px] font-light text-[#616161]">
                คัดลอกจาก Google Maps › แชร์ › ฝังแผนที่
              </span>
            </label>
            <div className="relative h-[240px] overflow-hidden rounded-[12px] border border-[#e2e4ec] bg-[#e3ecf5]">
              {mapSrc ? (
                <iframe
                  src={mapSrc}
                  title="แผนที่ที่ตั้งสมาคม"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="size-full"
                />
              ) : (
                // ภาพแผนที่จำลองตามดีไซน์ แสดงจนกว่าจะใส่ลิงก์
                <div aria-hidden>
                  <div className="absolute left-[-5%] top-[183px] h-[22px] w-[110%] rotate-6 bg-white" />
                  <div className="absolute left-[-5%] top-[-17px] h-[12px] w-[110%] -rotate-4 bg-white" />
                  <div className="absolute left-[19%] top-[-61px] h-[420px] w-[16px] bg-white" />
                  <div className="absolute left-[53%] top-[-66px] h-[420px] w-[22px] -rotate-10 bg-white" />
                  <img
                    src="/assets/admin/contact-map-pin.svg"
                    alt=""
                    width={44}
                    height={56}
                    className="absolute left-1/2 top-[69px] -translate-x-1/2"
                  />
                  <p className="absolute left-1/2 top-[139px] -translate-x-1/2 whitespace-nowrap rounded-[8px] bg-white px-[12px] py-[6px] text-[14px] font-medium text-[#1f2022]">
                    โรงเรียนพรหมานุสรณ์ เพชรบุรี
                  </p>
                </div>
              )}
            </div>
          </section>
        </main>
        )}
      </div>
    </div>
  );
}
