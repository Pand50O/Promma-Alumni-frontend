'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { adminApi } from '@/lib/adminApi';

interface DraftOption {
  localKey: string;
  label: string;
  description: string;
  imageUrl: string;
}

interface VoteEditorFormProps {
  mode: 'create' | 'edit';
  pollId?: string;
}

function toDateInputValue(iso?: string | null, offsetDays = 0): string {
  const d = iso ? new Date(iso) : new Date(Date.now() + offsetDays * 86_400_000);
  if (Number.isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function toTimeInputValue(iso?: string | null, fallback = '09:00'): string {
  if (!iso) return fallback;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return fallback;
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${min}`;
}

function createEmptyOption(index: number): DraftOption {
  return {
    localKey: `opt-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}`,
    label: '',
    description: '',
    imageUrl: '',
  };
}

export function VoteEditorForm({ mode, pollId }: VoteEditorFormProps) {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingOptionKey, setUploadingOptionKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Poll fields
  const [numericId, setNumericId] = useState<number | null>(null);
  const [slug, setSlug] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'DRAFT' | 'PUBLISHED' | 'CLOSED'>('PUBLISHED');
  const [showResultsPublic, setShowResultsPublic] = useState(true);

  const [startDate, setStartDate] = useState(() => toDateInputValue(null, 0));
  const [startTime, setStartTime] = useState('00:00');
  const [endDate, setEndDate] = useState(() => toDateInputValue(null, 14));
  const [endTime, setEndTime] = useState('23:59');

  const [options, setOptions] = useState<DraftOption[]>(() => [
    createEmptyOption(1),
    createEmptyOption(2),
    createEmptyOption(3),
  ]);

  const loadInitial = useCallback(async () => {
    setLoading(true);
    try {
      const { user } = await adminApi.getMe();
      if (user.role !== 'ADMIN') {
        router.replace('/admin/login');
        return;
      }
      setAuthorized(true);

      if (mode === 'edit' && pollId) {
        const record = await adminApi.getPollById(pollId);
        setNumericId(record.id);
        setSlug(record.slug);
        setTitle(record.title);
        setDescription(record.description ?? '');
        setStatus(record.status);
        setShowResultsPublic(record.showResultsPublic);
        setStartDate(toDateInputValue(record.startsAt));
        setStartTime(toTimeInputValue(record.startsAt, '00:00'));
        setEndDate(toDateInputValue(record.endsAt));
        setEndTime(toTimeInputValue(record.endsAt, '23:59'));
        setOptions(
          record.options.length > 0
            ? record.options.map((o, idx) => ({
                localKey: `loaded-${o.id}-${idx}`,
                label: o.label,
                description: o.description ?? '',
                imageUrl: o.imageUrl ?? '',
              }))
            : [createEmptyOption(1), createEmptyOption(2)]
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('authentication') || msg.includes('401')) {
        router.replace('/admin/login');
        return;
      }
      setFeedback({ type: 'error', text: msg || 'ไม่สามารถโหลดข้อมูลกิจกรรมโหวตได้' });
    } finally {
      setLoading(false);
    }
  }, [mode, pollId, router]);

  useEffect(() => {
    void loadInitial();
  }, [loadInitial]);

  function updateOptionField(localKey: string, field: keyof Omit<DraftOption, 'localKey'>, value: string) {
    setOptions((prev) =>
      prev.map((opt) => (opt.localKey === localKey ? { ...opt, [field]: value } : opt))
    );
  }

  function handleAddOption() {
    setOptions((prev) => [...prev, createEmptyOption(prev.length + 1)]);
  }

  function handleRemoveOption(localKey: string) {
    if (options.length <= 2) {
      setFeedback({ type: 'error', text: 'กิจกรรมโหวตต้องมีอย่างน้อย 2 ตัวเลือก' });
      return;
    }
    setOptions((prev) => prev.filter((o) => o.localKey !== localKey));
  }

  function handleMoveOption(idx: number, direction: -1 | 1) {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= options.length) return;
    setOptions((prev) => {
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(targetIdx, 0, moved);
      return next;
    });
  }

  async function handleUploadOptionImage(localKey: string, file: File) {
    setUploadingOptionKey(localKey);
    setFeedback(null);
    try {
      const uploaded = await adminApi.uploadImage(file);
      updateOptionField(localKey, 'imageUrl', uploaded.fileUrl);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'อัปโหลดรูปตัวเลือกไม่สำเร็จ',
      });
    } finally {
      setUploadingOptionKey(null);
    }
  }

  async function handleSave(targetStatus: 'DRAFT' | 'PUBLISHED' | 'CLOSED') {
    setFeedback(null);

    if (!title.trim()) {
      setFeedback({ type: 'error', text: 'กรุณากรอกหัวข้อกิจกรรมโหวต' });
      return;
    }

    const startsAtDate = new Date(`${startDate}T${startTime || '00:00'}:00`);
    const endsAtDate = new Date(`${endDate}T${endTime || '23:59'}:00`);

    if (Number.isNaN(startsAtDate.getTime()) || Number.isNaN(endsAtDate.getTime())) {
      setFeedback({ type: 'error', text: 'กรุณาระบุวันและเวลาเปิด-ปิดรับโหวตให้ถูกต้อง' });
      return;
    }

    if (endsAtDate.getTime() <= startsAtDate.getTime()) {
      setFeedback({ type: 'error', text: 'วันเวลาปิดรับโหวตต้องอยู่หลังวันเวลาเริ่มเปิดโหวต' });
      return;
    }

    const cleanedOptions = options.map((opt, idx) => ({
      label: opt.label.trim(),
      description: opt.description.trim() || null,
      imageUrl: opt.imageUrl.trim() || null,
      displayOrder: idx + 1,
    }));

    if (cleanedOptions.length < 2) {
      setFeedback({ type: 'error', text: 'กรุณาเพิ่มตัวเลือกอย่างน้อย 2 แบบ' });
      return;
    }

    if (cleanedOptions.some((o) => !o.label)) {
      setFeedback({ type: 'error', text: 'กรุณากรอกชื่อตัวเลือกให้ครบทุกแบบ' });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim() || null,
        startsAt: startsAtDate.toISOString(),
        endsAt: endsAtDate.toISOString(),
        status: targetStatus,
        showResultsPublic,
        options: cleanedOptions,
      };

      if (mode === 'create') {
        const created = await adminApi.createPoll(payload);
        router.replace(`/admin/vote/${created.id}`);
      } else if (numericId !== null) {
        const updated = await adminApi.updatePoll(numericId, payload);
        setStatus(updated.status);
        setSlug(updated.slug);
        setFeedback({
          type: 'success',
          text:
            targetStatus === 'DRAFT'
              ? 'บันทึกฉบับร่างเรียบร้อยแล้ว'
              : targetStatus === 'CLOSED'
              ? 'ปิดรับการโหวตเรียบร้อยแล้ว'
              : 'บันทึกและเผยแพร่กิจกรรมโหวตเรียบร้อยแล้ว',
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'บันทึกกิจกรรมโหวตไม่สำเร็จ',
      });
    } finally {
      setSaving(false);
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
        {/* Top Sticky Bar */}
        <header className="z-30 border-b border-[#e2e4ec] bg-white px-5 sm:px-8 py-4 lg:sticky lg:top-0">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <Link
                href="/admin/vote"
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#616161] hover:text-[#e0678a]"
              >
                <img
                  src="/assets/admin/icon-back.svg"
                  alt=""
                  width={16}
                  height={16}
                  className="h-[16px] w-[16px]"
                />
                <span>กิจกรรมโหวตทั้งหมด</span>
              </Link>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-bold text-[24px] text-[#1f2022]">
                  {mode === 'create' ? 'สร้างกิจกรรมโหวตใหม่' : 'แก้ไขกิจกรรมโหวต'}
                </h1>
                <span className="inline-flex items-center rounded-full border border-[#f3c6d3] bg-[#fff0f4] px-3 py-0.5 text-[13px] font-bold text-[#c24a70]">
                  โหวต
                </span>
                {status === 'PUBLISHED' && (
                  <span className="rounded-full bg-[#e7f5ec] px-3 py-0.5 text-[13px] font-bold text-[#17693a]">
                    เปิดรับโหวต
                  </span>
                )}
                {status === 'CLOSED' && (
                  <span className="rounded-full bg-[#f1f3f5] px-3 py-0.5 text-[13px] font-bold text-[#616161]">
                    ปิดรับโหวตแล้ว
                  </span>
                )}
                {status === 'DRAFT' && (
                  <span className="rounded-full bg-[#fff4dc] px-3 py-0.5 text-[13px] font-bold text-[#8a5a00]">
                    ฉบับร่าง
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave('DRAFT')}
                className="h-[44px] rounded-[10px] border border-[#c9ccd8] bg-white px-5 font-bold text-[15px] text-[#1f2022] transition-colors hover:bg-[#f6f7fb] disabled:opacity-50 cursor-pointer"
              >
                บันทึกฉบับร่าง
              </button>
              {mode === 'edit' && status !== 'CLOSED' && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSave('CLOSED')}
                  className="h-[44px] rounded-[10px] border border-[#f5c2cf] bg-[#fff5f8] px-5 font-bold text-[15px] text-[#c24a70] transition-colors hover:bg-[#fce7ef] disabled:opacity-50 cursor-pointer"
                >
                  ปิดรับโหวต
                </button>
              )}
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave('PUBLISHED')}
                className="h-[44px] rounded-[10px] bg-[#c24a70] px-6 font-bold text-[15px] text-white transition-colors hover:bg-[#e0678a] disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'กำลังบันทึก...' : 'เผยแพร่โหวต'}
              </button>
            </div>
          </div>

          {feedback && (
            <div
              className={`mt-3 rounded-[10px] px-4 py-2.5 text-[14px] font-medium ${
                feedback.type === 'success'
                  ? 'border border-[#b7e4c7] bg-[#e7f5ec] text-[#17693a]'
                  : 'border border-[#f5c2cf] bg-[#fff3f6] text-[#b4234e]'
              }`}
            >
              {feedback.text}
            </div>
          )}
        </header>

        {loading ? (
          <div className="flex flex-1 items-center justify-center p-12 text-[15px] text-[#616161]">
            กำลังโหลดข้อมูลกิจกรรมโหวต...
          </div>
        ) : (
          <main className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_340px] gap-6 px-5 sm:px-8 py-6 items-start">
            {/* LEFT COLUMN: Poll Info & Options (matching Figma 248:5733) */}
            <div className="flex flex-col gap-6 min-w-0">
              {/* Title & Description Card */}
              <section className="rounded-[14px] border border-[#e2e4ec] bg-white p-6">
                <div className="mb-4">
                  <div className="mb-1.5 flex items-center justify-between text-[13px] text-[#616161]">
                    <label htmlFor="poll-title" className="font-bold text-[15px] text-[#1f2022]">
                      หัวข้อกิจกรรมโหวต <span className="text-[#c24a70]">*</span>
                    </label>
                    <span>{title.length} / 200</span>
                  </div>
                  <input
                    id="poll-title"
                    type="text"
                    maxLength={200}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="เช่น โหวตสีเสื้องานคืนสู่เหย้า"
                    className="h-[52px] w-full rounded-[10px] border border-[#c9ccd8] bg-white px-4 font-bold text-[20px] text-[#1f2022] placeholder:font-normal placeholder:text-[#9ca3af] focus:border-[#2c3882] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="poll-description"
                    className="mb-1.5 block font-bold text-[15px] text-[#1f2022]"
                  >
                    คำอธิบายกิจกรรมโหวต
                  </label>
                  <textarea
                    id="poll-description"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="เช่น สมาคมศิษย์เก่าโรงเรียนพรหมานุสรณ์จังหวัดเพชรบุรี จัดกิจกรรมคืนสู่เหย้า จึงอยากทราบว่าแต่ละคนอยากได้เสื้อแบบไหน"
                    className="w-full rounded-[10px] border border-[#c9ccd8] bg-white px-4 py-3 text-[15px] leading-[1.6] text-[#1f2022] placeholder:text-[#9ca3af] focus:border-[#2c3882] focus:outline-none"
                  />
                </div>
              </section>

              {/* Poll Options Builder */}
              <section className="rounded-[14px] border border-[#e2e4ec] bg-white p-6">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-bold text-[18px] text-[#1f2022]">
                      ตัวเลือกสำหรับโหวต ({options.length} แบบ)
                    </h2>
                    <p className="text-[13px] font-light text-[#616161]">
                      เพิ่มรูปภาพ ชื่อแบบ และคำอธิบายสั้นๆ ของแต่ละตัวเลือก (อย่างน้อย 2 แบบ — ผู้โหวตเลือกได้ 1 แบบ)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddOption}
                    className="inline-flex h-[40px] items-center gap-1.5 rounded-[10px] border border-[#2c3882] bg-white px-4 text-[14px] font-bold text-[#2c3882] transition-colors hover:border-[#e0678a] hover:text-[#e0678a] cursor-pointer"
                  >
                    <span>+ เพิ่มตัวเลือก</span>
                  </button>
                </div>

                <div className="flex flex-col gap-4">
                  {options.map((opt, idx) => {
                    const isUploading = uploadingOptionKey === opt.localKey;
                    const resolvedPreview = opt.imageUrl
                      ? adminApi.resolveUrl(opt.imageUrl, '/assets/vote/shirt-1.png')
                      : null;

                    return (
                      <div
                        key={opt.localKey}
                        className="flex flex-col md:flex-row gap-4 rounded-[12px] border border-[#e2e4ec] bg-[#fafbfc] p-4"
                      >
                        {/* Image Upload Preview */}
                        <div className="flex flex-col gap-2 md:w-[190px] shrink-0">
                          <div className="relative aspect-[384/440] w-full overflow-hidden rounded-[10px] border border-[#e2e4ec] bg-[#fcf3ea]">
                            {resolvedPreview ? (
                              <img
                                src={resolvedPreview}
                                alt={opt.label || `แบบที่ ${idx + 1}`}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full flex-col items-center justify-center p-3 text-center text-[13px] text-[#616161]">
                                <img
                                  src="/assets/admin/icon-image.svg"
                                  alt=""
                                  width={24}
                                  height={24}
                                  className="mb-1.5 opacity-50"
                                />
                                <span>ยังไม่มีรูปตัวเลือก</span>
                              </div>
                            )}
                            <span className="absolute left-2 top-2 rounded-full bg-[#2c3882] px-2.5 py-0.5 text-[12px] font-bold text-white">
                              แบบที่ {idx + 1}
                            </span>
                          </div>

                          <label className="flex h-[36px] w-full items-center justify-center gap-1.5 rounded-[8px] border border-[#f3c6d3] bg-[#fff5f8] text-[13px] font-bold text-[#c24a70] hover:bg-[#fce7ef] cursor-pointer">
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              className="hidden"
                              disabled={isUploading}
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                e.target.value = '';
                                if (file) void handleUploadOptionImage(opt.localKey, file);
                              }}
                            />
                            <span>{isUploading ? 'กำลังอัปโหลด...' : 'อัปโหลดรูป'}</span>
                          </label>
                        </div>

                        {/* Option Fields */}
                        <div className="flex flex-1 flex-col gap-3 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[15px] text-[#2c3882]">
                              แบบที่ {idx + 1}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMoveOption(idx, -1)}
                                title="เลื่อนขึ้น"
                                className="rounded border border-[#d6d9e2] bg-white px-2 py-0.5 text-[12px] text-[#464646] hover:text-[#e0678a] disabled:opacity-35 cursor-pointer"
                              >
                                ↑
                              </button>
                              <button
                                type="button"
                                disabled={idx === options.length - 1}
                                onClick={() => handleMoveOption(idx, 1)}
                                title="เลื่อนลง"
                                className="rounded border border-[#d6d9e2] bg-white px-2 py-0.5 text-[12px] text-[#464646] hover:text-[#e0678a] disabled:opacity-35 cursor-pointer"
                              >
                                ↓
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveOption(opt.localKey)}
                                title="ลบตัวเลือกนี้"
                                className="ml-1 rounded border border-[#f5c2cf] bg-[#fff5f8] px-2.5 py-0.5 text-[12px] font-bold text-[#c24a70] hover:bg-[#fce7ef] cursor-pointer"
                              >
                                ลบ
                              </button>
                            </div>
                          </div>

                          <label className="flex flex-col gap-1">
                            <span className="text-[13px] font-medium text-[#1f2022]">
                              ชื่อตัวเลือก <span className="text-[#c24a70]">*</span>
                            </span>
                            <input
                              type="text"
                              maxLength={200}
                              value={opt.label}
                              onChange={(e) =>
                                updateOptionField(opt.localKey, 'label', e.target.value)
                              }
                              placeholder="เช่น กรมท่า ลายอาคารเรียน"
                              className="h-[42px] rounded-[8px] border border-[#c9ccd8] bg-white px-3 text-[15px] text-[#1f2022] focus:border-[#2c3882] focus:outline-none"
                            />
                          </label>

                          <label className="flex flex-col gap-1">
                            <span className="text-[13px] font-medium text-[#1f2022]">
                              คำอธิบายสั้นๆ
                            </span>
                            <input
                              type="text"
                              maxLength={500}
                              value={opt.description}
                              onChange={(e) =>
                                updateOptionField(opt.localKey, 'description', e.target.value)
                              }
                              placeholder="เช่น เสื้อสีกรมท่า ลายเส้นอาคารเรียนสีชมพู"
                              className="h-[42px] rounded-[8px] border border-[#c9ccd8] bg-white px-3 text-[14px] text-[#1f2022] focus:border-[#2c3882] focus:outline-none"
                            />
                          </label>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* RIGHT COLUMN: Tag, Schedule, Settings */}
            <aside className="flex flex-col gap-5">
              {/* Tag & Activity Type Card */}
              <section className="rounded-[14px] border border-[#e2e4ec] bg-white p-5">
                <h2 className="font-bold text-[16px] text-[#1f2022]">หมวดหมู่กิจกรรม</h2>
                <div className="mt-3 flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#f3c6d3] bg-[#fff0f4] px-3.5 py-1 text-[14px] font-bold text-[#c24a70]">
                    <span className="size-2 rounded-full bg-[#c24a70]" />
                    โหวต
                  </span>
                  <span className="text-[13px] text-[#616161]">กำหนดอัตโนมัติ</span>
                </div>
                <p className="mt-2.5 text-[13px] font-light text-[#616161]">
                  ผู้โหวตไม่ต้องเข้าสู่ระบบ โดยจะยืนยันตัวตนด้วย ชื่อ-นามสกุล รุ่น และเบอร์โทรศัพท์ (1 คน ต่อ 1 เสียง)
                </p>
              </section>

              {/* Schedule Card */}
              <section className="rounded-[14px] border border-[#e2e4ec] bg-white p-5">
                <h2 className="mb-3 font-bold text-[16px] text-[#1f2022]">ระยะเวลาเปิดรับโหวต</h2>

                <div className="flex flex-col gap-3">
                  <div>
                    <label className="mb-1 block text-[13px] font-medium text-[#464646]">
                      วันเวลาเริ่มเปิดโหวต <span className="text-[#c24a70]">*</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="h-[40px] rounded-[8px] border border-[#c9ccd8] px-2.5 text-[14px] text-[#1f2022]"
                      />
                      <input
                        type="time"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        className="h-[40px] rounded-[8px] border border-[#c9ccd8] px-2.5 text-[14px] text-[#1f2022]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[13px] font-medium text-[#464646]">
                      วันเวลาปิดรับโหวต <span className="text-[#c24a70]">*</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="h-[40px] rounded-[8px] border border-[#c9ccd8] px-2.5 text-[14px] text-[#1f2022]"
                      />
                      <input
                        type="time"
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        className="h-[40px] rounded-[8px] border border-[#c9ccd8] px-2.5 text-[14px] text-[#1f2022]"
                      />
                    </div>
                  </div>
                </div>
              </section>

              {/* Settings Card */}
              <section className="rounded-[14px] border border-[#e2e4ec] bg-white p-5">
                <h2 className="mb-3 font-bold text-[16px] text-[#1f2022]">การแสดงผลคะแนน</h2>
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showResultsPublic}
                    onChange={(e) => setShowResultsPublic(e.target.checked)}
                    className="mt-1 size-4 accent-[#c24a70]"
                  />
                  <span className="text-[14px] leading-[1.5] text-[#1f2022]">
                    แสดงผลคะแนนโหวตให้ผู้โหวตเห็นหลังส่งคำตอบ
                  </span>
                </label>
              </section>

              {/* Public Link Card (Edit mode) */}
              {mode === 'edit' && slug && (
                <section className="rounded-[14px] border border-[#e2e4ec] bg-white p-5">
                  <h2 className="mb-2 font-bold text-[16px] text-[#1f2022]">ลิงก์หน้าโหวตสาธารณะ</h2>
                  <Link
                    href={`/vote/${slug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 break-all text-[14px] font-bold text-[#2c3882] hover:text-[#e0678a]"
                  >
                    <span>/vote/{slug}</span>
                    <img
                      src="/assets/icon-ext.svg"
                      alt=""
                      width={14}
                      height={14}
                      className="h-[14px] w-[14px] shrink-0"
                    />
                  </Link>
                </section>
              )}
            </aside>
          </main>
        )}
      </div>
    </div>
  );
}
