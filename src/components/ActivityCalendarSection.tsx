'use client';

import '@fullcalendar/react/skeleton.css';
import '@fullcalendar/react/themes/classic/theme.css';
import '@fullcalendar/react/themes/classic/palette.css';
import FullCalendar, {
  type CalendarRef,
  type DatesSetInfo,
  type EventClickInfo,
} from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/react/daygrid';
import interactionPlugin from '@fullcalendar/react/interaction';
import classicTheme from '@fullcalendar/react/themes/classic';
import Link from 'next/link';
import { useMemo, useRef, useState } from 'react';
import { renderCalendarEvent } from '@/components/CalendarEventChip';
import {
  buildCalendarItems,
  formatDateRangeLabel,
  THAI_MONTHS,
  toFcEvent,
  toLocalDateKey,
  type CalendarItem,
} from '@/lib/calendarItems';
import type { PublicNewsItem } from '@/lib/newsApi';
import type { PublicPoll } from '@/lib/voteApi';

const WEEKDAYS = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];

interface ActivityCalendarSectionProps {
  news: PublicNewsItem[];
  polls: PublicPoll[];
}

export function ActivityCalendarSection({ news, polls }: ActivityCalendarSectionProps) {
  const calendarRef = useRef<CalendarRef | null>(null);
  const today = useMemo(() => new Date(), []);
  const [year, setYear] = useState(today.getFullYear());
  const [monthIndex, setMonthIndex] = useState(today.getMonth());
  const [monthDropdownOpen, setMonthDropdownOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<CalendarItem | null>(null);

  const buddhistYear = year + 543;

  const events = useMemo(
    () => buildCalendarItems(news, polls, year).map(toFcEvent),
    [news, polls, year]
  );

  const todayKey = toLocalDateKey(today);

  // Next 3 items that have not ended yet (independent of the month being viewed)
  const upcoming = useMemo(() => {
    return buildCalendarItems(news, polls, today.getFullYear())
      .filter((item) => item.endDate >= todayKey)
      .sort((a, b) => a.startDate.localeCompare(b.startDate))
      .slice(0, 3);
  }, [news, polls, today, todayKey]);

  const goPrevMonth = () => calendarRef.current?.getApi().prev();
  const goNextMonth = () => calendarRef.current?.getApi().next();
  const goToday = () => calendarRef.current?.getApi().today();

  const handleDatesSet = (arg: DatesSetInfo) => {
    setYear(arg.view.currentStart.getFullYear());
    setMonthIndex(arg.view.currentStart.getMonth());
  };

  const handleEventClick = (arg: EventClickInfo) => {
    const item = arg.event.extendedProps.calendarItem as CalendarItem | undefined;
    if (item) setSelectedItem(item);
  };

  return (
    <section aria-label="กิจกรรมและปฏิทิน" className="w-full">
      <div className="mx-auto max-w-[1590px] px-5 sm:px-8 lg:px-12 2xl:px-0">
        {/* Section Header */}
        <div className="mb-[32px] lg:mb-[44px] flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-bold text-[34px] lg:text-[48px] leading-[1.2] tracking-[0.96px] text-[#1f2022]">
            กิจกรรม
          </h2>
          <Link
            href="/calendar"
            className="inline-flex items-center gap-[4px] rounded-[4px] px-[16px] py-[4px] font-bold text-[18px] lg:text-[20px] leading-[1.6] text-[#2c3882] hover:bg-[#faf9fd] hover:text-[#e0678a] transition-colors"
          >
            <span>ดูปฏิทินกิจกรรม</span>
            <img
              src="/assets/icon-calendar-arrow.svg"
              alt=""
              width={22}
              height={22}
              className="h-[22px] w-[22px] shrink-0"
            />
          </Link>
        </div>

        {/* Calendar + Upcoming List */}
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,884fr)_minmax(0,662fr)] gap-[32px] xl:gap-[44px] items-start">
          {/* Left: Calendar */}
          <div className="w-full rounded-[16px] border border-[#e4e7ee] bg-white">
            {/* Month Toolbar */}
            <div className="flex min-h-[76px] flex-wrap items-center justify-between gap-3 border-b border-[#e4e7ee] px-4 sm:px-[24px] py-3">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMonthDropdownOpen((o) => !o)}
                  className="inline-flex items-center gap-[6px] whitespace-nowrap rounded-[10px] border border-[#e4e7ee] px-[16px] py-[6px] font-bold text-[20px] leading-[1.6] tracking-[0.1px] text-[#1f2022] hover:bg-[#f6f7fb] cursor-pointer"
                >
                  <span>
                    {THAI_MONTHS[monthIndex]} {buddhistYear}
                  </span>
                  <img
                    src="/assets/icon-arrow-down.svg"
                    alt=""
                    width={24}
                    height={24}
                    className="h-[24px] w-[24px] shrink-0"
                  />
                </button>

                {monthDropdownOpen && (
                  <div className="absolute left-0 top-[52px] z-20 grid w-[260px] grid-cols-3 gap-1 rounded-[12px] border border-[#e4e7ee] bg-white p-2 shadow-lg">
                    {THAI_MONTHS.map((mName, idx) => (
                      <button
                        key={mName}
                        type="button"
                        onClick={() => {
                          calendarRef.current?.getApi().gotoDate(new Date(year, idx, 1));
                          setMonthDropdownOpen(false);
                        }}
                        className={`rounded-lg px-2 py-1.5 text-[14px] font-medium cursor-pointer ${
                          idx === monthIndex
                            ? 'bg-[#2c3882] text-white'
                            : 'text-[#1f2022] hover:bg-[#f6f7fb]'
                        }`}
                      >
                        {mName}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-[8px]">
                <button
                  type="button"
                  onClick={goPrevMonth}
                  aria-label="เดือนก่อนหน้า"
                  className="flex h-[38px] w-[38px] items-center justify-center rounded-[10px] border border-[#e4e7ee] bg-white font-semibold text-[15px] text-[#1f2022] hover:bg-[#f6f7fb] cursor-pointer"
                >
                  ←
                </button>
                <button
                  type="button"
                  onClick={goToday}
                  className="flex h-[38px] items-center justify-center whitespace-nowrap rounded-[10px] border border-[#e4e7ee] bg-white px-[16px] font-bold text-[20px] leading-[1.6] tracking-[0.1px] text-[#1f2022] hover:bg-[#f6f7fb] cursor-pointer"
                >
                  วันนี้
                </button>
                <button
                  type="button"
                  onClick={goNextMonth}
                  aria-label="เดือนถัดไป"
                  className="flex h-[38px] w-[38px] items-center justify-center rounded-[10px] border border-[#e4e7ee] bg-white font-semibold text-[15px] text-[#1f2022] hover:bg-[#f6f7fb] cursor-pointer"
                >
                  →
                </button>
              </div>
            </div>

            {/* FullCalendar Grid */}
            <div className="promma-fc overflow-x-auto rounded-b-[16px]">
              <div className="min-w-[680px] overflow-x-clip">
                <FullCalendar
                  ref={calendarRef}
                  plugins={[classicTheme, dayGridPlugin, interactionPlugin]}
                  initialView="dayGridMonth"
                  headerToolbar={false}
                  fixedWeekCount
                  height="auto"
                  dayMaxEvents={2}
                  eventColor="transparent"
                  dayHeaderClass="bg-[#f6f7fb] py-[8px] text-[18px] font-bold"
                  events={events}
                  datesSet={handleDatesSet}
                  eventClick={handleEventClick}
                  eventContent={renderCalendarEvent}
                  dayHeaderContent={(arg) => WEEKDAYS[arg.date.getDay()]}
                  moreLinkContent={(arg) => `+${arg.num} เพิ่มเติม`}
                />
              </div>
            </div>
          </div>

          {/* Right: Upcoming Activities Card */}
          <div className="w-full rounded-[22px] border border-[#dfdfe2] bg-white px-[24px] sm:px-[36px] py-[30px]">
            <h3 className="mb-[12px] font-bold text-[26px] lg:text-[32px] leading-[1.6] tracking-[0.48px] text-[#1f2022]">
              กิจกรรมที่กำลังจะเกิดขึ้น
            </h3>

            <div className="flex flex-col">
              {upcoming.length === 0 && (
                <p className="border-t border-[#dfdfe2] py-[24px] text-[18px] text-[#535456]">
                  ยังไม่มีกิจกรรมที่กำลังจะเกิดขึ้น
                </p>
              )}
              {upcoming.map((item) => {
                // Something already running shows the day it ends, not the day it started
                const ongoing = item.startDate <= todayKey && item.endDate > todayKey;
                const [, month, day] = (ongoing ? item.endDate : item.startDate)
                  .split('-')
                  .map(Number);
                const monthShort = new Date(2000, month - 1, 1).toLocaleDateString('th-TH', {
                  month: 'short',
                });
                return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedItem(item)}
                  className="group flex w-full flex-col sm:flex-row sm:items-center gap-[12px] sm:gap-[28px] border-t border-[#dfdfe2] py-[24px] text-left transition-colors hover:bg-[#faf9fd] -mx-3 px-3 rounded-lg cursor-pointer"
                >
                  <div className="flex sm:flex-col items-baseline sm:items-start gap-3 sm:gap-0 sm:w-[100px] shrink-0 leading-[1.6]">
                    <div className="flex items-baseline gap-[8px] font-bold text-[#1f2022]">
                      {ongoing && <span className="text-[16px]">ถึง</span>}
                      <span className="text-[28px] lg:text-[32px] tracking-[0.48px]">
                        {day}
                      </span>
                      <span className="text-[20px] lg:text-[24px] tracking-[0.24px]">
                        {monthShort}
                      </span>
                    </div>
                    <span
                      className="inline-flex items-center gap-[6px] whitespace-nowrap rounded-[6px] px-[8px] py-[2px] text-[14px] font-bold"
                      style={{ backgroundColor: item.bgColor, color: item.textColor }}
                    >
                      <span
                        className="size-[6px] shrink-0 rounded-full"
                        style={{ backgroundColor: item.dotColor }}
                      />
                      {item.badgeLabel}
                    </span>
                  </div>

                  <div className="flex flex-col gap-[4px] flex-1">
                    <p className="font-bold text-[20px] lg:text-[24px] leading-[1.6] tracking-[0.24px] text-[#1f2022] transition-colors group-hover:text-[#e0678a]">
                      {item.title}
                    </p>
                    <p className="font-medium text-[16px] lg:text-[18px] leading-[1.6] text-[#535456]">
                      {item.location ?? item.description}
                    </p>
                  </div>
                </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Event Detail Popup Modal */}
      {selectedItem && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-4"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="w-full max-w-[480px] rounded-[18px] bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-start justify-between gap-4">
              <span
                className="inline-block rounded-[6px] px-3 py-1 text-[13px] font-bold"
                style={{
                  backgroundColor: selectedItem.bgColor,
                  color: selectedItem.textColor,
                }}
              >
                {formatDateRangeLabel(selectedItem.startDate, selectedItem.endDate)}
              </span>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="ปิดหน้าต่าง"
                className="rounded-lg px-2 py-1 text-[18px] text-[#464646] hover:bg-[#f6f7fb] cursor-pointer"
              >
                ✕
              </button>
            </div>
            <h4 className="mb-2 font-bold text-[22px] leading-[1.5] text-[#1f2022]">
              {selectedItem.title}
            </h4>
            <p className="text-[16px] text-[#464646]">ประเภท: {selectedItem.badgeLabel}</p>
            {selectedItem.time && (
              <p className="mt-1 text-[16px] text-[#464646]">สถานะ: {selectedItem.time}</p>
            )}
            {selectedItem.location && (
              <p className="mt-1 text-[16px] text-[#464646]">สถานที่: {selectedItem.location}</p>
            )}
            {selectedItem.description && (
              <p className="mt-3 text-[16px] leading-[1.7] text-[#464646]">
                {selectedItem.description}
              </p>
            )}
            <div className="mt-5 flex justify-end gap-3">
              {(selectedItem.news || selectedItem.poll) && (
                <Link
                  href={
                    selectedItem.news
                      ? `/news/${selectedItem.news.slug}`
                      : `/vote/${selectedItem.poll!.slug}`
                  }
                  className="rounded-[10px] bg-[#c24a70] px-5 py-2 font-bold text-[15px] text-white hover:opacity-90"
                >
                  {selectedItem.news ? 'อ่านข่าว' : 'ไปที่หน้าโหวต'}
                </Link>
              )}
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="rounded-[10px] bg-[#2c3882] px-5 py-2 font-bold text-[15px] text-white hover:opacity-90 cursor-pointer"
              >
                ปิด
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
