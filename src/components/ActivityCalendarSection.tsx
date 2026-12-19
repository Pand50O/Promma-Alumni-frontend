'use client';

import Link from 'next/link';
import { useState } from 'react';

interface CalendarEvent {
  id: string;
  title: string;
  dateLabel: string;
  time: string;
  location: string;
  bgColor: string;
  textColor: string;
  dayStart: number;
  dayEnd: number;
}

interface UpcomingActivity {
  id: string;
  day: string;
  month: string;
  time: string;
  title: string;
  location: string;
}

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

const WEEKDAYS = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];

// Sample events matching the Figma December 2569 (2026) calendar design
const DECEMBER_2569_EVENTS: CalendarEvent[] = [
  {
    id: 'ev-24',
    title: 'เปิดหอเกียรติยศและชมภาพเก่าโรงเรียน',
    dateLabel: '24 ธ.ค. 2569',
    time: '09:00 - 16:00',
    location: 'หอเกียรติยศ โรงเรียนพรหมานุสรณ์จังหวัดเพชรบุรี',
    bgColor: '#fce0ec',
    textColor: '#7c3658',
    dayStart: 24,
    dayEnd: 24,
  },
  {
    id: 'ev-25-1',
    title: 'ประชุมใหญ่สามัญประจำปี',
    dateLabel: '25 ธ.ค. 2569',
    time: '09:30 - 12:00',
    location: 'อาคารหอประชุมโรงเรียนพรหมานุสรณ์',
    bgColor: '#d9eafe',
    textColor: '#244878',
    dayStart: 25,
    dayEnd: 25,
  },
  {
    id: 'ev-25-2',
    title: 'ส่งต่อหนังสือให้ห้องสมุดโรงเรียน',
    dateLabel: '25 ธ.ค. 2569',
    time: '13:30 - 15:30',
    location: 'ห้องสมุดโรงเรียนพรหมานุสรณ์',
    bgColor: '#d9f4e5',
    textColor: '#255c42',
    dayStart: 25,
    dayEnd: 25,
  },
  {
    id: 'ev-26',
    title: 'รุ่นพี่แนะแนว ชวนรุ่นน้องลงมือทำ',
    dateLabel: '26 ธ.ค. 2569',
    time: '08:30 - 15:00',
    location: 'ห้องประชุมใหญ่ โรงเรียนพรหมานุสรณ์',
    bgColor: '#ebdfff',
    textColor: '#573975',
    dayStart: 26,
    dayEnd: 26,
  },
  {
    id: 'ev-27',
    title: 'พบปะผู้ประสานงานศิษย์เก่าแต่ละรุ่น',
    dateLabel: '27 ธ.ค. 2569',
    time: '10:00 - 13:00',
    location: 'ห้องสมาคมศิษย์เก่าพรหมานุสรณ์',
    bgColor: '#d9eafe',
    textColor: '#244878',
    dayStart: 27,
    dayEnd: 27,
  },
  {
    id: 'ev-28-29',
    title: 'นิทรรศการทุนการศึกษาและผลงานนักเรียน · 28–29 ธ.ค.',
    dateLabel: '28–29 ธ.ค. 2569',
    time: '09:00 - 16:30',
    location: 'ลานอเนกประสงค์ โรงเรียนพรหมานุสรณ์',
    bgColor: '#ebdfff',
    textColor: '#573975',
    dayStart: 28,
    dayEnd: 29,
  },
  {
    id: 'ev-30',
    title: 'พบปะศิษย์เก่าและบันทึกเรื่องเล่าจากรุ่นพี่',
    dateLabel: '30 ธ.ค. 2569',
    time: '13:00 - 16:00',
    location: 'ห้องประชุมสมาคมศิษย์เก่า',
    bgColor: '#fce0ec',
    textColor: '#7c3658',
    dayStart: 30,
    dayEnd: 30,
  },
];

const UPCOMING_ACTIVITIES: UpcomingActivity[] = [
  {
    id: 'up-1',
    day: '14',
    month: 'ก.พ.',
    time: '07:30',
    title: 'พิธีมอบทุนการศึกษาแก่ศิษย์เก่าและนักเรียน',
    location: 'โรงเรียนพรหมานุสรณ์จังหวัดเพชรบุรี',
  },
  {
    id: 'up-2',
    day: '18',
    month: 'ก.พ.',
    time: '07:00',
    title: 'กอล์ฟการกุศลและพบปะศิษย์เก่าต่างรุ่น',
    location: 'สนามกอล์ฟจังหวัดเพชรบุรี',
  },
  {
    id: 'up-3',
    day: '22',
    month: 'ก.พ.',
    time: '09:00',
    title: 'รดน้ำขอพรครูอาวุโสและสืบสานประเพณีสงกรานต์',
    location: 'อาคารหอประชุมโรงเรียนพรหมานุสรณ์',
  },
];

interface CalendarCell {
  day: number;
  inCurrentMonth: boolean;
}

