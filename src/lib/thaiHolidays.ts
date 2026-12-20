export interface ThaiHolidayEvent {
  id: string;
  title: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  description: string;
  isPublicHoliday: boolean;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function fmtDate(year: number, month1To12: number, day: number): string {
  return `${year}-${pad2(month1To12)}-${pad2(day)}`;
}

/** Second Saturday of January = วันเด็กแห่งชาติ */
function getThaiChildrensDay(year: number): string {
  let satCount = 0;
  for (let d = 1; d <= 14; d++) {
    if (new Date(year, 0, d).getDay() === 6) {
      satCount++;
      if (satCount === 2) return fmtDate(year, 1, d);
    }
  }
  return fmtDate(year, 1, 10);
}

/** Lunar Buddhist & Thai cultural dates by Gregorian year */
const LUNAR_HOLIDAYS_BY_YEAR: Record<
  number,
  Array<{ title: string; date: string; description: string; isPublicHoliday: boolean }>
> = {
  2025: [
    { title: 'วันมาฆบูชา', date: '2025-02-12', description: 'วันสำคัญทางพระพุทธศาสนา ขึ้น 15 ค่ำ เดือน 3', isPublicHoliday: true },
    { title: 'วันพืชมงคล', date: '2025-05-09', description: 'วันพระราชพิธีพืชมงคลจรดพระนังคัลแรกนาขวัญ', isPublicHoliday: true },
    { title: 'วันวิสาขบูชา', date: '2025-05-11', description: 'วันประสูติ ตรัสรู้ และปรินิพพานของพระพุทธเจ้า', isPublicHoliday: true },
    { title: 'วันอาสาฬหบูชา', date: '2025-07-10', description: 'วันสำคัญทางพระพุทธศาสนา ขึ้น 15 ค่ำ เดือน 8', isPublicHoliday: true },
    { title: 'วันเข้าพรรษา', date: '2025-07-11', description: 'วันแรม 1 ค่ำ เดือน 8 เริ่มต้นเทศกาลเข้าพรรษา', isPublicHoliday: true },
    { title: 'วันออกพรรษา', date: '2025-10-07', description: 'วันขึ้น 15 ค่ำ เดือน 11 สิ้นสุดเทศกาลเข้าพรรษา', isPublicHoliday: false },
    { title: 'วันลอยกระทง', date: '2025-11-05', description: 'ประเพณีลอยกระทง วันเพ็ญเดือน 12', isPublicHoliday: false },
  ],
  2026: [
    { title: 'วันมาฆบูชา', date: '2026-03-03', description: 'วันสำคัญทางพระพุทธศาสนา ขึ้น 15 ค่ำ เดือน 3', isPublicHoliday: true },
    { title: 'วันพืชมงคล', date: '2026-05-13', description: 'วันพระราชพิธีพืชมงคลจรดพระนังคัลแรกนาขวัญ', isPublicHoliday: true },
    { title: 'วันวิสาขบูชา', date: '2026-05-31', description: 'วันประสูติ ตรัสรู้ และปรินิพพานของพระพุทธเจ้า', isPublicHoliday: true },
    { title: 'วันอาสาฬหบูชา', date: '2026-07-29', description: 'วันสำคัญทางพระพุทธศาสนา ขึ้น 15 ค่ำ เดือน 8', isPublicHoliday: true },
    { title: 'วันเข้าพรรษา', date: '2026-07-30', description: 'วันแรม 1 ค่ำ เดือน 8 เริ่มต้นเทศกาลเข้าพรรษา', isPublicHoliday: true },
    { title: 'วันออกพรรษา', date: '2026-10-26', description: 'วันขึ้น 15 ค่ำ เดือน 11 สิ้นสุดเทศกาลเข้าพรรษา', isPublicHoliday: false },
    { title: 'วันลอยกระทง', date: '2026-11-24', description: 'ประเพณีลอยกระทง วันเพ็ญเดือน 12', isPublicHoliday: false },
  ],
  2027: [
    { title: 'วันมาฆบูชา', date: '2027-02-21', description: 'วันสำคัญทางพระพุทธศาสนา ขึ้น 15 ค่ำ เดือน 3', isPublicHoliday: true },
    { title: 'วันวิสาขบูชา', date: '2027-05-20', description: 'วันประสูติ ตรัสรู้ และปรินิพพานของพระพุทธเจ้า', isPublicHoliday: true },
    { title: 'วันอาสาฬหบูชา', date: '2027-07-18', description: 'วันสำคัญทางพระพุทธศาสนา ขึ้น 15 ค่ำ เดือน 8', isPublicHoliday: true },
    { title: 'วันเข้าพรรษา', date: '2027-07-19', description: 'วันแรม 1 ค่ำ เดือน 8 เริ่มต้นเทศกาลเข้าพรรษา', isPublicHoliday: true },
    { title: 'วันออกพรรษา', date: '2027-10-15', description: 'วันขึ้น 15 ค่ำ เดือน 11 สิ้นสุดเทศกาลเข้าพรรษา', isPublicHoliday: false },
    { title: 'วันลอยกระทง', date: '2027-11-13', description: 'ประเพณีลอยกระทง วันเพ็ญเดือน 12', isPublicHoliday: false },
  ],
};

export function getThaiHolidaysForYear(year: number): ThaiHolidayEvent[] {
  const fixed: ThaiHolidayEvent[] = [
    {
      id: `th-${year}-newyear`,
      title: 'วันขึ้นปีใหม่',
      startDate: fmtDate(year, 1, 1),
      endDate: fmtDate(year, 1, 1),
      description: 'วันหยุดราชการ เนื่องในโอกาสวันขึ้นปีใหม่',
      isPublicHoliday: true,
    },
    {
      id: `th-${year}-childrens`,
      title: 'วันเด็กแห่งชาติ',
      startDate: getThaiChildrensDay(year),
      endDate: getThaiChildrensDay(year),
      description: 'วันเสาร์ที่สองของเดือนมกราคมของทุกปี',
      isPublicHoliday: false,
    },
    {
      id: `th-${year}-teachers`,
      title: 'วันครูแห่งชาติ',
      startDate: fmtDate(year, 1, 16),
      endDate: fmtDate(year, 1, 16),
      description: 'วันระลึกถึงพระคุณบูรพาจารย์',
      isPublicHoliday: false,
    },
    {
      id: `th-${year}-chakri`,
      title: 'วันจักรี',
      startDate: fmtDate(year, 4, 6),
      endDate: fmtDate(year, 4, 6),
      description: 'วันพระบาทสมเด็จพระพุทธยอดฟ้าจุฬาโลกมหาราช และวันที่ระลึกมหาจักรีบรมราชวงศ์',
      isPublicHoliday: true,
    },
    {
      id: `th-${year}-songkran`,
      title: 'วันสงกรานต์',
      startDate: fmtDate(year, 4, 13),
      endDate: fmtDate(year, 4, 15),
      description: 'เทศกาลวันสงกรานต์และวันปีใหม่ไทย (13–15 เมษายน)',
      isPublicHoliday: true,
    },
    {
      id: `th-${year}-labor`,
      title: 'วันแรงงานแห่งชาติ',
      startDate: fmtDate(year, 5, 1),
      endDate: fmtDate(year, 5, 1),
      description: 'วันแรงงานแห่งชาติ',
      isPublicHoliday: true,
    },
    {
      id: `th-${year}-coronation`,
      title: 'วันฉัตรมงคล',
      startDate: fmtDate(year, 5, 4),
      endDate: fmtDate(year, 5, 4),
      description: 'วันฉัตรมงคล วันหยุดราชการประจำปี',
      isPublicHoliday: true,
    },
    {
      id: `th-${year}-queen-bday`,
      title: 'วันเฉลิมพระชนมพรรษา สมเด็จพระนางเจ้าฯ พระบรมราชินี',
      startDate: fmtDate(year, 6, 3),
      endDate: fmtDate(year, 6, 3),
      description: 'วันเฉลิมพระชนมพรรษา สมเด็จพระนางเจ้าสุทิดา พัชรสุธาพิมลลักษณ พระบรมราชินี',
      isPublicHoliday: true,
    },
    {
      id: `th-${year}-king-bday`,
      title: 'วันเฉลิมพระชนมพรรษา พระบาทสมเด็จพระเจ้าอยู่หัว',
      startDate: fmtDate(year, 7, 28),
      endDate: fmtDate(year, 7, 28),
      description: 'วันเฉลิมพระชนมพรรษา พระบาทสมเด็จพระปรเมนทรรามาธิบดีศรีสินทรมหาวชิราลงกรณ พระวชิรเกล้าเจ้าอยู่หัว',
      isPublicHoliday: true,
    },
    {
      id: `th-${year}-mothers`,
      title: 'วันแม่แห่งชาติ',
      startDate: fmtDate(year, 8, 12),
      endDate: fmtDate(year, 8, 12),
      description: 'วันเฉลิมพระชนมพรรษา สมเด็จพระนางเจ้าสิริกิติ์ พระบรมราชินีนาถ พระบรมราชชนนีพันปีหลวง และวันแม่แห่งชาติ',
      isPublicHoliday: true,
    },
    {
      id: `th-${year}-nawamin`,
      title: 'วันนวมินทรมหาราช',
      startDate: fmtDate(year, 10, 13),
      endDate: fmtDate(year, 10, 13),
      description: 'วันคล้ายวันสวรรคต พระบาทสมเด็จพระบรมชนกาธิเบศร มหาภูมิพลอดุลยเดชมหาราช บรมนาถบพิตร',
      isPublicHoliday: true,
    },
    {
      id: `th-${year}-chulalongkorn`,
      title: 'วันปิยมหาราช',
      startDate: fmtDate(year, 10, 23),
      endDate: fmtDate(year, 10, 23),
      description: 'วันคล้ายวันสวรรคต พระบาทสมเด็จพระจุลจอมเกล้าเจ้าอยู่หัว',
      isPublicHoliday: true,
    },
    {
      id: `th-${year}-fathers`,
      title: 'วันพ่อแห่งชาติ / วันชาติ',
      startDate: fmtDate(year, 12, 5),
      endDate: fmtDate(year, 12, 5),
      description: 'วันคล้ายวันพระบรมราชสมภพ พระบาทสมเด็จพระบรมชนกาธิเบศร มหาภูมิพลอดุลยเดชมหาราช บรมนาถบพิตร วันชาติ และวันพ่อแห่งชาติ',
      isPublicHoliday: true,
    },
    {
      id: `th-${year}-constitution`,
      title: 'วันรัฐธรรมนูญ',
      startDate: fmtDate(year, 12, 10),
      endDate: fmtDate(year, 12, 10),
      description: 'วันรัฐธรรมนูญ วันหยุดราชการประจำปี',
      isPublicHoliday: true,
    },
    {
      id: `th-${year}-newyear-eve`,
      title: 'วันสิ้นปี',
      startDate: fmtDate(year, 12, 31),
      endDate: fmtDate(year, 12, 31),
      description: 'วันสิ้นปี วันหยุดราชการประจำปี',
      isPublicHoliday: true,
    },
  ];

  const lunar = (LUNAR_HOLIDAYS_BY_YEAR[year] ?? []).map((item, idx) => ({
    id: `th-${year}-lunar-${idx}`,
    title: item.title,
    startDate: item.date,
    endDate: item.date,
    description: item.description,
    isPublicHoliday: item.isPublicHoliday,
  }));

  return [...fixed, ...lunar];
}
