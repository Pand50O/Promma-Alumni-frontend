'use client';

import '@fullcalendar/react/skeleton.css';
import '@fullcalendar/react/themes/classic/theme.css';
import '@fullcalendar/react/themes/classic/palette.css';
import FullCalendar, {
  type CalendarRef,
  type DatesSetInfo,
  type EventClickInfo,
  type EventDisplayInfo,
  type EventInput,
} from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/react/daygrid';
import interactionPlugin from '@fullcalendar/react/interaction';
import classicTheme from '@fullcalendar/react/themes/classic';
import Link from 'next/link';
import { useMemo, useRef, useState } from 'react';
import { formatThaiShortDate, resolveMediaUrl } from '@/lib/api';
import type { PublicNewsItem, PublicTag } from '@/lib/newsApi';
import { getThaiHolidaysForYear } from '@/lib/thaiHolidays';
import type { PublicPoll } from '@/lib/voteApi';

const THAI_MONTHS = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

const THAI_WEEKDAYS = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];

export interface CalendarItem {
  id: string;
  title: string;
  filterKey: string; // 'VOTE' | 'HOLIDAY' | `TAG:${id}` | 'NEWS_UNTAGGED'
  badgeLabel: string;
  dotColor: string;
  bgColor: string;
  textColor: string;
  startDate: string; // YYYY-MM-DD (inclusive)
  endDate: string; // YYYY-MM-DD (inclusive)
  time?: string;
  location?: string;
  description?: string;
  poll?: PublicPoll;
  news?: PublicNewsItem;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toLocalDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function isoToLocalDateKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return toLocalDateKey(new Date());
  return toLocalDateKey(d);
}

/** FullCalendar all-day `end` is exclusive, so add 1 day to inclusive YYYY-MM-DD */
function addOneDay(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const next = new Date(y, (m || 1) - 1, (d || 1) + 1);
  return toLocalDateKey(next);
}

function formatDateRangeLabel(startKey: string, endKey: string): string {
  const startIso = `${startKey}T00:00:00`;
  const endIso = `${endKey}T00:00:00`;
  if (startKey === endKey) {
    return formatThaiShortDate(startIso);
  }
  return `${formatThaiShortDate(startIso)} – ${formatThaiShortDate(endIso)}`;
}

/** Convert any #RRGGBB hex into a light, readable pastel background */
function hexToSoftBg(hex: string): string {
  const clean = hex.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(clean)) {
    return `${clean}26`;
  }
  return '#e6e9f5';
}

interface CalendarPageClientProps {
  initialPolls: PublicPoll[];
  initialTags: PublicTag[];
  initialNews: PublicNewsItem[];
}