function buildCalendarWeeks(year: number, monthIndex: number): CalendarCell[][] {
  // Match Figma's December 2569 (2026) exact 6-row grid (starts at 27, 28, 29, 30, 31 then 1..31, 1..6)
  if (year === 2026 && monthIndex === 11) {
    const flat: CalendarCell[] = [
      ...[27, 28, 29, 30, 31].map((d) => ({ day: d, inCurrentMonth: false })),
      ...Array.from({ length: 31 }, (_, i) => ({ day: i + 1, inCurrentMonth: true })),
      ...[1, 2, 3, 4, 5, 6].map((d) => ({ day: d, inCurrentMonth: false })),
    ];
    return Array.from({ length: 6 }, (_, w) => flat.slice(w * 7, w * 7 + 7));
  }

  const firstDayOfWeek = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, monthIndex, 0).getDate();

  const flat: CalendarCell[] = [];
  for (let i = firstDayOfWeek - 1; i >= 0; i--) {
    flat.push({ day: daysInPrevMonth - i, inCurrentMonth: false });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    flat.push({ day: d, inCurrentMonth: true });
  }
  let nextDay = 1;
  while (flat.length < 42) {
    flat.push({ day: nextDay++, inCurrentMonth: false });
  }

  return Array.from({ length: 6 }, (_, w) => flat.slice(w * 7, w * 7 + 7));
}

