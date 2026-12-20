export interface ContactChannel {
  id: string;
  name: string;
  url: string;
  enabled: boolean;
}

export interface ContactData {
  bannerImageUrl: string;
  name: string;
  address: string;
  phone: string;
  email: string;
  hours: string;
  fax: string;
  channels: ContactChannel[];
  mapEmbedUrl: string;
}

export type ContactDetails = Omit<ContactData, 'bannerImageUrl'>;

export interface ContactPageRecord {
  bannerImageUrl: string | null;
  metadata: ContactDetails | null;
  updatedAt: string;
}

// ค่าตั้งต้นตามดีไซน์ Figma [Admin / Contact] ที่อยู่ โทรศัพท์ และอีเมลตรงกับ Footer
export const DEFAULT_CONTACT: ContactData = {
  bannerImageUrl: '/assets/about/hero.webp',
  name: 'สมาคมศิษย์เก่าโรงเรียนพรหมานุสรณ์จังหวัดเพชรบุรี',
  address: '278 ถนนบันไดอิฐ ตำบลคลองกระแชง อำเภอเมืองเพชรบุรี จังหวัดเพชรบุรี 76000',
  phone: '032-425-070',
  email: 'info@promma.ac.th',
  hours: 'จันทร์–ศุกร์ 08:30–16:30 น.',
  fax: '032-425-071',
  channels: [
    { id: 'facebook', name: 'Facebook', url: 'facebook.com/promma.alumni', enabled: true },
    { id: 'line', name: 'LINE Official Account', url: 'line.me/R/ti/p/@promma', enabled: true },
    { id: 'youtube', name: 'YouTube', url: 'youtube.com/@prommaalumni', enabled: false },
    { id: 'instagram', name: 'Instagram', url: '', enabled: false },
  ],
  mapEmbedUrl: '',
};

// ใช้บนเว็บสาธารณะจนกว่าแอดมินจะบันทึกหน้าติดต่อเรา ลิงก์ยังเป็นตัวยึดตำแหน่งเพราะยังไม่ยืนยันบัญชีจริง
export const PUBLIC_FALLBACK_CONTACT: ContactData = {
  ...DEFAULT_CONTACT,
  channels: [
    { id: 'line', name: 'LINE', url: '#line', enabled: true },
    { id: 'facebook', name: 'Facebook', url: '#facebook', enabled: true },
  ],
};

export function channelHref(url: string) {
  return /^(https?:\/\/|#)/i.test(url) ? url : `https://${url}`;
}

export function toContactData(record: ContactPageRecord | null): ContactData {
  return {
    ...DEFAULT_CONTACT,
    ...record?.metadata,
    bannerImageUrl: record?.bannerImageUrl ?? DEFAULT_CONTACT.bannerImageUrl,
  };
}
