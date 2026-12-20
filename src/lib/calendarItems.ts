import type { EventInput } from '@fullcalendar/react';
import { formatThaiShortDate } from '@/lib/api';
import type { PublicNewsItem } from '@/lib/newsApi';
import { getThaiHolidaysForYear } from '@/lib/thaiHolidays';
import type { PublicPoll } from '@/lib/voteApi';

// Calendar data shared by the home page and /calendar

export const THAI_MONTHS = [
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

export function toLocalDateKey(date: Date): string {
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

export function formatDateRangeLabel(startKey: string, endKey: string): string {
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

/** News + polls + Thai holidays (holidays cover the year before and after `year`) */
export function buildCalendarItems(
  news: PublicNewsItem[],
  polls: PublicPoll[],
  year: number
): CalendarItem[] {
  const newsItems: CalendarItem[] = news.map((article) => {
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
      textColor: `color-mix(in srgb, ${dotColor} 75%, black)`,
      startDate: dateKey,
      endDate: dateKey,
      description: article.summary ?? undefined,
      news: article,
    };
  });

  const pollItems: CalendarItem[] = polls.map((poll) => ({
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

  const yearsToLoad = [year - 1, year, year + 1];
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
}

export function toFcEvent(item: CalendarItem): EventInput {
  return {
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
  };
}
