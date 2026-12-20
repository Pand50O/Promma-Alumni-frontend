/** ค่าที่หน้า /members และ /admin/committee ใช้ร่วมกัน */

// ยังไม่มี endpoint สำหรับวาระ จึงกำหนดไว้ที่นี่
export const COMMITTEE_TERM = '2567 – 2569';

export const PRESIDENT_POSITION = 'ประธานสมาคม';

export const POSITION_OPTIONS = [
  PRESIDENT_POSITION,
  'อุปนายกสมาคม',
  'เลขานุการ',
  'เหรัญญิก',
  'กรรมการ',
  'ที่ปรึกษาสมาคม',
];

/** ตำแหน่งเป็นตัวกำหนดว่ากรรมการแสดงอยู่กลุ่มไหน */
export function groupCommittee<T extends { position: string }>(members: T[]) {
  const president = members.find((m) => m.position.startsWith('ประธาน'));
  const rest = members.filter((m) => m !== president);
  const committee = rest.filter((m) => m.position === 'กรรมการ');
  const advisors = rest.filter((m) => m.position.startsWith('ที่ปรึกษา'));
  const executives = rest.filter((m) => !committee.includes(m) && !advisors.includes(m));
  return { president, executives, committee, advisors };
}
