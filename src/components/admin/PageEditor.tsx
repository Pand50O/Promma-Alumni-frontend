'use client';

/** ส่วนที่หน้าแอดมินแบบแก้ไขเนื้อหา (เกี่ยวกับสมาคม, ติดต่อเรา) ใช้ร่วมกัน */

export const CARD_CLASS = 'rounded-[14px] border border-[#e2e4ec] bg-white p-[16px] sm:p-[24px]';
export const CARD_TITLE_CLASS =
  'text-[20px] font-bold leading-[1.6] tracking-[0.005em] text-[#1f2022]';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function imageError(file: File) {
  if (!['image/jpeg', 'image/png'].includes(file.type)) return 'รองรับเฉพาะไฟล์ JPG หรือ PNG';
  if (file.size > MAX_IMAGE_BYTES) return 'ไฟล์ต้องมีขนาดไม่เกิน 5 MB';
  return null;
}

function formatUpdatedAt(iso: string) {
  const date = new Date(iso);
  const day = date.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });
  const time = date.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
  return `แก้ไขล่าสุด ${day} เวลา ${time} น.`;
}

interface AdminPageHeaderProps {
  title: string;
  updatedAt?: string | null;
  unsavedCount: number;
  viewHref: string;
  saveDisabled?: boolean;
  notice: string | null;
  onSave: () => void;
}

export function AdminPageHeader({
  title,
  updatedAt,
  unsavedCount,
  viewHref,
  saveDisabled,
  notice,
  onSave,
}: AdminPageHeaderProps) {
  return (
    <header className="z-30 border-b border-[#e2e4ec] bg-white px-[16px] py-[24px] sm:px-[32px] lg:sticky lg:top-0">
      <div className="flex flex-wrap items-center gap-[12px]">
        <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
          <div className="flex flex-wrap items-center gap-[12px]">
            <h1 className="text-[28px] font-bold leading-normal text-[#1f2022]">{title}</h1>
            <span className="flex items-center gap-[6px] rounded-full bg-[#e7f5ec] px-[12px] py-[4px] text-[14px] font-medium text-[#17693a]">
              <img src="/assets/admin/about-status-published.svg" alt="" width={8} height={8} />
              เผยแพร่แล้ว
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-[10px] text-[15px]">
            {updatedAt && <p className="font-light text-[#616161]">{formatUpdatedAt(updatedAt)}</p>}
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
          href={viewHref}
          target="_blank"
          rel="noreferrer"
          className="flex h-[44px] items-center gap-[8px] rounded-[10px] border border-[#c9ccd8] bg-white px-[18px] text-[16px] font-medium text-[#1f2022] hover:bg-[#f5f6f9]"
        >
          <img src="/assets/admin/about-eye.svg" alt="" width={18} height={18} />
          ดูหน้าเว็บไซต์
        </a>
        <button
          type="button"
          onClick={onSave}
          disabled={saveDisabled}
          className="flex h-[44px] cursor-pointer items-center gap-[8px] rounded-[10px] bg-[#c24a70] px-[18px] text-[16px] font-bold text-white hover:bg-[#e0678a] disabled:cursor-default disabled:opacity-60"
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
  );
}

export function BannerCard({ src, onPick }: { src: string; onPick: (file: File) => void }) {
  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) onPick(file);
  }

  return (
    <section className={`flex flex-col gap-[20px] ${CARD_CLASS}`}>
      <h2 className={CARD_TITLE_CLASS}>ส่วนหัวของหน้า</h2>
      <div className="flex flex-col gap-[8px]">
        <p className="text-[18px] font-medium leading-[1.6] text-[#1f2022]">ภาพแบนเนอร์</p>
        <div className="relative h-[180px] overflow-hidden rounded-[12px]">
          <img src={src} alt="ภาพแบนเนอร์ปัจจุบัน" className="size-full object-cover" />
          <label className="absolute left-[16px] top-[124px] flex cursor-pointer items-center gap-[6px] rounded-[8px] bg-white px-[12px] py-[8px] text-[14px] font-medium text-[#1f2022] drop-shadow-[0px_2px_4px_#00000026]">
            <img src="/assets/admin/about-image.svg" alt="" width={16} height={16} />
            เปลี่ยนรูป
            <input type="file" accept="image/jpeg,image/png" onChange={handleFile} className="sr-only" />
          </label>
        </div>
        <p className="text-[13px] font-light text-[#616161]">
          แนะนำขนาด 1920 × 327 px · JPG, PNG ไม่เกิน 5 MB
        </p>
      </div>
    </section>
  );
}
