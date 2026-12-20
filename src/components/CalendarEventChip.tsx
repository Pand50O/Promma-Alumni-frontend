import type { EventDisplayInfo } from '@fullcalendar/react';

export function renderCalendarEvent(arg: EventDisplayInfo) {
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
