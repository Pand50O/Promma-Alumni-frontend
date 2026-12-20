'use client';

import { useEffect, useRef, useState } from 'react';
import { imageError } from '@/components/admin/PageEditor';
import { adminApi, type AdminMemberRecord } from '@/lib/adminApi';
import { resolveMediaUrl } from '@/lib/api';
import { COMMITTEE_TERM, POSITION_OPTIONS, PRESIDENT_POSITION } from '@/lib/committee';

const MAX_QUOTE_LENGTH = 200;

const LABEL_CLASS = 'flex items-center gap-[4px] text-[18px] font-medium leading-[1.6] text-[#1f2022]';
const FIELD_CLASS =
  'w-full rounded-[10px] border border-[#c9ccd8] bg-white px-[16px] text-[18px] font-light text-[#1f2022] focus:border-[#c24a70] focus:outline-none';
const CANCEL_CLASS =
  'flex h-[44px] cursor-pointer items-center rounded-[10px] border border-[#c9ccd8] bg-white px-[20px] text-[16px] font-medium text-[#1f2022] hover:bg-[#f5f6f9] disabled:opacity-60';

/** <dialog> แบบ modal ได้การกัน focus และปิดด้วย Esc จากเบราว์เซอร์ */
function Modal({
  labelledBy,
  className,
  onClose,
  children,
}: {
  labelledBy: string;
  className: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className={`m-auto w-[calc(100%-32px)] rounded-[16px] bg-white text-left shadow-[0px_16px_24px_rgba(0,0,0,0.18)] backdrop:bg-[#1f202273] ${className}`}
    >
      {children}
    </dialog>
  );
}

interface MemberFormModalProps {
  /** null = เพิ่มกรรมการใหม่ */
  member: AdminMemberRecord | null;
  /** ประธานสมาคมคนปัจจุบัน ใช้กันเลือกตำแหน่งประธานซ้ำ */
  president?: AdminMemberRecord;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

export function MemberFormModal({ member, president, onClose, onSaved }: MemberFormModalProps) {
  const [name, setName] = useState(member?.name ?? '');
  const [position, setPosition] = useState(member?.position ?? '');
  const [quote, setQuote] = useState(member?.bio ?? '');
  const [imageUrl, setImageUrl] = useState(member?.imageUrl ?? null);
  /** รูปที่เลือกใหม่ อัปโหลดตอนกดบันทึก (กดยกเลิกจะไม่มีไฟล์ค้างในคลัง) */
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!file) return setPreview(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const photo = preview ?? (imageUrl ? resolveMediaUrl(imageUrl) : null);
  const isPresident = position === PRESIDENT_POSITION;
  const options =
    position && !POSITION_OPTIONS.includes(position) ? [position, ...POSITION_OPTIONS] : POSITION_OPTIONS;

  function pick(picked?: File) {
    if (!picked) return;
    const invalid = imageError(picked);
    setError(invalid);
    if (!invalid) setFile(picked);
  }

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    pick(e.target.files?.[0]);
    e.target.value = '';
  }

  function close() {
    if (!saving) onClose();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!file && !imageUrl) return setError('อัปโหลดรูปภาพ');
    if (!name.trim()) return setError('กรอกชื่อ-นามสกุล');
    if (!position) return setError('เลือกตำแหน่ง');
    if (isPresident && president?.position === PRESIDENT_POSITION && president.id !== member?.id) {
      return setError(`มีประธานสมาคมอยู่แล้ว (${president.name}) เปลี่ยนตำแหน่งคนเดิมก่อน`);
    }