export function ActivityCalendarSection() {
  const [year, setYear] = useState(2026);
  const [monthIndex, setMonthIndex] = useState(11); // ธันวาคม 2569
  const [monthDropdownOpen, setMonthDropdownOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);

  const isFeaturedDecember = year === 2026 && monthIndex === 11;
  const weeks = buildCalendarWeeks(year, monthIndex);
  const buddhistYear = year + 543;

  const goPrevMonth = () => {
    if (monthIndex === 0) {
      setMonthIndex(11);
      setYear((y) => y - 1);
    } else {
      setMonthIndex((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (monthIndex === 11) {
      setMonthIndex(0);
      setYear((y) => y + 1);
    } else {
      setMonthIndex((m) => m + 1);
    }
  };

  const goToday = () => {
    setYear(2026);
    setMonthIndex(11);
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
          <div className="w-full overflow-x-auto rounded-[16px] border border-[#e4e7ee] bg-white">
            <div className="min-w-[680px]">
              {/* Month Toolbar */}
              <div className="flex h-[76px] items-center justify-between border-b border-[#e4e7ee] px-[24px]">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setMonthDropdownOpen((o) => !o)}
                    className="inline-flex items-center gap-[6px] rounded-[10px] border border-[#e4e7ee] px-[16px] py-[6px] font-bold text-[20px] leading-[1.6] tracking-[0.1px] text-[#1f2022] hover:bg-[#f6f7fb] cursor-pointer"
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
                            setMonthIndex(idx);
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
                    className="flex h-[38px] items-center justify-center rounded-[10px] border border-[#e4e7ee] bg-white px-[16px] font-bold text-[20px] leading-[1.6] tracking-[0.1px] text-[#1f2022] hover:bg-[#f6f7fb] cursor-pointer"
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

              {/* Weekday Headers */}
              <div className="grid grid-cols-7 bg-[#f6f7fb] h-[41px]">
                {WEEKDAYS.map((dayName, idx) => (
                  <div
                    key={dayName}
                    className={`flex items-center justify-center border-b border-[#e4e7ee] font-bold text-[18px] leading-[1.6] ${
                      idx > 0 ? 'border-l' : ''
                    } ${idx === 0 ? 'text-[#1f2022]' : 'text-[#464646]'}`}
                  >
                    {dayName}
                  </div>
                ))}
              </div>

              {/* 6 Calendar Weeks */}
              {weeks.map((week, wIdx) => {
                const multiDayEvent =
                  isFeaturedDecember && wIdx === 4
                    ? DECEMBER_2569_EVENTS.find((ev) => ev.dayStart === 28 && ev.dayEnd === 29)
                    : null;

                return (
                  <div key={wIdx} className="relative grid grid-cols-7 h-[118px]">
                    {week.map((cell, cIdx) => {
                      const isTodayHighlight =
                        isFeaturedDecember && cell.inCurrentMonth && cell.day === 25;
                      const singleDayEvents =
                        isFeaturedDecember && cell.inCurrentMonth
                          ? DECEMBER_2569_EVENTS.filter(
                              (ev) => ev.dayStart === cell.day && ev.dayEnd === cell.day
                            )
                          : [];

                      return (
                        <div
                          key={`${wIdx}-${cIdx}`}
                          className={`flex flex-col gap-[6px] overflow-hidden p-[8px] border-[#e4e7ee] ${
                            wIdx > 0 ? 'border-t' : ''
                          } ${cIdx > 0 ? 'border-l' : ''} ${
                            !cell.inCurrentMonth
                              ? 'bg-[#fafbfc]'
                              : isTodayHighlight
                              ? 'bg-[#fff3f8]'
                              : 'bg-white'
                          }`}
                        >
                          <div
                            className={`flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-full text-[16px] font-bold ${
                              isTodayHighlight
                                ? 'bg-[#e0678a] text-white'
                                : cell.inCurrentMonth
                                ? 'text-[#1f2022]'
                                : 'text-[#a0a6b1] font-normal text-[14px]'
                            }`}
                          >
                            {cell.day}
                          </div>

                          {singleDayEvents.map((ev) => (
                            <button
                              key={ev.id}
                              type="button"
                              onClick={() => setSelectedEvent(ev)}
                              className="w-full truncate rounded-[6px] px-[6px] py-[3px] text-left font-medium text-[12px] leading-[18px] transition-opacity hover:opacity-85 cursor-pointer"
                              style={{ backgroundColor: ev.bgColor, color: ev.textColor }}
                            >
                              {ev.title}
                            </button>
                          ))}
                        </div>
                      );
                    })}

                    {/* Multi-day Spanning Event Bar (28–29 ธ.ค.) */}
                    {multiDayEvent && (
                      <button
                        type="button"
                        onClick={() => setSelectedEvent(multiDayEvent)}
                        className="absolute top-[43px] left-[calc(4/7*100%+8px)] w-[calc(2/7*100%-16px)] truncate rounded-[6px] px-[6px] py-[3px] text-left font-medium text-[12px] leading-[18px] transition-opacity hover:opacity-85 cursor-pointer"
                        style={{
                          backgroundColor: multiDayEvent.bgColor,
                          color: multiDayEvent.textColor,
                        }}
                      >
                        {multiDayEvent.title}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Upcoming Activities Card */}
          <div className="w-full rounded-[22px] border border-[#dfdfe2] bg-white px-[24px] sm:px-[36px] py-[30px]">
            <h3 className="mb-[12px] font-bold text-[26px] lg:text-[32px] leading-[1.6] tracking-[0.48px] text-[#1f2022]">
              กิจกรรมที่กำลังจะเกิดขึ้น
            </h3>

            <div className="flex flex-col">
              {UPCOMING_ACTIVITIES.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() =>
                    setSelectedEvent({
                      id: act.id,
                      title: act.title,
                      dateLabel: `${act.day} ${act.month} 2570`,
                      time: act.time,
                      location: act.location,
                      bgColor: '#fce0ec',
                      textColor: '#7c3658',
                      dayStart: Number(act.day),
                      dayEnd: Number(act.day),
                    })
                  }
                  className="group flex w-full flex-col sm:flex-row sm:items-center gap-[12px] sm:gap-[28px] border-t border-[#dfdfe2] py-[24px] text-left transition-colors hover:bg-[#faf9fd] -mx-3 px-3 rounded-lg cursor-pointer"
                >
                  <div className="flex sm:flex-col items-baseline sm:items-start gap-3 sm:gap-0 sm:w-[100px] shrink-0 leading-[1.6]">
                    <div className="flex items-baseline gap-[8px] font-bold text-[#1f2022]">
                      <span className="text-[28px] lg:text-[32px] tracking-[0.48px]">
                        {act.day}
                      </span>
                      <span className="text-[20px] lg:text-[24px] tracking-[0.24px]">
                        {act.month}
                      </span>
                    </div>
                    <p className="font-medium text-[18px] lg:text-[20px] text-[#464646]">
                      {act.time}
                    </p>
                  </div>

                  <div className="flex flex-col gap-[4px] flex-1">
                    <p className="font-bold text-[20px] lg:text-[24px] leading-[1.6] tracking-[0.24px] text-[#1f2022] transition-colors group-hover:text-[#e0678a]">
                      {act.title}
                    </p>
                    <p className="font-medium text-[16px] lg:text-[18px] leading-[1.6] text-[#535456]">
                      {act.location}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Event Detail Popup Modal */}
      {selectedEvent && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-4"
          onClick={() => setSelectedEvent(null)}
        >
          <div
            className="w-full max-w-[480px] rounded-[18px] bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-start justify-between gap-4">
              <span
                className="inline-block rounded-[6px] px-3 py-1 text-[13px] font-bold"
                style={{
                  backgroundColor: selectedEvent.bgColor,
                  color: selectedEvent.textColor,
                }}
              >
                {selectedEvent.dateLabel}
              </span>
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                aria-label="ปิดหน้าต่าง"
                className="rounded-lg px-2 py-1 text-[18px] text-[#464646] hover:bg-[#f6f7fb] cursor-pointer"
              >
                ✕
              </button>
            </div>
            <h4 className="mb-2 font-bold text-[22px] leading-[1.5] text-[#1f2022]">
              {selectedEvent.title}
            </h4>
            <p className="text-[16px] text-[#464646]">เวลา: {selectedEvent.time} น.</p>
            <p className="mt-1 text-[16px] text-[#464646]">สถานที่: {selectedEvent.location}</p>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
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
