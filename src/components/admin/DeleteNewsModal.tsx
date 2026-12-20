'use client';

interface DeleteNewsModalProps {
  open: boolean;
  newsTitle: string;
  featuredLabel?: string | null;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteNewsModal({
  open,
  newsTitle,
  featuredLabel,
  deleting,
  onCancel,
  onConfirm,
}: DeleteNewsModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-news-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1f202273] px-4"
      onClick={onCancel}
    >
      <div
        className="flex w-full max-w-[560px] flex-col gap-[20px] rounded-[16px] bg-white px-[32px] pt-[32px] pb-[28px] shadow-[0px_16px_24px_rgba(0,0,0,0.18)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Trash Icon Circle */}
        <div className="flex h-[56px] w-[56px] shrink-0 items-center justify-center rounded-full bg-[#fde8eb]">
          <img
            src="/assets/admin/icon-trash-modal.svg"
            alt=""
            width={26}
            height={26}
            className="h-[26px] w-[26px]"
          />
        </div>

        {/* Title & Message */}
        <div className="flex flex-col gap-[8px] leading-[1.6]">
          <h3
            id="delete-news-title"
            className="font-bold text-[24px] tracking-[0.24px] text-[#1f2022]"
          >
            ลบข่าวนี้หรือไม่?
          </h3>
          <p className="font-light text-[18px] text-[#464646]">
            “{newsTitle}” จะถูกลบออกจากหน้าข่าวสาร
            {featuredLabel
              ? ` และถูกนำออกจากหน้าแรก (${featuredLabel}) โดยอัตโนมัติ`
              : ' อย่างถาวร'}
          </p>
        </div>

        {/* Yellow Warning Banner */}
        <div className="flex items-center gap-[10px] rounded-[10px] bg-[#fff4dc] px-[14px] py-[12px]">
          <img
            src="/assets/admin/icon-alert.svg"
            alt=""
            width={18}
            height={18}
            className="h-[18px] w-[18px] shrink-0"
          />
          <p className="font-medium text-[14px] leading-snug text-[#8a5a00]">
            การลบไม่สามารถย้อนกลับได้ หากต้องการซ่อนชั่วคราว ให้เปลี่ยนเป็น “ฉบับร่าง” แทน
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-[12px]">
          <button
            type="button"
            disabled={deleting}
            onClick={onCancel}
            className="flex h-[44px] items-center rounded-[10px] border border-[#c9ccd8] bg-white px-[20px] font-bold text-[16px] text-[#1f2022] transition-colors hover:bg-[#f6f7fb] cursor-pointer"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={onConfirm}
            className="flex h-[44px] items-center gap-[8px] rounded-[10px] bg-[#b20e26] pl-[16px] pr-[20px] font-bold text-[16px] text-white transition-colors hover:bg-[#910b1f] disabled:opacity-60 cursor-pointer"
          >
            <img
              src="/assets/admin/icon-trash-white.svg"
              alt=""
              width={18}
              height={18}
              className="h-[18px] w-[18px]"
            />
            <span>{deleting ? 'กำลังลบ...' : 'ลบข่าว'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