    setSaving(true);
    setError(null);
    try {
      let url = imageUrl;
      if (file) {
        url = (await adminApi.uploadImage(file)).fileUrl;
        setImageUrl(url);
        setFile(null);
      }
      const payload = {
        name: name.trim(),
        position,
        imageUrl: url as string,
        ...(isPresident ? { bio: quote.trim() || null } : {}),
      };
      if (member) await adminApi.updateCommitteeMember(member.id, payload);
      else await adminApi.createCommitteeMember(payload);
      await onSaved();
    } catch (err) {
      setError(`บันทึกไม่สำเร็จ: ${err instanceof Error ? err.message : ''}`);
      setSaving(false);
    }
  }

  return (
    <Modal labelledBy="member-form-title" className="max-w-[800px]" onClose={close}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-[24px] p-[20px] sm:p-[28px]">
        <div className="flex items-start gap-[12px]">
          <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
            <h2
              id="member-form-title"
              className="text-[24px] font-bold leading-[1.6] tracking-[0.01em] text-[#1f2022]"
            >
              {member ? 'แก้ไขข้อมูลกรรมการ' : 'เพิ่มกรรมการ'}
            </h2>
            <p className="text-[15px] font-light text-[#616161]">วาระปี {COMMITTEE_TERM}</p>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="ปิด"
            className="flex size-[36px] shrink-0 cursor-pointer items-center justify-center rounded-[8px] hover:bg-[#f5f6f9]"
          >
            <img src="/assets/admin/committee-x.svg" alt="" width={20} height={20} />
          </button>
        </div>

        <div className="flex flex-col items-center gap-[28px] sm:flex-row sm:items-start">
          <div className="flex w-[240px] max-w-full shrink-0 flex-col gap-[8px]">
            <p className={LABEL_CLASS}>
              รูปภาพ<span className="text-[#b20e26]">*</span>
            </p>
            {photo ? (
              <>
                <img src={photo} alt="รูปกรรมการ" className="h-[320px] w-full rounded-[12px] object-cover" />
                <div className="flex items-center gap-[8px]">
                  <label className="flex h-[38px] flex-1 cursor-pointer items-center justify-center gap-[6px] rounded-[8px] border border-[#c9ccd8] bg-white px-[12px] text-[14px] font-medium text-[#1f2022] focus-within:border-[#c24a70] hover:bg-[#f5f6f9]">
                    <img src="/assets/admin/about-image.svg" alt="" width={16} height={16} />
                    เปลี่ยนรูป
                    <input type="file" accept="image/jpeg,image/png" onChange={onFileChange} className="sr-only" />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setFile(null);
                      setImageUrl(null);
                    }}
                    className="flex h-[38px] cursor-pointer items-center gap-[6px] rounded-[8px] border border-[#f1c4cc] bg-white px-[12px] text-[14px] font-medium text-[#b20e26] hover:bg-[#fde8eb]"
                  >
                    <img src="/assets/admin/about-trash-sm.svg" alt="" width={16} height={16} />
                    ลบรูป
                  </button>
                </div>
              </>
            ) : (
              <label
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  pick(e.dataTransfer.files[0]);
                }}
                className="flex h-[320px] cursor-pointer flex-col items-center justify-center gap-[10px] rounded-[12px] border-[1.5px] border-dashed border-[#c9ccd8] bg-[#f9f9f9] p-[20px] text-center focus-within:border-[#c24a70]"
              >
                <span className="flex size-[52px] items-center justify-center rounded-full bg-[#fbeaf0]">
                  <img src="/assets/admin/committee-upload.svg" alt="" width={24} height={24} />
                </span>
                <span className="text-[16px] font-bold text-[#c24a70]">อัปโหลดรูปภาพ</span>
                <span className="text-[14px] font-light text-[#616161]">ลากไฟล์มาวาง หรือคลิกเพื่อเลือก</span>
                <span className="text-[13px] font-light leading-[20px] text-[#616161]">
                  JPG, PNG ไม่เกิน 5 MB
                  <br />
                  แนะนำรูปแนวตั้ง 3:4
                </span>
                <input type="file" accept="image/jpeg,image/png" onChange={onFileChange} className="sr-only" />
              </label>
            )}
          </div>

          <div className="flex w-full min-w-0 flex-1 flex-col gap-[20px]">
            <label className="flex flex-col gap-[8px]">
              <span className={LABEL_CLASS}>
                ชื่อ-นามสกุล<span className="text-[#c24a70]">*</span>
              </span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={100}
                placeholder="เช่น นายสมชาย ใจดี"
                className={`${FIELD_CLASS} h-[56px] placeholder:text-[#616161]`}
              />
            </label>

            <div className="flex flex-col gap-[8px]">
              <label htmlFor="member-position" className={LABEL_CLASS}>
                ตำแหน่ง<span className="text-[#b20e26]">*</span>
              </label>
              <div className="relative">
                <select
                  id="member-position"
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                  className={`${FIELD_CLASS} h-[56px] cursor-pointer appearance-none pr-[44px]`}
                >
                  <option value="" disabled>
                    เลือกตำแหน่ง
                  </option>
                  {options.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
                <img
                  src="/assets/admin/committee-chev-field.svg"
                  alt=""
                  width={20}
                  height={20}
                  className="pointer-events-none absolute right-[16px] top-[18px]"
                />
              </div>
              <p className="flex items-center gap-[6px] text-[13px] font-light text-[#616161]">
                <img src="/assets/admin/committee-info.svg" alt="" width={16} height={16} />
                ตำแหน่งจะกำหนดว่ากรรมการแสดงอยู่แถวไหนในหน้าเว็บไซต์
              </p>
            </div>

            {isPresident && (
              <div className="flex flex-col gap-[8px]">
                <div className="flex flex-wrap items-center gap-[8px]">
                  <label htmlFor="member-quote" className={LABEL_CLASS}>
                    คำกล่าวของประธาน
                  </label>
                  <span className="rounded-full bg-[#eef0f8] px-[10px] py-[2px] text-[12px] font-medium text-[#2c3882]">
                    แสดงเฉพาะตำแหน่งประธาน
                  </span>
                </div>
                <textarea
                  id="member-quote"
                  value={quote}
                  onChange={(e) => setQuote(e.target.value)}
                  maxLength={MAX_QUOTE_LENGTH}
                  className={`${FIELD_CLASS} h-[112px] resize-none py-[14px] leading-[1.6]`}
                />
                <p className="text-right text-[13px] font-light text-[#616161]">
                  {quote.length}/{MAX_QUOTE_LENGTH}
                </p>
              </div>
            )}

            {photo && name.trim() && position && (
              <div className="flex items-center gap-[14px] rounded-[12px] bg-[#f9f9f9] p-[14px]">
                <img src={photo} alt="" className="h-[72px] w-[54px] shrink-0 rounded-[8px] object-cover" />
                <div className="flex min-w-0 flex-col items-start gap-[6px]">
                  <p className="text-[12px] font-bold text-[#616161]">ตัวอย่างบนเว็บไซต์</p>
                  <p className="text-[16px] font-bold text-[#1f2022]">{name}</p>
                  <p className="rounded-full bg-[#eef0f3] px-[10px] py-[2px] text-[12px] font-medium text-[#464646]">
                    {position}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-[10px] bg-[#fff4dc] px-[16px] py-[10px] text-[14px] font-medium text-[#8a5a00]">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-[12px]">
          <button type="button" onClick={close} disabled={saving} className={CANCEL_CLASS}>
            ยกเลิก
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex h-[44px] cursor-pointer items-center rounded-[10px] bg-[#c24a70] px-[20px] text-[16px] font-bold text-white hover:bg-[#e0678a] disabled:cursor-default disabled:opacity-60"
          >
            {saving ? 'กำลังบันทึก...' : member ? 'บันทึกการแก้ไข' : 'เพิ่มกรรมการ'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function DeleteMemberModal({
  member,
  onClose,
  onDeleted,
}: {
  member: AdminMemberRecord;
  onClose: () => void;
  onDeleted: () => Promise<void>;
}) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function close() {
    if (!deleting) onClose();
  }

  async function confirm() {
    setDeleting(true);
    setError(null);
    try {
      await adminApi.deleteCommitteeMember(member.id);
      await onDeleted();
    } catch (err) {
      setError(`ลบไม่สำเร็จ: ${err instanceof Error ? err.message : ''}`);
      setDeleting(false);
    }
  }

  return (
    <Modal labelledBy="delete-member-title" className="max-w-[560px]" onClose={close}>
      <div className="flex flex-col gap-[20px] px-[32px] pb-[28px] pt-[32px]">
        <div className="flex size-[56px] items-center justify-center rounded-full bg-[#fde8eb]">
          <img src="/assets/admin/icon-trash-modal.svg" alt="" width={26} height={26} />
        </div>
        <div className="flex flex-col gap-[8px] leading-[1.6]">
          <h2 id="delete-member-title" className="text-[24px] font-bold tracking-[0.01em] text-[#1f2022]">
            ลบกรรมการคนนี้หรือไม่?
          </h2>
          <p className="text-[18px] font-light text-[#464646]">
            “{member.name}” ตำแหน่ง{member.position} จะถูกนำออกจากหน้าคณะกรรมการบริหารบนเว็บไซต์ทันที
          </p>
        </div>
        <div className="flex items-center gap-[10px] rounded-[10px] bg-[#fff4dc] px-[14px] py-[12px]">
          <img src="/assets/admin/icon-alert.svg" alt="" width={18} height={18} />
          <p className="flex-1 text-[14px] font-medium text-[#8a5a00]">การลบไม่สามารถย้อนกลับได้</p>
        </div>
        {error && (
          <p role="alert" className="text-[14px] font-medium text-[#b20e26]">
            {error}
          </p>
        )}
        <div className="flex items-center justify-end gap-[12px]">
          <button type="button" onClick={close} disabled={deleting} className={CANCEL_CLASS}>
            ยกเลิก
          </button>
          <button
            type="button"
            onClick={confirm}
            disabled={deleting}
            className="flex h-[44px] cursor-pointer items-center gap-[8px] rounded-[10px] bg-[#b20e26] pl-[16px] pr-[20px] text-[16px] font-bold text-white hover:bg-[#910b1f] disabled:opacity-60"
          >
            <img src="/assets/admin/icon-trash-white.svg" alt="" width={18} height={18} />
            {deleting ? 'กำลังลบ...' : 'ลบกรรมการ'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
