'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import {
  adminApi,
  type AdminBannerRecord,
  type AdminFeaturedNewsRecord,
  type AdminNewsRecord,
  type AdminPollRecord,
  type MediaAssetItem,
} from '@/lib/adminApi';
import { formatThaiShortDate } from '@/lib/api';

const MAX_BANNER_SLIDES = 5;
const MAX_SECONDARY_NEWS = 6;

interface DraftSlideItem {
  key: string;
  serverId?: number;
  mediaId: number;
  title: string;
  description?: string | null;
  imageUrl: string;
}

interface SelectableFeaturedItem {
  key: string; // "news-1" | "poll-2"
  kind: 'NEWS' | 'POLL';
  id: number;
  title: string;
  slug: string;
  href: string;
  summary: string | null;
  coverImageUrl: string | null;
  status: string;
  dateIso: string;
  tagName: string;
  tagColor: string;
  allTagNames: string[];
}

function getFeaturedItemKey(f: AdminFeaturedNewsRecord): string | null {
  if (f.pollId) return `poll-${f.pollId}`;
  if (f.newsId) return `news-${f.newsId}`;
  return null;
}

export default function AdminHomepageManager() {
  const router = useRouter();

  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingBannerImage, setUploadingBannerImage] = useState(false);
  const [deletingMediaId, setDeletingMediaId] = useState<number | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Collapsible sections
  const [bannerExpanded, setBannerExpanded] = useState(true);
  const [newsExpanded, setNewsExpanded] = useState(true);

  // Section 1: Hero banners
  const [bannerSlides, setBannerSlides] = useState<DraftSlideItem[]>([]);
  const [activeBannerPreviewIdx, setActiveBannerPreviewIdx] = useState(0);

  // Section 2: Featured news & polls (Primary + Secondary)
  const [allNews, setAllNews] = useState<AdminNewsRecord[]>([]);
  const [allPolls, setAllPolls] = useState<AdminPollRecord[]>([]);
  const [primaryKey, setPrimaryKey] = useState<string | null>(null);
  const [secondaryKeys, setSecondaryKeys] = useState<string[]>([]);
  const [newsSearch, setNewsSearch] = useState('');
  const [selectedTagFilter, setSelectedTagFilter] = useState<string>('ALL');

  // Shared Media Library
  const [mediaAssets, setMediaAssets] = useState<MediaAssetItem[]>([]);

  // Server snapshots for "ยกเลิกการแก้ไข" & diffing on publish
  const serverBannersRef = useRef<AdminBannerRecord[]>([]);
  const serverFeaturedRef = useRef<AdminFeaturedNewsRecord[]>([]);

  // Drag-and-drop state
  const [dragState, setDragState] = useState<{
    group: 'banner' | 'secondary';
    fromIndex: number;
  } | null>(null);

  const bannerFileInputRef = useRef<HTMLInputElement>(null);

  const loadAllData = useCallback(async () => {
    setLoading(true);
    setStatusMessage(null);
    try {
      const { user } = await adminApi.getMe();
      if (user.role !== 'ADMIN') {
        router.replace('/admin/login');
        return;
      }
      setAuthorized(true);

      const [media, banners, featured, news, polls] = await Promise.all([
        adminApi.listMediaImages(),
        adminApi.listBanners(),
        adminApi.listFeaturedNews(),
        adminApi.listAllNews(),
        adminApi.listAllPolls().catch(() => [] as AdminPollRecord[]),
      ]);

      serverBannersRef.current = banners;
      serverFeaturedRef.current = featured;

      setMediaAssets(media);
      setAllNews(news);
      setAllPolls(polls);

      setBannerSlides(
        banners.map((b) => ({
          key: `banner-${b.id}`,
          serverId: b.id,
          mediaId: b.mediaId,
          title: b.title,
          description: b.subtitle,
          imageUrl: adminApi.resolveUrl(b.media.fileUrl, '/assets/hero-banner.png'),
        }))
      );

      const orderedFeatured = [...featured].sort((a, b) => a.displayOrder - b.displayOrder);
      const orderedKeys = orderedFeatured
        .map(getFeaturedItemKey)
        .filter((k): k is string => Boolean(k));
      setPrimaryKey(orderedKeys[0] ?? null);
      setSecondaryKeys(orderedKeys.slice(1));
      setHasUnsavedChanges(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('authentication') || msg.includes('401')) {
        router.replace('/admin/login');
        return;
      }
      setStatusMessage({
        type: 'error',
        text: `ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ (${msg || 'โปรดตรวจสอบว่า Backend กำลังรันอยู่'})`,
      });
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadAllData();
  }, [loadAllData]);

  // --- Media upload & delete ---
  async function handleUploadImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingBannerImage(true);
    setStatusMessage(null);
    try {
      const uploaded = await adminApi.uploadImage(file);
      setMediaAssets((prev) => [uploaded, ...prev]);
      setStatusMessage({ type: 'success', text: `อัปโหลดภาพ "${uploaded.title}" สำเร็จ` });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'อัปโหลดภาพไม่สำเร็จ',
      });
    } finally {
      setUploadingBannerImage(false);
    }
  }

  async function handleDeleteMedia(asset: MediaAssetItem, e: React.MouseEvent) {
    e.stopPropagation();

    const isSelectedInBanner = bannerSlides.some((s) => s.mediaId === asset.id);
    if (isSelectedInBanner) {
      setStatusMessage({
        type: 'error',
        text: `ไม่สามารถลบ "${asset.title}" ได้ เพราะกำลังถูกเลือกใช้ในสไลด์ Banner (เอาออกจากสไลด์ก่อนแล้วกดเผยแพร่)`,
      });
      return;
    }

    const confirmed = window.confirm(`ต้องการลบรูป "${asset.title}" ออกจากคลังภาพใช่หรือไม่?`);
    if (!confirmed) return;

    setDeletingMediaId(asset.id);
    setStatusMessage(null);
    try {
      await adminApi.deleteMedia(asset.id);
      setMediaAssets((prev) => prev.filter((item) => item.id !== asset.id));
      setStatusMessage({ type: 'success', text: `ลบรูป "${asset.title}" ออกจากคลังภาพแล้ว` });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'ลบรูปไม่สำเร็จ',
      });
    } finally {
      setDeletingMediaId(null);
    }
  }

  // --- Banner slide helpers ---
  function toggleBannerMedia(asset: MediaAssetItem) {
    const existingIdx = bannerSlides.findIndex((s) => s.mediaId === asset.id);
    if (existingIdx >= 0) {
      setBannerSlides((prev) => prev.filter((_, i) => i !== existingIdx));
      setHasUnsavedChanges(true);
      return;
    }
    if (bannerSlides.length >= MAX_BANNER_SLIDES) {
      setStatusMessage({
        type: 'error',
        text: `เลือกภาพสไลด์ด้านบนสุดได้สูงสุด ${MAX_BANNER_SLIDES} ภาพ`,
      });
      return;
    }
    setBannerSlides((prev) => [
      ...prev,
      {
        key: `banner-new-${asset.id}-${Date.now()}`,
        mediaId: asset.id,
        title: asset.title,
        imageUrl: adminApi.resolveUrl(asset.fileUrl, '/assets/hero-banner.png'),
      },
    ]);
    setHasUnsavedChanges(true);
  }

  // --- Drag & Drop Reorder ---
  function handleDropReorder(group: 'banner' | 'secondary', toIndex: number) {
    if (!dragState || dragState.group !== group || dragState.fromIndex === toIndex) {
      setDragState(null);
      return;
    }
    const { fromIndex } = dragState;

    if (group === 'banner') {
      setBannerSlides((prev) => {
        const next = [...prev];
        const [moved] = next.splice(fromIndex, 1);
        next.splice(toIndex, 0, moved);
        return next;
      });
    } else {
      setSecondaryKeys((prev) => {
        const next = [...prev];
        const [moved] = next.splice(fromIndex, 1);
        next.splice(toIndex, 0, moved);
        return next;
      });
    }

    setHasUnsavedChanges(true);
    setDragState(null);
  }

  // --- Featured News & Poll helpers ---
  function handleSelectPrimary(itemKey: string) {
    setSecondaryKeys((prev) => prev.filter((k) => k !== itemKey));
    setPrimaryKey(itemKey);
    setHasUnsavedChanges(true);
  }

  function handleAddSecondary(itemKey: string) {
    if (itemKey === primaryKey || secondaryKeys.includes(itemKey)) return;
    if (secondaryKeys.length >= MAX_SECONDARY_NEWS) {
      setStatusMessage({
        type: 'error',
        text: `เลือกข่าวรองได้สูงสุด ${MAX_SECONDARY_NEWS} รายการ`,
      });
      return;
    }
    setSecondaryKeys((prev) => [...prev, itemKey]);
    setHasUnsavedChanges(true);
  }

  function handleRemovePrimary() {
    setPrimaryKey(null);
    setHasUnsavedChanges(true);
  }

  function handleRemoveSecondary(itemKey: string) {
    setSecondaryKeys((prev) => prev.filter((k) => k !== itemKey));
    setHasUnsavedChanges(true);
  }

  // --- Publish all changes to Express Backend ---
  async function handlePublishHomepage() {
    setSaving(true);
    setStatusMessage(null);
    try {
      // 1. Sync Banners
      const oldBanners = serverBannersRef.current;
      const keptBannerServerIds = new Set(
        bannerSlides.map((s) => s.serverId).filter((id): id is number => id !== undefined)
      );
      for (const old of oldBanners) {
        if (!keptBannerServerIds.has(old.id)) {
          await adminApi.deleteBanner(old.id);
        }
      }
      const finalBannerIds: number[] = [];
      for (let i = 0; i < bannerSlides.length; i++) {
        const slide = bannerSlides[i];
        if (slide.serverId) {
          finalBannerIds.push(slide.serverId);
        } else {
          const created = await adminApi.createBanner({
            title: slide.title,
            mediaId: slide.mediaId,
            displayOrder: i + 1,
            isActive: true,
          });
          finalBannerIds.push(created.id);
        }
      }
      if (finalBannerIds.length > 0) {
        await adminApi.reorderBanners(finalBannerIds);
      }

      // 2. Sync Featured News & Polls
      const desiredKeysOrder = [
        ...(primaryKey !== null ? [primaryKey] : []),
        ...secondaryKeys.filter((k) => k !== primaryKey),
      ];
      const oldFeatured = serverFeaturedRef.current;
      const desiredSet = new Set(desiredKeysOrder);
      const existingByKey = new Map<string, AdminFeaturedNewsRecord>();
      for (const f of oldFeatured) {
        const k = getFeaturedItemKey(f);
        if (k) existingByKey.set(k, f);
      }

      for (const old of oldFeatured) {
        const k = getFeaturedItemKey(old);
        if (!k || !desiredSet.has(k)) {
          await adminApi.deleteFeaturedNews(old.id);
        }
      }

      const finalFeaturedIds: number[] = [];
      for (let i = 0; i < desiredKeysOrder.length; i++) {
        const key = desiredKeysOrder[i];
        const existing = existingByKey.get(key);
        if (existing) {
          finalFeaturedIds.push(existing.id);
        } else if (key.startsWith('poll-')) {
          const pollId = Number(key.slice(5));
          const created = await adminApi.addFeaturedNews({ pollId, displayOrder: i + 1 });
          finalFeaturedIds.push(created.id);
        } else {
          const newsId = Number(key.slice(5));
          const created = await adminApi.addFeaturedNews({ newsId, displayOrder: i + 1 });
          finalFeaturedIds.push(created.id);
        }
      }
      if (finalFeaturedIds.length > 0) {
        await adminApi.reorderFeaturedNews(finalFeaturedIds);
      }

      await loadAllData();
      setStatusMessage({ type: 'success', text: 'เผยแพร่การแก้ไขหน้าแรกเรียบร้อยแล้ว' });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'บันทึกข้อมูลไม่สำเร็จ',
      });
    } finally {
      setSaving(false);
    }
  }

  // Derived unified list (News + Polls) for Featured News Section
  const allSelectableItems = useMemo<SelectableFeaturedItem[]>(() => {
    const newsItems: SelectableFeaturedItem[] = allNews.map((n) => ({
      key: `news-${n.id}`,
      kind: 'NEWS',
      id: n.id,
      title: n.title,
      slug: n.slug,
      href: `/news/${n.slug}`,
      summary: n.summary,
      coverImageUrl: n.coverImageUrl,
      status: n.status,
      dateIso: n.publishedAt ?? n.createdAt,
      tagName: n.tags?.[0]?.name ?? 'ข่าวสาร',
      tagColor: n.tags?.[0]?.color ?? '#2c3882',
      allTagNames: (n.tags ?? []).map((t) => t.name),
    }));

    const pollItems: SelectableFeaturedItem[] = allPolls.map((p) => ({
      key: `poll-${p.id}`,
      kind: 'POLL',
      id: p.id,
      title: p.title,
      slug: p.slug,
      href: `/vote/${p.slug}`,
      summary: p.description,
      coverImageUrl: p.options[0]?.imageUrl ?? '/assets/vote/shirt-1.png',
      status: p.status,
      dateIso: p.endsAt,
      tagName: 'โหวต',
      tagColor: '#c24a70',
      allTagNames: ['โหวต'],
    }));

    return [...pollItems, ...newsItems];
  }, [allNews, allPolls]);

  const itemByKey = useMemo(
    () => new Map(allSelectableItems.map((item) => [item.key, item])),
    [allSelectableItems]
  );
  const primaryNews = primaryKey !== null ? itemByKey.get(primaryKey) ?? null : null;
  const secondaryNewsList = secondaryKeys
    .map((k) => itemByKey.get(k))
    .filter((item): item is SelectableFeaturedItem => Boolean(item));

  const availableTagNames = useMemo(() => {
    const names = new Set<string>();
    if (allPolls.length > 0) {
      names.add('โหวต');
    }
    for (const item of allNews) {
      for (const t of item.tags ?? []) {
        names.add(t.name);
      }
    }
    return Array.from(names);
  }, [allNews, allPolls.length]);

  const filteredNewsList = useMemo(() => {
    return allSelectableItems.filter((item) => {
      if (selectedTagFilter !== 'ALL' && !item.allTagNames.includes(selectedTagFilter)) {
        return false;
      }
      if (newsSearch.trim()) {
        const q = newsSearch.trim().toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          (item.summary ?? '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allSelectableItems, selectedTagFilter, newsSearch]);

  const activeBannerPreview = bannerSlides[activeBannerPreviewIdx] ?? bannerSlides[0] ?? null;

  if (!authorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f6f7fb] text-[15px] text-[#616161]">
        กำลังตรวจสอบสิทธิ์ผู้ดูแลระบบ...
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col lg:flex-row bg-[#f6f7fb]">
      <AdminSidebar />

      <div className="flex flex-1 flex-col min-w-0">
        {/* Sticky Top Header */}
        <header className="z-30 border-b border-[#e2e4ec] bg-white px-5 sm:px-8 py-4 lg:sticky lg:top-0">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="font-bold text-[24px] sm:text-[26px] text-[#1f2022]">
                  จัดการหน้าแรก
                </h1>
                {hasUnsavedChanges ? (
                  <span className="inline-flex items-center rounded-full bg-[#fef3c7] px-3 py-1 text-[13px] font-semibold text-[#92400e]">
                    ยังไม่ได้เผยแพร่การแก้ไข
                  </span>
                ) : (
                  <span className="inline-flex items-center rounded-full bg-[#e7f5ec] px-3 py-1 text-[13px] font-semibold text-[#17693a]">
                    เผยแพร่ล่าสุดแล้ว
                  </span>
                )}
              </div>
              <p className="text-[14px] font-light text-[#616161]">
                จัดการสไลด์ภาพด้านบนสุด และข่าวเด่น/ข่าวรองที่จะแสดงบนหน้าแรก
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={!hasUnsavedChanges || saving}
                onClick={() => void loadAllData()}
                className="rounded-[10px] border border-[#c9ccd8] bg-white px-4 py-2.5 text-[15px] font-medium text-[#464646] transition-colors hover:bg-[#f6f7fb] disabled:opacity-45 cursor-pointer disabled:cursor-default"
              >
                ยกเลิกการแก้ไข
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => void handlePublishHomepage()}
                className="rounded-[10px] bg-[#c24a70] px-5 py-2.5 text-[15px] font-bold text-white transition-colors hover:bg-[#e0678a] disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'กำลังเผยแพร่...' : 'เผยแพร่หน้าแรก'}
              </button>
            </div>
          </div>

          {statusMessage && (
            <div
              className={`mt-3 rounded-[10px] px-4 py-2.5 text-[14px] font-medium ${
                statusMessage.type === 'success'
                  ? 'border border-[#b7e4c7] bg-[#e7f5ec] text-[#17693a]'
                  : 'border border-[#f5c2cf] bg-[#fff3f6] text-[#b4234e]'
              }`}
            >
              {statusMessage.text}
            </div>
          )}
        </header>

        {loading ? (
          <div className="flex flex-1 items-center justify-center p-12 text-[16px] text-[#616161]">
            กำลังโหลดข้อมูลหน้าแรก...
          </div>
        ) : (
          <main className="flex flex-col divide-y divide-[#e2e4ec]">
            {/* ================================================================
                SECTION 1: สไลด์ภาพด้านบนสุด (Hero Banner)
            ================================================================ */}
            <section className="px-5 sm:px-8 py-7">
              <div className="flex flex-wrap items-center gap-3">
                <span className="flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-full bg-[#2c3882] font-bold text-[16px] text-white">
                  1
                </span>
                <div className="flex-1 min-w-[200px]">
                  <h2 className="font-bold text-[20px] text-[#1f2022]">สไลด์ภาพด้านบนสุด</h2>
                  <p className="text-[14px] font-light text-[#616161]">
                    ภาพ 1–5 ภาพที่จะหมุนแสดงเต็มความกว้างด้านบนสุดของหน้าแรก (เลื่อนอัตโนมัติทุก 5 วินาที)
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setBannerExpanded((prev) => !prev)}
                  className="inline-flex items-center gap-2 rounded-[10px] border border-[#c9ccd8] bg-white px-4 py-2 text-[14px] font-medium text-[#1f2022] hover:bg-[#f6f7fb] cursor-pointer"
                >
                  <span>{bannerExpanded ? 'ย่อส่วนนี้' : 'ขยายส่วนนี้'}</span>
                  <img
                    src="/assets/admin/icon-chevron-up.svg"
                    alt=""
                    width={16}
                    height={16}
                    className={`h-[16px] w-[16px] transition-transform ${
                      bannerExpanded ? '' : 'rotate-180'
                    }`}
                  />
                </button>
              </div>

              {bannerExpanded && (
                <div className="mt-5 grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
                  <div className="flex flex-col gap-5">
                    <div className="rounded-[14px] border border-[#e2e4ec] bg-white p-5">
                      <p className="mb-3 font-bold text-[16px] text-[#1f2022]">
                        ตัวอย่างบนหน้าแรก
                      </p>
                      <div className="relative aspect-[1920/964] w-full overflow-hidden rounded-[12px] bg-[#10213b]">
                        <img
                          src={activeBannerPreview?.imageUrl ?? '/assets/hero-banner.png'}
                          alt={activeBannerPreview?.title ?? 'ตัวอย่างแบนเนอร์'}
                          className="h-full w-full object-cover"
                        />
                        {bannerSlides.length > 1 && (
                          <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2">
                            {bannerSlides.map((s, idx) => (
                              <button
                                key={s.key}
                                type="button"
                                onClick={() => setActiveBannerPreviewIdx(idx)}
                                className={`h-2.5 w-2.5 rounded-full cursor-pointer ${
                                  idx === activeBannerPreviewIdx ? 'bg-white' : 'bg-white/45'
                                }`}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="rounded-[14px] border border-[#e2e4ec] bg-white p-5">
                      <div className="mb-4 flex items-center justify-between">
                        <p className="font-bold text-[16px] text-[#1f2022]">
                          ภาพที่จะโชว์ (ลากเพื่อเรียงลำดับ)
                        </p>
                        <span className="rounded-full bg-[#e7f5ec] px-3 py-1 text-[13px] font-bold text-[#17693a]">
                          เลือกแล้ว {bannerSlides.length} / {MAX_BANNER_SLIDES}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                        {bannerSlides.map((slide, idx) => (
                          <div
                            key={slide.key}
                            draggable
                            onDragStart={() => setDragState({ group: 'banner', fromIndex: idx })}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={() => handleDropReorder('banner', idx)}
                            onClick={() => setActiveBannerPreviewIdx(idx)}
                            className="flex flex-col gap-1.5 cursor-grab active:cursor-grabbing"
                          >
                            <div className="relative aspect-[16/9] overflow-hidden rounded-[8px] border border-[#e2e4ec] bg-[#f3f4f6]">
                              <img
                                src={slide.imageUrl}
                                alt={slide.title}
                                className="h-full w-full object-cover"
                              />
                              <span className="absolute left-1.5 top-1.5 flex h-[22px] w-[22px] items-center justify-center rounded-full bg-[#10213b] text-[12px] font-bold text-white">
                                {idx + 1}
                              </span>
                              <button
                                type="button"
                                aria-label="ลบแบนเนอร์นี้"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setBannerSlides((prev) => prev.filter((_, i) => i !== idx));
                                  setHasUnsavedChanges(true);
                                }}
                                className="absolute right-1.5 top-1.5 flex h-[22px] w-[22px] items-center justify-center rounded-full bg-white shadow hover:bg-[#fff3f6] cursor-pointer"
                              >
                                <img
                                  src="/assets/admin/icon-x.svg"
                                  alt=""
                                  width={12}
                                  height={12}
                                  className="h-[12px] w-[12px]"
                                />
                              </button>
                            </div>
                            <div className="flex items-center gap-1">
                              <img
                                src="/assets/admin/icon-grip.svg"
                                alt=""
                                width={14}
                                height={14}
                                className="h-[14px] w-[14px] shrink-0 opacity-60"
                              />
                              <p className="truncate text-[13px] font-medium text-[#1f2022]">
                                {slide.title}
                              </p>
                            </div>
                          </div>
                        ))}

                        {bannerSlides.length < MAX_BANNER_SLIDES && (
                          <div className="flex aspect-[16/9] flex-col items-center justify-center rounded-[8px] border border-dashed border-[#c9ccd8] bg-[#faf9fd] p-2 text-center text-[12px] text-[#616161]">
                            <span className="text-[18px] leading-none">+</span>
                            <span className="mt-1">ภาพที่ {bannerSlides.length + 1} (เลือกจากคลัง)</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Media Library Picker with Delete Button */}
                  <div className="rounded-[14px] border border-[#e2e4ec] bg-white p-5">
                    <p className="mb-3 font-bold text-[16px] text-[#1f2022]">คลังภาพ</p>
                    <input
                      ref={bannerFileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => void handleUploadImage(e)}
                    />
                    <button
                      type="button"
                      disabled={uploadingBannerImage}
                      onClick={() => bannerFileInputRef.current?.click()}
                      className="flex w-full items-center justify-center gap-2 rounded-[10px] border border-[#f3c6d3] bg-[#fff5f8] py-2.5 text-[14px] font-bold text-[#c24a70] transition-colors hover:bg-[#fce7ef] cursor-pointer"
                    >
                      <img
                        src="/assets/admin/icon-upload.svg"
                        alt=""
                        width={16}
                        height={16}
                        className="h-[16px] w-[16px]"
                      />
                      <span>
                        {uploadingBannerImage ? 'กำลังอัปโหลด...' : 'อัปโหลดภาพใหม่'}
                      </span>
                    </button>
                    <p className="mt-2 mb-3 text-[12px] font-light text-[#616161]">
                      JPG, PNG, WebP ไม่เกิน 10 MB · แนะนำ 1920 × 964 px
                    </p>

                    <div className="grid max-h-[420px] grid-cols-2 gap-2.5 overflow-y-auto pr-1">
                      {mediaAssets.map((asset) => {
                        const selectedIdx = bannerSlides.findIndex((s) => s.mediaId === asset.id);
                        const isSelected = selectedIdx >= 0;
                        const isDeleting = deletingMediaId === asset.id;

                        return (
                          <div
                            key={asset.id}
                            role="button"
                            tabIndex={0}
                            onClick={() => toggleBannerMedia(asset)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                toggleBannerMedia(asset);
                              }
                            }}
                            className={`group relative aspect-[16/10] overflow-hidden rounded-[8px] border-2 transition-all cursor-pointer ${
                              isSelected
                                ? 'border-[#c24a70]'
                                : 'border-transparent hover:border-[#e0678a]'
                            }`}
                          >
                            <img
                              src={adminApi.resolveUrl(asset.fileUrl)}
                              alt={asset.title}
                              className="h-full w-full object-cover"
                            />

                            {/* Delete button (top-left) */}
                            <button
                              type="button"
                              disabled={isDeleting}
                              title="ลบรูปออกจากคลังภาพ"
                              aria-label={`ลบรูป ${asset.title}`}
                              onClick={(e) => void handleDeleteMedia(asset, e)}
                              className="absolute left-1.5 top-1.5 z-10 flex h-[24px] w-[24px] items-center justify-center rounded-full bg-white/95 text-[#b4234e] shadow transition-all hover:bg-[#b4234e] hover:text-white disabled:opacity-50 cursor-pointer"
                            >
                              <svg
                                width="13"
                                height="13"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <path d="M3 6h18" />
                                <path d="M8 6V4h8v2" />
                                <path d="M19 6l-1 14H6L5 6" />
                                <path d="M10 11v6" />
                                <path d="M14 11v6" />
                              </svg>
                            </button>

                            {/* Order / Select badge (top-right) */}
                            <span
                              className={`absolute right-1.5 top-1.5 flex h-[24px] w-[24px] items-center justify-center rounded-full text-[12px] font-bold shadow ${
                                isSelected
                                  ? 'bg-[#c24a70] text-white'
                                  : 'bg-white text-[#1f2022] group-hover:bg-[#e0678a] group-hover:text-white'
                              }`}
                            >
                              {isSelected ? selectedIdx + 1 : '+'}
                            </span>

                            <span className="absolute inset-x-0 bottom-0 truncate bg-black/55 px-1.5 py-0.5 text-left text-[11px] text-white">
                              {asset.title}
                            </span>
                          </div>
                        );
                      })}
                      {mediaAssets.length === 0 && (
                        <p className="col-span-2 py-8 text-center text-[13px] text-[#616161]">
                          ยังไม่มีภาพในคลังภาพ กดอัปโหลดภาพใหม่ด้านบนได้เลย
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* ================================================================
                SECTION 2: ข่าวบนหน้าแรก (Featured News)
            ================================================================ */}
            <section className="px-5 sm:px-8 py-7 pb-14">
              <div className="flex flex-wrap items-center gap-3">
                <span className="flex h-[32px] w-[32px] shrink-0 items-center justify-center rounded-full bg-[#2c3882] font-bold text-[16px] text-white">
                  2
                </span>
                <div className="flex-1 min-w-[200px]">
                  <h2 className="font-bold text-[20px] text-[#1f2022]">ข่าวบนหน้าแรก</h2>
                  <p className="text-[14px] font-light text-[#616161]">
                    เลือก 1 ข่าวเป็น “ข่าวเด่น” (แสดงใหญ่) และ 3–6 ข่าวเป็น “ข่าวรอง” (แสดงเป็นการ์ดเลื่อนได้ด้านล่าง)
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setNewsExpanded((prev) => !prev)}
                  className="inline-flex items-center gap-2 rounded-[10px] border border-[#c9ccd8] bg-white px-4 py-2 text-[14px] font-medium text-[#1f2022] hover:bg-[#f6f7fb] cursor-pointer"
                >
                  <span>{newsExpanded ? 'ย่อส่วนนี้' : 'ขยายส่วนนี้'}</span>
                  <img
                    src="/assets/admin/icon-chevron-up.svg"
                    alt=""
                    width={16}
                    height={16}
                    className={`h-[16px] w-[16px] transition-transform ${
                      newsExpanded ? '' : 'rotate-180'
                    }`}
                  />
                </button>
              </div>

              {newsExpanded && (
                <div className="mt-5 grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_390px] gap-6 items-start">
                  {/* Left Column: Primary News + Secondary News Slots */}
                  <div className="flex flex-col gap-5">
                    {/* Primary Featured News */}
                    <div className="rounded-[14px] border border-[#e2e4ec] bg-white p-6">
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h3 className="font-bold text-[18px] text-[#1f2022]">ข่าวเด่น</h3>
                          <p className="text-[14px] font-light text-[#616161]">
                            แสดงเป็นข่าวใหญ่ด้านบนสุดของส่วน “ข่าวสาร” บนหน้าแรก เลือกได้ 1 ข่าว
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-2 rounded-[10px] border border-[#c9ccd8] bg-white px-4 py-2 text-[15px] font-bold text-[#2c3882]">
                          <img
                            src="/assets/admin/icon-swap.svg"
                            alt=""
                            width={18}
                            height={18}
                            className="h-[18px] w-[18px]"
                          />
                          <span>กดรูปดาว ★ ทางขวาเพื่อเปลี่ยน</span>
                        </span>
                      </div>

                      {primaryNews ? (
                        <div className="flex flex-col md:flex-row items-center gap-6 rounded-[12px] bg-[#faf9fd] p-4">
                          <div className="relative aspect-[420/250] w-full md:w-[340px] shrink-0 overflow-hidden rounded-[8px] bg-[#e5e7eb]">
                            <img
                              src={adminApi.resolveUrl(
                                primaryNews.coverImageUrl,
                                '/assets/featured-primary.png'
                              )}
                              alt={primaryNews.title}
                              className="h-full w-full object-cover"
                            />
                            <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#c24a70] px-3 py-1 text-[13px] font-bold text-white">
                              <img
                                src="/assets/admin/icon-star.svg"
                                alt=""
                                width={14}
                                height={14}
                                className="h-[14px] w-[14px]"
                              />
                              <span>ข่าวเด่น</span>
                            </span>
                            <button
                              type="button"
                              aria-label="ลบออกจากข่าวเด่น"
                              title="นำออกจากข่าวเด่น"
                              onClick={handleRemovePrimary}
                              className="absolute right-2.5 top-2.5 flex h-[24px] w-[24px] items-center justify-center rounded-full bg-white shadow hover:bg-[#fff3f6] cursor-pointer"
                            >
                              <img
                                src="/assets/admin/icon-x.svg"
                                alt=""
                                width={12}
                                height={12}
                                className="h-[12px] w-[12px]"
                              />
                            </button>
                          </div>

                          <div className="flex flex-1 flex-col gap-2.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-3">
                              <span
                                className="border-2 bg-white px-3 py-0.5 text-[14px] font-bold"
                                style={{
                                  borderColor: primaryNews.tagColor,
                                  color: primaryNews.tagColor,
                                }}
                              >
                                {primaryNews.tagName}
                              </span>
                              <span className="text-[15px] font-medium text-[#464646]">
                                {primaryNews.kind === 'POLL'
                                  ? `ปิดรับ ${formatThaiShortDate(primaryNews.dateIso)}`
                                  : formatThaiShortDate(primaryNews.dateIso)}
                              </span>
                            </div>
                            <h4 className="line-clamp-2 font-bold text-[20px] leading-snug text-[#1f2022]">
                              {primaryNews.title}
                            </h4>
                            <p className="line-clamp-2 text-[15px] font-light text-[#464646]">
                              {primaryNews.summary ?? 'ไม่มีข้อความสรุป'}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-4">
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e7f5ec] px-3 py-1 text-[13px] font-bold text-[#17693a]">
                                <span className="h-2 w-2 rounded-full bg-[#17693a]" />
                                {primaryNews.status === 'PUBLISHED'
                                  ? primaryNews.kind === 'POLL'
                                    ? 'เปิดรับโหวต'
                                    : 'เผยแพร่แล้ว'
                                  : primaryNews.status === 'SCHEDULED'
                                  ? 'ตั้งเวลาเผยแพร่'
                                  : primaryNews.status === 'CLOSED'
                                  ? 'ปิดรับโหวตแล้ว'
                                  : 'ฉบับร่าง'}
                              </span>
                              <Link
                                href={primaryNews.href}
                                className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[#2c3882] hover:text-[#e0678a]"
                              >
                                <span>
                                  {primaryNews.kind === 'POLL' ? 'ไปที่หน้าโหวต' : 'เปิดดูข่าวนี้'}
                                </span>
                                <img
                                  src="/assets/icon-ext.svg"
                                  alt=""
                                  width={14}
                                  height={14}
                                  className="h-[14px] w-[14px]"
                                />
                              </Link>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="rounded-[12px] border border-dashed border-[#c9ccd8] bg-[#faf9fd] py-10 text-center text-[15px] text-[#616161]">
                          ยังไม่ได้เลือกข่าวเด่น — กดปุ่มรูปดาว ★ ในรายการข่าวทางขวาเพื่อตั้งเป็นข่าวเด่น
                        </div>
                      )}
                    </div>

                    {/* Secondary Featured News Slots */}
                    <div className="rounded-[14px] border border-[#e2e4ec] bg-white p-6">
                      <div className="mb-4 flex items-center justify-between">
                        <h3 className="font-bold text-[18px] text-[#1f2022]">
                          ข่าวรอง (ลากเพื่อเรียงลำดับ)
                        </h3>
                        <span className="rounded-full bg-[#e7f5ec] px-3 py-1 text-[13px] font-bold text-[#17693a]">
                          เลือกแล้ว {secondaryNewsList.length} / {MAX_SECONDARY_NEWS}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                        {secondaryNewsList.map((item, idx) => (
                          <div
                            key={item.key}
                            draggable
                            onDragStart={() =>
                              setDragState({ group: 'secondary', fromIndex: idx })
                            }
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={() => handleDropReorder('secondary', idx)}
                            className="flex flex-col gap-1.5 cursor-grab active:cursor-grabbing"
                          >
                            <div className="relative aspect-[16/9] overflow-hidden rounded-[8px] border border-[#e2e4ec] bg-[#f3f4f6]">
                              <img
                                src={adminApi.resolveUrl(
                                  item.coverImageUrl,
                                  '/assets/featured-card.png'
                                )}
                                alt={item.title}
                                className="h-full w-full object-cover"
                              />
                              <span className="absolute left-1.5 top-1.5 flex h-[24px] w-[24px] items-center justify-center rounded-full bg-[#10213b] text-[12px] font-bold text-white">
                                {idx + 1}
                              </span>
                              <button
                                type="button"
                                aria-label="ลบออกจากข่าวรอง"
                                onClick={() => handleRemoveSecondary(item.key)}
                                className="absolute right-1.5 top-1.5 flex h-[24px] w-[24px] items-center justify-center rounded-full bg-white shadow hover:bg-[#fff3f6] cursor-pointer"
                              >
                                <img
                                  src="/assets/admin/icon-x.svg"
                                  alt=""
                                  width={12}
                                  height={12}
                                  className="h-[12px] w-[12px]"
                                />
                              </button>
                            </div>
                            <div className="flex items-center gap-1">
                              <img
                                src="/assets/admin/icon-grip.svg"
                                alt=""
                                width={14}
                                height={14}
                                className="h-[14px] w-[14px] shrink-0 opacity-60"
                              />
                              <p className="truncate text-[13px] font-medium text-[#1f2022]">
                                {item.title}
                              </p>
                            </div>
                            <p className="text-[12px] font-light text-[#616161]">
                              {item.tagName + ' · ' + formatThaiShortDate(item.dateIso)}
                            </p>
                          </div>
                        ))}

                        {secondaryNewsList.length < MAX_SECONDARY_NEWS && (
                          <div className="flex aspect-[16/9] flex-col items-center justify-center rounded-[8px] border border-dashed border-[#c9ccd8] bg-[#faf9fd] p-2 text-center text-[12px] text-[#616161]">
                            <span className="text-[18px] leading-none">+</span>
                            <span className="mt-1">เพิ่มข่าวรอง (กด + ทางขวา)</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right Column: News Picker */}
                  <div className="rounded-[14px] border border-[#e2e4ec] bg-white p-5">
                    <h3 className="font-bold text-[18px] text-[#1f2022]">เลือกข่าวที่จะแสดง</h3>
                    <p className="mt-0.5 mb-3 text-[13px] font-light text-[#616161]">
                      กด ★ เพื่อตั้งเป็นข่าวเด่น หรือ + ข่าวรอง เพื่อเพิ่มในรายการข่าวรอง
                    </p>

                    {/* Search Input */}
                    <div className="relative mb-3">
                      <img
                        src="/assets/admin/icon-search.svg"
                        alt=""
                        width={16}
                        height={16}
                        className="pointer-events-none absolute left-3.5 top-1/2 h-[16px] w-[16px] -translate-y-1/2 opacity-60"
                      />
                      <input
                        type="text"
                        value={newsSearch}
                        onChange={(e) => setNewsSearch(e.target.value)}
                        placeholder="ค้นหาชื่อข่าว..."
                        className="h-[42px] w-full rounded-[10px] border border-[#c9ccd8] bg-white pl-10 pr-3 text-[14px] text-[#1f2022] placeholder:text-[#616161] focus:border-[#2c3882] focus:outline-none"
                      />
                    </div>

                    {/* Tag Filter Pills */}
                    <div className="mb-3 flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedTagFilter('ALL')}
                        className={`rounded-full px-3 py-1 text-[13px] font-medium transition-colors cursor-pointer ${
                          selectedTagFilter === 'ALL'
                            ? 'bg-[#2c3882] text-white'
                            : 'border border-[#e2e4ec] bg-white text-[#464646] hover:border-[#e0678a] hover:text-[#e0678a]'
                        }`}
                      >
                        ทั้งหมด
                      </button>
                      {availableTagNames.map((tagName) => (
                        <button
                          key={tagName}
                          type="button"
                          onClick={() => setSelectedTagFilter(tagName)}
                          className={`rounded-full px-3 py-1 text-[13px] font-medium transition-colors cursor-pointer ${
                            selectedTagFilter === tagName
                              ? 'bg-[#2c3882] text-white'
                              : 'border border-[#e2e4ec] bg-white text-[#464646] hover:border-[#e0678a] hover:text-[#e0678a]'
                          }`}
                        >
                          {tagName}
                        </button>
                      ))}
                    </div>

                    {/* News & Poll Picker List */}
                    <div className="flex max-h-[520px] flex-col gap-2.5 overflow-y-auto pr-1">
                      {filteredNewsList.map((item) => {
                        const isPrimary = item.key === primaryKey;
                        const secondaryIdx = secondaryKeys.indexOf(item.key);
                        const isSecondary = secondaryIdx >= 0;

                        return (
                          <div
                            key={item.key}
                            className={`flex items-center gap-3 rounded-[10px] border p-2.5 transition-colors ${
                              isPrimary
                                ? 'border-[#f3c6d3] bg-[#fff5f8]'
                                : isSecondary
                                ? 'border-[#d8dff5] bg-[#f4f6fd]'
                                : 'border-[#e2e4ec] bg-white hover:border-[#c9ccd8]'
                            }`}
                          >
                            <img
                              src={adminApi.resolveUrl(
                                item.coverImageUrl,
                                '/assets/featured-card.png'
                              )}
                              alt={item.title}
                              className="h-[48px] w-[64px] shrink-0 rounded-[6px] object-cover bg-[#f3f4f6]"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[14px] font-bold text-[#1f2022]">
                                {item.title}
                              </p>
                              <p className="truncate text-[12px] font-light text-[#616161]">
                                {item.tagName + ' · ' + formatThaiShortDate(item.dateIso)}
                              </p>
                            </div>

                            {isPrimary ? (
                              <button
                                type="button"
                                title="คลิกเพื่อยกเลิกการเลือกข่าวเด่น"
                                onClick={handleRemovePrimary}
                                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#c24a70] px-2.5 py-1 text-[12px] font-bold text-white transition-colors hover:bg-[#e0678a] cursor-pointer"
                              >
                                <img
                                  src="/assets/admin/icon-star.svg"
                                  alt=""
                                  width={12}
                                  height={12}
                                  className="h-[12px] w-[12px]"
                                />
                                ข่าวเด่น
                              </button>
                            ) : isSecondary ? (
                              <button
                                type="button"
                                title="คลิกเพื่อยกเลิกการเลือกข่าวรอง"
                                onClick={() => handleRemoveSecondary(item.key)}
                                className="shrink-0 rounded-full bg-[#e6e9f5] px-2.5 py-1 text-[12px] font-bold text-[#2c3882] transition-colors hover:bg-[#d7ddf0] hover:text-[#e0678a] cursor-pointer"
                              >
                                ข่าวรอง #{secondaryIdx + 1}
                              </button>
                            ) : (
                              <div className="flex shrink-0 items-center gap-1.5">
                                <button
                                  type="button"
                                  title="ตั้งเป็นข่าวเด่น"
                                  onClick={() => handleSelectPrimary(item.key)}
                                  className="flex h-[32px] w-[32px] items-center justify-center rounded-[8px] border border-[#c9ccd8] bg-white hover:border-[#c24a70] hover:bg-[#fff5f8] cursor-pointer"
                                >
                                  <img
                                    src="/assets/admin/icon-star-outline.svg"
                                    alt="ตั้งเป็นข่าวเด่น"
                                    width={15}
                                    height={15}
                                    className="h-[15px] w-[15px]"
                                  />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleAddSecondary(item.key)}
                                  className="rounded-[8px] border border-[#2c3882] bg-white px-2.5 py-1.5 text-[12px] font-bold text-[#2c3882] transition-colors hover:border-[#e0678a] hover:text-[#e0678a] cursor-pointer"
                                >
                                  + ข่าวรอง
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}

                      {filteredNewsList.length === 0 && (
                        <p className="py-8 text-center text-[13px] text-[#616161]">
                          ไม่พบข่าวในระบบ
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </section>
          </main>
        )}
      </div>
    </div>
  );
}
