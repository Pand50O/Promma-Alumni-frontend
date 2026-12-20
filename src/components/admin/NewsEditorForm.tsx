'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { DeleteNewsModal } from '@/components/admin/DeleteNewsModal';
import { RichTextEditor } from '@/components/admin/RichTextEditor';
import {
  adminApi,
  type AdminNewsAttachment,
  type AdminTagRecord,
} from '@/lib/adminApi';
import { formatThaiShortDate } from '@/lib/api';

const TAG_SWATCH_COLORS = [
  '#f87171',
  '#fb7185',
  '#f472b6',
  '#fb923c',
  '#fbbf24',
  '#facc15',
  '#a3e635',
  '#4ade80',
  '#34d399',
  '#2dd4bf',
  '#22d3ee',
  '#38bdf8',
  '#60a5fa',
  '#818cf8',
  '#a78bfa',
  '#c084fc',
  '#e879f9',
  '#a8a29e',
];

interface NewsEditorFormProps {
  mode: 'create' | 'edit';
  newsId?: string;
}

function toDateInputValue(iso?: string | null): string {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function toTimeInputValue(iso?: string | null): string {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return '09:00';
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${min}`;
}

export function NewsEditorForm({ mode, newsId }: NewsEditorFormProps) {
  const router = useRouter();
  const coverImageInputRef = useRef<HTMLInputElement>(null);
  const pdfFileInputRef = useRef<HTMLInputElement>(null);

  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // News fields
  const [numericId, setNumericId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [bodyHtml, setBodyHtml] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<'DRAFT' | 'PUBLISHED' | 'SCHEDULED'>('DRAFT');
  const [publishDate, setPublishDate] = useState(() => toDateInputValue());
  const [publishTime, setPublishTime] = useState(() => toTimeInputValue());
  const [selectedTagId, setSelectedTagId] = useState<number | null>(null);
  const [attachments, setAttachments] = useState<AdminNewsAttachment[]>([]);
  const [featuredLabel, setFeaturedLabel] = useState<string | null>(null);

  // Tags & Add Category Popover
  const [tags, setTags] = useState<AdminTagRecord[]>([]);
  const [showAddTagModal, setShowAddTagModal] = useState(false);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState('#60a5fa');
  const [creatingTag, setCreatingTag] = useState(false);

  // Delete modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadInitial = useCallback(async () => {
    setLoading(true);
    try {
      const { user } = await adminApi.getMe();
      if (user.role !== 'ADMIN') {
        router.replace('/admin/login');
        return;
      }
      setAuthorized(true);

      const tagList = await adminApi.listTags();
      setTags(tagList);

      if (mode === 'edit' && newsId) {
        const record = await adminApi.getNewsById(newsId);
        setNumericId(record.id);
        setTitle(record.title);
        setSummary(record.summary ?? '');
        setBodyHtml(record.body ?? '');
        setCoverImageUrl(record.coverImageUrl);
        setStatus(record.status);
        setPublishDate(toDateInputValue(record.publishedAt ?? record.createdAt));
        setPublishTime(toTimeInputValue(record.publishedAt ?? record.createdAt));
        setSelectedTagId(record.tags?.[0]?.id ?? null);
        setAttachments(record.attachments ?? []);
        if (record.featuredNews) {
          setFeaturedLabel(
            record.featuredNews.displayOrder === 1
              ? 'ข่าวเด่น'
              : `ข่าวรอง #${record.featuredNews.displayOrder - 1}`
          );
        }
      } else if (tagList.length > 0) {
        setSelectedTagId(tagList[0].id);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('authentication') || msg.includes('401')) {
        router.replace('/admin/login');
        return;
      }
      setFeedback({ type: 'error', text: msg || 'ไม่สามารถโหลดข้อมูลข่าวได้' });
    } finally {
      setLoading(false);
    }
  }, [mode, newsId, router]);

  useEffect(() => {
    void loadInitial();
  }, [loadInitial]);

  async function handleUploadInlineImage(file: File): Promise<{ url: string; alt: string }> {
    setFeedback(null);
    try {
      const uploaded = await adminApi.uploadFile(file, title.trim() || undefined);
      return {
        url: adminApi.resolveUrl(uploaded.fileUrl),
        alt: uploaded.title,
      };
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'อัปโหลดรูปภาพไม่สำเร็จ',
      });
      throw err;
    }
  }

  async function handleUploadCover(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingCover(true);
    setFeedback(null);
    try {
      const uploaded = await adminApi.uploadFile(file, title.trim() || undefined);
      setCoverImageUrl(uploaded.fileUrl);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'อัปโหลดรูปหน้าปกไม่สำเร็จ',
      });
    } finally {
      setUploadingCover(false);
    }
  }

  async function handleUploadPdf(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingPdf(true);
    setFeedback(null);
    try {
      const uploaded = await adminApi.uploadFile(file, title.trim() || undefined);
      setAttachments((prev) => [
        ...prev,
        {
          fileType: uploaded.fileType,
          fileUrl: uploaded.fileUrl,
          fileName: uploaded.originalFileName,
          mimeType: uploaded.mimeType,
          fileSize: uploaded.fileSize,
          displayOrder: prev.length + 1,
        },
      ]);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'อัปโหลดไฟล์แนบไม่สำเร็จ',
      });
    } finally {
      setUploadingPdf(false);
    }
  }

  async function handleCreateTag(e: React.FormEvent) {
    e.preventDefault();
    if (!newTagName.trim()) return;
    setCreatingTag(true);
    try {
      const created = await adminApi.createTag({
        name: newTagName.trim(),
        color: newTagColor,
        scope: 'BOTH',
      });
      setTags((prev) => [...prev, created]);
      setSelectedTagId(created.id);
      setNewTagName('');
      setShowAddTagModal(false);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'เพิ่มหมวดหมู่ไม่สำเร็จ',
      });
    } finally {
      setCreatingTag(false);
    }
  }

  async function handleSave(targetMode: 'DRAFT' | 'PUBLISH') {
    setFeedback(null);
    const currentHtml = bodyHtml;

    if (!title.trim()) {
      setFeedback({ type: 'error', text: 'กรุณากรอกหัวข้อข่าว' });
      return;
    }
    if (!currentHtml.replace(/<[^>]+>/g, '').trim() && !currentHtml.includes('<img')) {
      setFeedback({ type: 'error', text: 'กรุณากรอกเนื้อหาข่าว' });
      return;
    }

    let computedStatus: 'DRAFT' | 'PUBLISHED' | 'SCHEDULED' = 'DRAFT';
    let publishedAtIso: string | null = null;

    if (publishDate) {
      const combined = new Date(`${publishDate}T${publishTime || '09:00'}:00`);
      if (!Number.isNaN(combined.getTime())) {
        publishedAtIso = combined.toISOString();
      }
    }

    if (targetMode === 'PUBLISH') {
      if (publishedAtIso && new Date(publishedAtIso).getTime() > Date.now() + 60_000) {
        computedStatus = 'SCHEDULED';
      } else {
        computedStatus = 'PUBLISHED';
        publishedAtIso = publishedAtIso ?? new Date().toISOString();
      }
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        summary: summary.trim() || null,
        body: currentHtml,
        coverImageUrl,
        status: computedStatus,
        publishedAt: publishedAtIso,
        tagIds: selectedTagId ? [selectedTagId] : [],
        attachments: attachments.map((att, idx) => ({
          fileType: att.fileType,
          fileUrl: att.fileUrl,
          fileName: att.fileName,
          mimeType: att.mimeType,
          fileSize: att.fileSize,
          displayOrder: idx + 1,
        })),
      };

      if (mode === 'create') {
        const created = await adminApi.createNews(payload);
        router.replace(`/admin/news/${created.id}`);
      } else if (numericId !== null) {
        const updated = await adminApi.updateNews(numericId, payload);
        setStatus(updated.status);
        setFeedback({
          type: 'success',
          text:
            computedStatus === 'DRAFT'
              ? 'บันทึกฉบับร่างเรียบร้อยแล้ว'
              : computedStatus === 'SCHEDULED'
              ? 'ตั้งเวลาเผยแพร่ข่าวเรียบร้อยแล้ว'
              : 'เผยแพร่ข่าวเรียบร้อยแล้ว',
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'บันทึกข่าวไม่สำเร็จ',
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (numericId === null) return;
    setDeleting(true);
    try {
      await adminApi.deleteNews(numericId);
      router.replace('/admin/news');
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'ลบข่าวไม่สำเร็จ',
      });
      setDeleting(false);
    }
  }

  const selectedTag = tags.find((t) => t.id === selectedTagId) ?? null;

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
        {/* Top Sticky Bar */}
        <header className="z-30 border-b border-[#e2e4ec] bg-white px-5 sm:px-8 py-4 lg:sticky lg:top-0">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <Link
                href="/admin/news"
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#616161] hover:text-[#e0678a]"
              >
                <img
                  src="/assets/admin/icon-back.svg"
                  alt=""
                  width={16}
                  height={16}
                  className="h-[16px] w-[16px]"
                />
                <span>ข่าวสารทั้งหมด</span>
              </Link>
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="font-bold text-[24px] text-[#1f2022]">
                  {mode === 'create' ? 'เพิ่มข่าวใหม่' : 'แก้ไขข่าว'}
                </h1>
                {status === 'PUBLISHED' && (
                  <span className="rounded-full bg-[#e7f5ec] px-3 py-0.5 text-[13px] font-bold text-[#17693a]">
                    เผยแพร่แล้ว
                  </span>
                )}
                {status === 'SCHEDULED' && (
                  <span className="rounded-full bg-[#e6e9f5] px-3 py-0.5 text-[13px] font-bold text-[#2c3882]">
                    ตั้งเวลาเผยแพร่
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
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave('PUBLISH')}
                className="h-[44px] rounded-[10px] bg-[#c24a70] px-6 font-bold text-[15px] text-white transition-colors hover:bg-[#e0678a] disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'กำลังบันทึก...' : 'เผยแพร่'}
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
            กำลังโหลดข้อมูลข่าว...
          </div>
        ) : (
          <main className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_340px] gap-6 px-5 sm:px-8 py-6 items-start">
            {/* LEFT COLUMN: Title, Rich Text Editor, PDF Attachments, News Card Preview */}
            <div className="flex flex-col gap-6 min-w-0">
              {/* Title + Rich Text Editor Card */}
              <div className="rounded-[14px] border border-[#e2e4ec] bg-white overflow-hidden">
                {/* Title Input */}
                <div className="border-b border-[#e2e4ec] px-6 pt-5 pb-4">
                  <div className="mb-1 flex items-center justify-between text-[13px] text-[#616161]">
                    <label htmlFor="news-title-input" className="font-medium">
                      หัวข้อข่าว <span className="text-[#c24a70]">*</span>
                    </label>
                    <span>{title.length} / 200</span>
                  </div>
                  <input
                    id="news-title-input"
                    type="text"
                    maxLength={200}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="พิมพ์หัวข้อข่าว..."
                    className="w-full font-bold text-[24px] sm:text-[28px] text-[#1f2022] placeholder:text-[#b4b8c5] focus:outline-none"
                  />
                </div>

                {/* Tiptap Rich Text Editor */}
                <RichTextEditor
                  value={bodyHtml}
                  onChange={setBodyHtml}
                  onUploadImage={handleUploadInlineImage}
                />
              </div>

              {/* PDF / File Attachments Card */}
              <div className="rounded-[14px] border border-[#e2e4ec] bg-white p-6">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-bold text-[18px] text-[#1f2022]">ไฟล์แนบ (PDF / รูปเพิ่มเติม)</h2>
                    <p className="text-[13px] font-light text-[#616161]">
                      แนบเอกสาร PDF กำหนดการ หรือรูปภาพเพิ่มเติมได้สูงสุดไฟล์ละ 10 MB
                    </p>
                  </div>
                  <input
                    ref={pdfFileInputRef}
                    type="file"
                    accept="application/pdf,image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => void handleUploadPdf(e)}
                  />
                  <button
                    type="button"
                    disabled={uploadingPdf}
                    onClick={() => pdfFileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-[10px] border border-[#2c3882] bg-white px-4 py-2 text-[14px] font-bold text-[#2c3882] hover:border-[#e0678a] hover:text-[#e0678a] cursor-pointer"
                  >
                    <img
                      src="/assets/admin/icon-upload.svg"
                      alt=""
                      width={15}
                      height={15}
                      className="h-[15px] w-[15px]"
                    />
                    <span>{uploadingPdf ? 'กำลังอัปโหลด...' : 'แนบไฟล์ PDF / รูป'}</span>
                  </button>
                </div>

                {attachments.length > 0 ? (
                  <ul className="flex flex-col gap-2">
                    {attachments.map((att, idx) => (
                      <li
                        key={`${att.fileUrl}-${idx}`}
                        className="flex items-center justify-between gap-3 rounded-[10px] border border-[#e2e4ec] bg-[#fafbfc] px-4 py-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="rounded bg-[#e6e9f5] px-2 py-0.5 text-[12px] font-bold text-[#2c3882]">
                            {att.fileType}
                          </span>
                          <a
                            href={adminApi.resolveUrl(att.fileUrl)}
                            target="_blank"
                            rel="noreferrer"
                            className="truncate text-[14px] font-medium text-[#1f2022] hover:text-[#e0678a]"
                          >
                            {att.fileName}
                          </a>
                          <span className="shrink-0 text-[12px] text-[#616161]">
                            ({(att.fileSize / (1024 * 1024)).toFixed(2)} MB)
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setAttachments((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-[13px] font-bold text-[#b20e26] hover:underline cursor-pointer"
                        >
                          ลบ
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[13px] font-light text-[#9aa0ac]">ยังไม่มีไฟล์แนบ</p>
                )}
              </div>

              {/* News Card Summary & Live Preview */}
              <div className="rounded-[14px] border border-[#e2e4ec] bg-white p-6">
                <h2 className="font-bold text-[18px] text-[#1f2022]">การ์ดข่าว</h2>
                <p className="mb-4 text-[13px] font-light text-[#616161]">
                  การ์ดนี้จะสร้างขึ้นจากหัวข้อข่าว หมวดหมู่ วันที่เผยแพร่ รูปหน้าปก และคำโปรย
                </p>

                <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between text-[13px]">
                      <label htmlFor="news-summary-input" className="font-medium text-[#1f2022]">
                        คำโปรย <span className="text-[#c24a70]">*</span>
                      </label>
                      <span className="text-[#616161]">{summary.length} / 500</span>
                    </div>
                    <textarea
                      id="news-summary-input"
                      rows={4}
                      maxLength={500}
                      value={summary}
                      onChange={(e) => setSummary(e.target.value)}
                      placeholder="สรุปสั้นๆ 1–2 ประโยคสำหรับแสดงในการ์ดหน้าข่าวสารและหน้าแรก..."
                      className="w-full rounded-[10px] border border-[#c9ccd8] bg-white p-3.5 text-[15px] text-[#1f2022] placeholder:text-[#9aa0ac] focus:border-[#2c3882] focus:outline-none"
                    />
                    <div className="rounded-[10px] bg-[#f6f7fb] p-3.5 text-[13px] text-[#464646]">
                      <p className="mb-1.5 font-bold text-[#1f2022]">ข้อมูลที่ใช้สร้างการ์ด</p>
                      <ul className="space-y-1 text-[12px] font-light">
                        <li>✓ รูปหน้าปก — จากกล่อง “รูปหน้าปก” ด้านขวา</li>
                        <li>✓ หมวดหมู่ และวันที่เผยแพร่ — จากกล่อง “การเผยแพร่”</li>
                        <li>✓ หัวข้อข่าว — จากช่องหัวข้อด้านบน</li>
                        <li>✓ คำโปรย — จากช่องด้านบนนี้</li>
                      </ul>
                    </div>
                  </div>

                  {/* Live Card Preview */}
                  <div>
                    <p className="mb-2 text-[13px] font-medium text-[#464646]">
                      ตัวอย่างการ์ดในหน้าข่าวสาร
                    </p>
                    <div className="overflow-hidden rounded-[10px] border border-[#e2e4ec] bg-white shadow-xs">
                      <div className="aspect-[496/279] w-full bg-[#f3f4f6]">
                        <img
                          src={adminApi.resolveUrl(coverImageUrl, '/assets/featured-card.png')}
                          alt={title || 'ตัวอย่างการ์ดข่าว'}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="flex flex-col gap-2 p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="rounded-[4px] border-[1.5px] px-2 py-0.5 text-[12px] font-bold"
                            style={{
                              borderColor: selectedTag?.color ?? '#60a5fa',
                              color: selectedTag?.color ?? '#60a5fa',
                            }}
                          >
                            {selectedTag?.name ?? 'หมวดหมู่'}
                          </span>
                          <span className="text-[13px] font-medium text-[#464646]">
                            {formatThaiShortDate(publishDate ? `${publishDate}T00:00:00` : null)}
                          </span>
                        </div>
                        <p className="line-clamp-2 font-bold text-[16px] leading-snug text-[#1f2022]">
                          {title || 'หัวข้อข่าวของคุณจะแสดงที่นี่'}
                        </p>
                        <p className="line-clamp-2 text-[13px] font-light text-[#464646]">
                          {summary || 'คำโปรยสั้นๆ ของข่าวจะแสดงที่นี่...'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT SIDEBAR: Publish Settings, Cover Image, Delete */}
            <div className="flex flex-col gap-5">
              {/* Publish Settings Card */}
              <div className="rounded-[14px] border border-[#e2e4ec] bg-white p-5">
                <h2 className="mb-4 font-bold text-[16px] text-[#1f2022]">การเผยแพร่</h2>

                {/* Category Dropdown + Add New Category */}
                <div className="mb-4 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="news-tag-select" className="text-[14px] font-medium text-[#1f2022]">
                      หมวดหมู่ <span className="text-[#c24a70]">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowAddTagModal((v) => !v)}
                      className="text-[13px] font-bold text-[#c24a70] hover:text-[#e0678a] cursor-pointer"
                    >
                      + เพิ่มหมวดหมู่
                    </button>
                  </div>

                  <select
                    id="news-tag-select"
                    value={selectedTagId ?? ''}
                    onChange={(e) =>
                      setSelectedTagId(e.target.value ? Number(e.target.value) : null)
                    }
                    className="h-[44px] w-full rounded-[10px] border border-[#c9ccd8] bg-white px-3 text-[14px] font-medium text-[#1f2022] focus:border-[#2c3882] focus:outline-none"
                  >
                    <option value="">— เลือกหมวดหมู่ —</option>
                    {tags.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>

                  {/* Inline Add New Category Popover (Figma 297:6311) */}
                  {showAddTagModal && (
                    <form
                      onSubmit={handleCreateTag}
                      className="mt-2 flex flex-col gap-3 rounded-[12px] border border-[#e2e4ec] bg-[#fafbfc] p-3.5"
                    >
                      <p className="font-bold text-[14px] text-[#1f2022]">เพิ่มหมวดหมู่ใหม่</p>
                      <input
                        type="text"
                        value={newTagName}
                        onChange={(e) => setNewTagName(e.target.value)}
                        placeholder="เช่น ศิษย์เก่าดีเด่น"
                        className="h-[38px] w-full rounded-[8px] border border-[#c9ccd8] bg-white px-3 text-[14px] text-[#1f2022] focus:border-[#2c3882] focus:outline-none"
                      />
                      <div className="grid grid-cols-9 gap-1.5">
                        {TAG_SWATCH_COLORS.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => setNewTagColor(hex)}
                            aria-label={`เลือกสี ${hex}`}
                            className={`h-[24px] w-[24px] rounded-full transition-transform cursor-pointer ${
                              newTagColor === hex ? 'ring-2 ring-[#1f2022] ring-offset-1 scale-110' : ''
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span
                          className="rounded-[4px] border-[1.5px] px-2.5 py-0.5 text-[12px] font-bold"
                          style={{ borderColor: newTagColor, color: newTagColor }}
                        >
                          {newTagName.trim() || 'ตัวอย่าง'}
                        </span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setShowAddTagModal(false)}
                            className="rounded-[8px] border border-[#c9ccd8] bg-white px-3 py-1 text-[13px] font-medium text-[#464646] cursor-pointer"
                          >
                            ยกเลิก
                          </button>
                          <button
                            type="submit"
                            disabled={creatingTag || !newTagName.trim()}
                            className="rounded-[8px] bg-[#c24a70] px-3 py-1 text-[13px] font-bold text-white hover:bg-[#e0678a] disabled:opacity-50 cursor-pointer"
                          >
                            เพิ่มหมวดหมู่
                          </button>
                        </div>
                      </div>
                    </form>
                  )}
                </div>

                {/* Publish Date & Time */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="publish-date" className="text-[13px] font-medium text-[#1f2022]">
                      วันที่เผยแพร่
                    </label>
                    <input
                      id="publish-date"
                      type="date"
                      value={publishDate}
                      onChange={(e) => setPublishDate(e.target.value)}
                      className="h-[42px] w-full rounded-[10px] border border-[#c9ccd8] bg-white px-2.5 text-[14px] text-[#1f2022]"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="publish-time" className="text-[13px] font-medium text-[#1f2022]">
                      เวลา
                    </label>
                    <input
                      id="publish-time"
                      type="time"
                      value={publishTime}
                      onChange={(e) => setPublishTime(e.target.value)}
                      className="h-[42px] w-full rounded-[10px] border border-[#c9ccd8] bg-white px-2.5 text-[14px] text-[#1f2022]"
                    />
                  </div>
                </div>
                <p className="mt-2 text-[12px] font-light text-[#616161]">
                  หากตั้งวันที่/เวลาเป็นอนาคต ระบบจะบันทึกเป็นสถานะ “ตั้งเวลาเผยแพร่” ให้อัตโนมัติ
                </p>
              </div>

              {/* Cover Image Card */}
              <div className="rounded-[14px] border border-[#e2e4ec] bg-white p-5">
                <h2 className="mb-3 font-bold text-[16px] text-[#1f2022]">รูปหน้าปก</h2>
                <div className="mb-3 aspect-[16/9] w-full overflow-hidden rounded-[10px] bg-[#f3f4f6]">
                  <img
                    src={adminApi.resolveUrl(coverImageUrl, '/assets/featured-primary.png')}
                    alt="รูปหน้าปกข่าว"
                    className="h-full w-full object-cover"
                  />
                </div>
                <input
                  ref={coverImageInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => void handleUploadCover(e)}
                />
                <button
                  type="button"
                  disabled={uploadingCover}
                  onClick={() => coverImageInputRef.current?.click()}
                  className="flex w-full items-center justify-center gap-2 rounded-[10px] border border-[#c9ccd8] bg-white py-2.5 text-[14px] font-bold text-[#1f2022] transition-colors hover:border-[#e0678a] hover:text-[#e0678a] cursor-pointer"
                >
                  <img
                    src="/assets/admin/icon-image.svg"
                    alt=""
                    width={16}
                    height={16}
                    className="h-[16px] w-[16px]"
                  />
                  <span>{uploadingCover ? 'กำลังอัปโหลด...' : 'เปลี่ยนรูปหน้าปก'}</span>
                </button>
              </div>

              {/* Delete News Button (edit mode only) */}
              {mode === 'edit' && numericId !== null && (
                <button
                  type="button"
                  onClick={() => setDeleteModalOpen(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-[10px] border border-[#f5c2cf] bg-white py-3 font-bold text-[15px] text-[#b20e26] transition-colors hover:bg-[#fde8eb] cursor-pointer"
                >
                  <img
                    src="/assets/admin/icon-trash.svg"
                    alt=""
                    width={16}
                    height={16}
                    className="h-[16px] w-[16px]"
                  />
                  <span>ลบข่าวนี้</span>
                </button>
              )}
            </div>
          </main>
        )}
      </div>

      <DeleteNewsModal
        open={deleteModalOpen}
        newsTitle={title}
        featuredLabel={featuredLabel}
        deleting={deleting}
        onCancel={() => setDeleteModalOpen(false)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