export function CalendarPageClient({
  initialPolls,
  initialTags,
  initialNews,
}: CalendarPageClientProps) {
  const calendarRef = useRef<CalendarRef | null>(null);
  const today = useMemo(() => new Date(), []);

  const [viewYear, setViewYear] = useState<number>(today.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(today.getMonth());
  const [activeFilter, setActiveFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<CalendarItem | null>(null);

  // Only REAL database records (News + Polls) + Thai Calendar Holidays
  const allItems = useMemo<CalendarItem[]>(() => {
    const newsItems: CalendarItem[] = initialNews.map((article) => {
      const primaryTag = article.tags?.[0];
      const dotColor = primaryTag?.color ?? '#2c3882';
      const dateKey = isoToLocalDateKey(article.publishedAt ?? article.createdAt);
      return {
        id: `news-${article.id}`,
        title: article.title,
        filterKey: primaryTag ? `TAG:${primaryTag.id}` : 'NEWS_UNTAGGED',
        badgeLabel: primaryTag?.name ?? 'ข่าวสาร',
        dotColor,
        bgColor: hexToSoftBg(dotColor),
        textColor: '#1f2022',
        startDate: dateKey,
        endDate: dateKey,
        description: article.summary ?? undefined,
        news: article,
      };
    });

    const pollItems: CalendarItem[] = initialPolls.map((poll) => ({
      id: `poll-${poll.id}-${poll.slug}`,
      title: poll.title,
      filterKey: 'VOTE',
      badgeLabel: 'โหวต',
      dotColor: '#c24a70',
      bgColor: '#ffe4ec',
      textColor: '#9d274d',
      startDate: isoToLocalDateKey(poll.startsAt),
      endDate: isoToLocalDateKey(poll.endsAt),
      time: poll.isOpen ? 'กำลังเปิดรับการโหวต' : 'ปิดรับการโหวตแล้ว',
      location: 'ระบบโหวตออนไลน์ สมาคมศิษย์เก่าฯ',
      description: poll.description ?? undefined,
      poll,
    }));

    const yearsToLoad = [viewYear - 1, viewYear, viewYear + 1];
    const holidayItems: CalendarItem[] = yearsToLoad.flatMap((yr) =>
      getThaiHolidaysForYear(yr).map((h) => ({
        id: h.id,
        title: h.title,
        filterKey: 'HOLIDAY',
        badgeLabel: 'วันสำคัญไทย',
        dotColor: '#d97706',
        bgColor: '#fef3c7',
        textColor: '#92400e',
        startDate: h.startDate,
        endDate: h.endDate,
        time: h.isPublicHoliday ? 'วันหยุดราชการ / วันสำคัญไทย' : 'วันสำคัญตามปฏิทินไทย',
        location: 'ปฏิทินประเทศไทย',
        description: h.description,
      }))
    );

    return [...pollItems, ...newsItems, ...holidayItems];
  }, [initialNews, initialPolls, viewYear]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allItems.filter((item) => {
      if (activeFilter !== 'ALL') {
        if (activeFilter.startsWith('TAG:') && item.news) {
          const tagId = Number(activeFilter.slice(4));
          const hasTag = (item.news.tags ?? []).some((t) => t.id === tagId);
          if (!hasTag) return false;
        } else if (item.filterKey !== activeFilter) {
          return false;
        }
      }

      if (q) {
        return (
          item.title.toLowerCase().includes(q) ||
          (item.description ?? '').toLowerCase().includes(q) ||
          (item.location ?? '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allItems, activeFilter, searchQuery]);

  const fcEvents = useMemo<EventInput[]>(() => {
    return filteredItems.map((item) => ({
      id: item.id,
      title: item.title,
      start: item.startDate,
      end: addOneDay(item.endDate),
      allDay: true,
      extendedProps: {
        calendarItem: item,
        dotColor: item.dotColor,
        bgColor: item.bgColor,
        textColor: item.textColor,
      },
    }));
  }, [filteredItems]);

  function handleDatesSet(arg: DatesSetInfo) {
    const currentStart = arg.view.currentStart;
    setViewYear(currentStart.getFullYear());
    setViewMonth(currentStart.getMonth());
  }

  function handlePrevMonth() {
    calendarRef.current?.getApi().prev();
  }

  function handleNextMonth() {
    calendarRef.current?.getApi().next();
  }

  function handleToday() {
    calendarRef.current?.getApi().today();
  }

  function handleJumpToMonth(year: number, monthIndex: number) {
    calendarRef.current?.getApi().gotoDate(new Date(year, monthIndex, 1));
    setMonthPickerOpen(false);
  }

  function handleEventClick(arg: EventClickInfo) {
    const item = arg.event.extendedProps.calendarItem as CalendarItem | undefined;
    if (item) {
      setSelectedItem(item);
    }
  }

  function renderEventContent(arg: EventDisplayInfo) {
    const dotColor = (arg.event.extendedProps.dotColor as string | undefined) ?? '#e0678a';
    const bgColor = (arg.event.extendedProps.bgColor as string | undefined) ?? '#fce0ec';
    const textColor = (arg.event.extendedProps.textColor as string | undefined) ?? '#1f2022';
    return (
      <div
        style={{ backgroundColor: bgColor, color: textColor }}
        className="flex h-[25px] w-full items-center gap-[6px] overflow-hidden rounded-[6px] px-[8px] text-[13px] font-medium"
      >
        <span
          className="size-[6px] shrink-0 rounded-full"
          style={{ backgroundColor: dotColor }}
        />
        <span className="truncate">{arg.event.title}</span>
      </div>
    );
  }

  const buddhistYear = viewYear + 543;

  return (
    <main className="mx-auto flex w-full max-w-[1590px] flex-1 flex-col px-5 sm:px-8 lg:px-12 2xl:px-0 pt-[48px] pb-[88px]">
      {/* Page Title */}
      <h1 className="mb-7 font-bold text-[36px] lg:text-[48px] leading-[1.2] tracking-[0.96px] text-[#1f2022]">
        ปฏิทินกิจกรรม
      </h1>

      {/* Filter Pills (Real DB Tags + โหวต + วันสำคัญไทย) & Search Input */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-[10px]">
          <button
            type="button"
            onClick={() => setActiveFilter('ALL')}
            className={`h-[42px] rounded-[10px] px-[18px] text-[17px] transition-colors cursor-pointer ${
              activeFilter === 'ALL'
                ? 'bg-[#e0678a] font-bold text-white'
                : 'border border-[#e4e7ee] bg-white font-medium text-[#202126] hover:border-[#e0678a] hover:text-[#e0678a]'
            }`}
          >
            ทั้งหมด
          </button>

          {/* Real Tags from Database */}
          {initialTags.map((tag) => {
            const key = `TAG:${tag.id}`;
            const isSelected = activeFilter === key;
            return (
              <button
                key={tag.id}
                type="button"
                onClick={() => setActiveFilter(isSelected ? 'ALL' : key)}
                className={`inline-flex h-[42px] items-center gap-[8px] rounded-[10px] border px-[15px] text-[17px] font-medium transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[#e0678a] bg-[#fff4f8] font-bold text-[#c24a70]'
                    : 'border-[#e4e7ee] bg-white text-[#202126] hover:border-[#e0678a] hover:text-[#e0678a]'
                }`}
              >
                <span
                  className="size-[9px] shrink-0 rounded-full"
                  style={{ backgroundColor: tag.color }}
                />
                <span>{tag.name}</span>
              </button>
            );
          })}

          {/* Vote Filter */}
          <button
            type="button"
            onClick={() => setActiveFilter(activeFilter === 'VOTE' ? 'ALL' : 'VOTE')}
            className={`inline-flex h-[42px] items-center gap-[8px] rounded-[10px] border px-[15px] text-[17px] font-medium transition-colors cursor-pointer ${
              activeFilter === 'VOTE'
                ? 'border-[#e0678a] bg-[#fff4f8] font-bold text-[#c24a70]'
                : 'border-[#e4e7ee] bg-white text-[#202126] hover:border-[#e0678a] hover:text-[#e0678a]'
            }`}
          >
            <span className="size-[9px] shrink-0 rounded-full bg-[#c24a70]" />
            <span>โหวต</span>
          </button>

          {/* Thai Calendar Holidays Filter */}
          <button
            type="button"
            onClick={() => setActiveFilter(activeFilter === 'HOLIDAY' ? 'ALL' : 'HOLIDAY')}
            className={`inline-flex h-[42px] items-center gap-[8px] rounded-[10px] border px-[15px] text-[17px] font-medium transition-colors cursor-pointer ${
              activeFilter === 'HOLIDAY'
                ? 'border-[#e0678a] bg-[#fff4f8] font-bold text-[#c24a70]'
                : 'border-[#e4e7ee] bg-white text-[#202126] hover:border-[#e0678a] hover:text-[#e0678a]'
            }`}
          >
            <span className="size-[9px] shrink-0 rounded-full bg-[#d97706]" />
            <span>วันสำคัญไทย</span>
          </button>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-[340px] lg:w-[363px]">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ค้นหากิจกรรม"
            aria-label="ค้นหากิจกรรม"
            className="h-[48px] w-full rounded-[24px] border border-[#e4e7ee] bg-white px-[18px] text-[17px] font-light text-[#1f2022] placeholder:text-[#555b69] focus:border-[#e0678a] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="ล้างคำค้นหา"
              className="absolute right-4 top-1/2 -translate-y-1/2 text-[14px] text-[#616161] hover:text-[#e0678a] cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Main Calendar Container */}
      <section className="overflow-hidden rounded-[16px] border border-[#e4e7ee] bg-white">
        {/* Custom Month Navigation Bar (Buddhist Era) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e4e7ee] px-4 sm:px-[24px] py-4">
          <div className="relative">
            <button
              type="button"
              onClick={() => setMonthPickerOpen((prev) => !prev)}
              className="inline-flex h-[46px] items-center gap-[8px] rounded-[10px] border border-[#e4e7ee] bg-white px-[16px] font-bold text-[20px] text-[#1f2022] transition-colors hover:border-[#e0678a] hover:text-[#e0678a] cursor-pointer"
            >
              <span>
                {THAI_MONTHS[viewMonth]} {buddhistYear}
              </span>
              <span className="text-[13px] text-[#464646]">▾</span>
            </button>

            {monthPickerOpen && (
              <div className="absolute left-0 top-full z-30 mt-2 w-[300px] rounded-[14px] border border-[#e4e7ee] bg-white p-4 shadow-xl">
                <div className="mb-3 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => handleJumpToMonth(viewYear - 1, viewMonth)}
                    className="rounded-lg border border-[#e4e7ee] px-2.5 py-1 text-[14px] font-bold hover:border-[#e0678a] hover:text-[#e0678a] cursor-pointer"
                  >
                    ← {buddhistYear - 1}
                  </button>
                  <span className="font-bold text-[17px] text-[#1f2022]">พ.ศ. {buddhistYear}</span>
                  <button
                    type="button"
                    onClick={() => handleJumpToMonth(viewYear + 1, viewMonth)}
                    className="rounded-lg border border-[#e4e7ee] px-2.5 py-1 text-[14px] font-bold hover:border-[#e0678a] hover:text-[#e0678a] cursor-pointer"
                  >
                    {buddhistYear + 1} →
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {THAI_MONTHS.map((mName, idx) => (
                    <button
                      key={mName}
                      type="button"
                      onClick={() => handleJumpToMonth(viewYear, idx)}
                      className={`rounded-lg py-2 text-[14px] transition-colors cursor-pointer ${
                        idx === viewMonth
                          ? 'bg-[#e0678a] font-bold text-white'
                          : 'text-[#1f2022] hover:bg-[#fff4f8] hover:text-[#e0678a]'
                      }`}
                    >
                      {mName}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-[8px]">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="เดือนก่อนหน้า"
              className="flex h-[38px] w-[38px] items-center justify-center rounded-[10px] border border-[#e4e7ee] bg-white font-semibold text-[16px] text-[#1f2022] transition-colors hover:border-[#e0678a] hover:text-[#e0678a] cursor-pointer"
            >
              ←
            </button>
            <button
              type="button"
              onClick={handleToday}
              className="flex h-[38px] items-center justify-center rounded-[10px] border border-[#e4e7ee] bg-white px-[16px] font-bold text-[18px] text-[#1f2022] transition-colors hover:border-[#e0678a] hover:text-[#e0678a] cursor-pointer"
            >
              วันนี้
            </button>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="เดือนถัดไป"
              className="flex h-[38px] w-[38px] items-center justify-center rounded-[10px] border border-[#e4e7ee] bg-white font-semibold text-[16px] text-[#1f2022] transition-colors hover:border-[#e0678a] hover:text-[#e0678a] cursor-pointer"
            >
              →
            </button>
          </div>
        </div>

        {/* FullCalendar Grid */}
        <div className="promma-fc overflow-x-auto">
          <div className="min-w-[780px]">
            <FullCalendar
              ref={calendarRef}
              plugins={[classicTheme, dayGridPlugin, interactionPlugin]}
              initialView="dayGridMonth"
              headerToolbar={false}
              fixedWeekCount
              height="auto"
              dayMaxEvents={3}
              events={fcEvents}
              datesSet={handleDatesSet}
              eventClick={handleEventClick}
              eventContent={renderEventContent}
              dayHeaderContent={(arg) => THAI_WEEKDAYS[arg.date.getDay()]}
              moreLinkContent={(arg) => `+${arg.num} เพิ่มเติม`}
            />
          </div>
        </div>
      </section>

      {/* Event / News / Poll Detail Modal */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-[780px] overflow-y-auto rounded-[20px] bg-white p-6 sm:p-10 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedItem(null)}
              aria-label="ปิดหน้าต่าง"
              className="absolute right-4 top-4 flex size-[36px] items-center justify-center rounded-full bg-[#f5f6f9] text-[#464646] transition-colors hover:bg-[#fce7ef] hover:text-[#c24a70] cursor-pointer"
            >
              ✕
            </button>

            <h2 className="pr-10 font-bold text-[26px] sm:text-[32px] leading-[1.3] text-[#1f2022]">
              {selectedItem.title}
            </h2>

            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[15px] text-[#464646]">
              <span
                className="inline-flex items-center gap-1.5 rounded-[6px] px-3 py-0.5 text-[14px] font-bold"
                style={{
                  backgroundColor: selectedItem.bgColor,
                  color: selectedItem.textColor,
                }}
              >
                <span
                  className="size-2 rounded-full"
                  style={{ backgroundColor: selectedItem.dotColor }}
                />
                {selectedItem.badgeLabel}
              </span>

              <span className="font-medium text-[#1f2022]">
                📅 {formatDateRangeLabel(selectedItem.startDate, selectedItem.endDate)}
              </span>

              {selectedItem.time && <span>🕒 {selectedItem.time}</span>}
              {selectedItem.location && <span>📍 {selectedItem.location}</span>}
            </div>

            {selectedItem.description && (
              <p className="mt-5 text-[16px] leading-[1.75] text-[#464646]">
                {selectedItem.description}
              </p>
            )}

            {/* News CTA */}
            {selectedItem.news && (
              <div className="mt-6">
                <Link
                  href={`/news/${selectedItem.news.slug}`}
                  className="inline-flex h-[46px] items-center gap-2 rounded-[10px] bg-[#2c3882] px-6 font-bold text-[16px] text-white transition-colors hover:bg-[#e0678a]"
                >
                  <span>อ่านรายละเอียดข่าว</span>
                  <span>→</span>
                </Link>
              </div>
            )}

            {/* Poll Option Preview Cards + Vote CTA */}
            {selectedItem.poll && (
              <div className="mt-6 flex flex-col gap-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {selectedItem.poll.options.slice(0, 3).map((opt, idx) => (
                    <div
                      key={opt.id}
                      className="overflow-hidden rounded-[12px] border border-[#e2e4ec] bg-white"
                    >
                      <div className="relative aspect-[220/230] w-full bg-[#fcf3ea]">
                        {opt.imageUrl && (
                          <img
                            src={resolveMediaUrl(opt.imageUrl, '/assets/vote/shirt-1.png')}
                            alt={opt.label}
                            className="h-full w-full object-cover"
                          />
                        )}
                        <span className="absolute left-2.5 top-2.5 rounded-full bg-[#2c3882] px-2.5 py-0.5 text-[12px] font-bold text-white">
                          แบบที่ {idx + 1}
                        </span>
                      </div>
                      <div className="p-3">
                        <p className="truncate font-bold text-[15px] text-[#1f2022]">{opt.label}</p>
                        {opt.description && (
                          <p className="mt-0.5 line-clamp-2 text-[13px] font-light text-[#616161]">
                            {opt.description}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <Link
                    href={`/vote/${selectedItem.poll.slug}`}
                    className="inline-flex h-[46px] items-center gap-2 rounded-[10px] bg-[#c24a70] px-6 font-bold text-[16px] text-white transition-colors hover:bg-[#e0678a]"
                  >
                    <span>ไปที่หน้าโหวต</span>
                    <span>→</span>
                  </Link>
                  <span className="text-[13px] font-light text-[#616161]">
                    ยืนยันตัวตนก่อนโหวต · 1 คน ต่อ 1 เสียง
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
