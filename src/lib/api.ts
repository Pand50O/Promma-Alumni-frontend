import { FALLBACK_ABOUT, toAboutPageData, type AboutPageData } from './aboutContent';
import { toContactData, type ContactData } from './contactContent';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export interface HomeBannerItem {
  id: number;
  title: string;
  subtitle?: string | null;
  imageUrl: string;
  linkUrl?: string | null;
}

export interface HomePopupItem {
  id: number;
  title: string;
  description?: string | null;
  imageUrl: string;
  linkUrl?: string | null;
  displayOrder: number;
}

export interface HomeNewsItem {
  id: number;
  title: string;
  slug: string;
  summary: string;
  coverImageUrl: string;
  categoryLabel: string;
  categoryColor: string;
  dateLabel: string;
}

const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

export function formatThaiShortDate(isoString?: string | null): string {
  if (!isoString) return '25 ธ.ค. 2569';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '25 ธ.ค. 2569';
  const day = d.getDate();
  const month = THAI_MONTHS_SHORT[d.getMonth()];
  const buddhistYear = d.getFullYear() + 543;
  return `${day} ${month} ${buddhistYear}`;
}

export function resolveMediaUrl(url?: string | null, fallback = '/assets/featured-card.png'): string {
  if (!url) return fallback;
  if (url.startsWith('/uploads/')) {
    return `${API_BASE_URL}${url}`;
  }
  return url;
}

export const FALLBACK_BANNERS: HomeBannerItem[] = [
  {
    id: 1,
    title: 'สมาคมศิษย์เก่าโรงเรียนพรหมานุสรณ์จังหวัดเพชรบุรี',
    imageUrl: '/assets/hero-banner.png',
  },
  {
    id: 2,
    title: 'งานคืนสู่เหย้าและพบปะศิษย์เก่าพรหมานุสรณ์',
    imageUrl: '/assets/featured-primary.png',
  },
  {
    id: 3,
    title: 'มอบทุนการศึกษาสานต่อโอกาสสู่อนาคต',
    imageUrl: '/assets/hero-banner.png',
  },
  {
    id: 4,
    title: 'กิจกรรมสานสัมพันธ์ศิษย์เก่าทุกรุ่น',
    imageUrl: '/assets/featured-primary.png',
  },
  {
    id: 5,
    title: 'ร่วมสืบสานประเพณีโรงเรียนพรหมานุสรณ์',
    imageUrl: '/assets/hero-banner.png',
  },
];

export const FALLBACK_PRIMARY_NEWS: HomeNewsItem = {
  id: 1,
  title: 'จากรุ่นพี่สู่รุ่นน้อง สมาคมศิษย์เก่าพรหมานุสรณ์ มอบทุนการศึกษา สานต่อโอกาสสู่อนาคต',
  slug: 'scholarship-alumni-2569',
  summary:
    'สมาคมศิษย์เก่าโรงเรียนพรหมานุสรณ์จังหวัดเพชรบุรี ร่วมส่งเสริมโอกาสทางการศึกษา ผ่านการมอบทุนแก่นักเรียน  เพื่อเป็นกำลังใจในการเรียนและสนับสนุนการพัฒนาศักยภาพ...',
  coverImageUrl: '/assets/featured-primary.png',
  categoryLabel: 'ทุนการศึกษา',
  categoryColor: '#60a5fa',
  dateLabel: '25 ธ.ค. 2569',
};

export const FALLBACK_SECONDARY_NEWS: HomeNewsItem[] = [
  {
    id: 2,
    title: 'จากรุ่นพี่สู่รุ่นน้อง สมาคมศิษย์เก่าพรหมานุสรณ์ มอบทุนการศึกษาประจำปี 2569',
    slug: 'scholarship-round-1',
    summary:
      'สมาคมศิษย์เก่าโรงเรียนพรหมานุสรณ์จังหวัดเพชรบุรี เพื่อเป็นกำลังใจในการเรียนและสนับสนุนการพัฒนาศักยภาพ..',
    coverImageUrl: '/assets/featured-card.png',
    categoryLabel: 'ทุนการศึกษา',
    categoryColor: '#60a5fa',
    dateLabel: '18 ธ.ค. 2569',
  },
  {
    id: 3,
    title: 'จากรุ่นพี่สู่รุ่นน้อง โครงการสนับสนุนอุปกรณ์การเรียนและห้องสมุดโรงเรียน',
    slug: 'scholarship-round-2',
    summary:
      'สมาคมศิษย์เก่าโรงเรียนพรหมานุสรณ์จังหวัดเพชรบุรี เพื่อเป็นกำลังใจในการเรียนและสนับสนุนการพัฒนาศักยภาพ..',
    coverImageUrl: '/assets/featured-card.png',
    categoryLabel: 'ทุนการศึกษา',
    categoryColor: '#60a5fa',
    dateLabel: '11 ธ.ค. 2569',
  },
  {
    id: 4,
    title: 'จากรุ่นพี่สู่รุ่นน้อง กิจกรรมแนะแนวการศึกษาต่อและเส้นทางอาชีพสำหรับนักเรียน',
    slug: 'scholarship-round-3',
    summary:
      'สมาคมศิษย์เก่าโรงเรียนพรหมานุสรณ์จังหวัดเพชรบุรี เพื่อเป็นกำลังใจในการเรียนและสนับสนุนการพัฒนาศักยภาพ..',
    coverImageUrl: '/assets/featured-card.png',
    categoryLabel: 'ทุนการศึกษา',
    categoryColor: '#60a5fa',
    dateLabel: '5 ธ.ค. 2569',
  },
  {
    id: 5,
    title: 'เชิญร่วมงานคืนสู่เหย้าพรหมานุสรณ์ สานสัมพันธ์ศิษย์เก่าทุกรุ่น ประจำปี 2569',
    slug: 'homecoming-2569',
    summary:
      'ขอเชิญศิษย์เก่าโรงเรียนพรหมานุสรณ์จังหวัดเพชรบุรีทุกรุ่น ร่วมพบปะสังสรรค์และร่วมกิจกรรมรำลึกความหลัง..',
    coverImageUrl: '/assets/featured-primary.png',
    categoryLabel: 'กิจกรรม',
    categoryColor: '#e0678a',
    dateLabel: '1 ธ.ค. 2569',
  },
  {
    id: 6,
    title: 'สรุปผลการประชุมคณะกรรมการสมาคมศิษย์เก่าฯ และการวางแผนโครงการปี 2570',
    slug: 'board-meeting-summary-2569',
    summary:
      'รายงานความคืบหน้าโครงการสนับสนุนการศึกษาและกิจกรรมสาธารณประโยชน์ของสมาคมศิษย์เก่าฯ ประจำปี..',
    coverImageUrl: '/assets/featured-card.png',
    categoryLabel: 'ข่าวประชาสัมพันธ์',
    categoryColor: '#2c3882',
    dateLabel: '28 พ.ย. 2569',
  },
];

export const FALLBACK_POPUPS: HomePopupItem[] = [
  {
    id: 1,
    title: 'ขอเชิญศิษย์เก่าร่วมงาน\nประชุมใหญ่สามัญประจำปี',
    description:
      'สมาคมศิษย์เก่าโรงเรียนพรหมานุสรณ์จังหวัดเพชรบุรี\nดูรายละเอียดวัน เวลา และสถานที่ได้ที่ปฏิทินกิจกรรม',
    imageUrl: '/assets/popup-image.png',
    linkUrl: '/calendar',
    displayOrder: 1,
  },
  {
    id: 2,
    title: 'เปิดรับสมัครและสมทบทุน\nมอบทุนการศึกษาประจำปี 2569',
    description:
      'ร่วมเป็นส่วนหนึ่งในการสนับสนุนโอกาสทางการศึกษาให้แก่นักเรียนโรงเรียนพรหมานุสรณ์จังหวัดเพชรบุรี',
    imageUrl: '/assets/featured-primary.png',
    linkUrl: '/news',
    displayOrder: 2,
  },
  {
    id: 3,
    title: 'งานคืนสู่เหย้าพรหมานุสรณ์\nสานสัมพันธ์ศิษย์เก่าทุกรุ่น',
    description:
      'พบปะเพื่อนร่วมรุ่นและอาจารย์ พร้อมกิจกรรมมากมายตลอดงาน ติดตามกำหนดการได้ที่หน้าปฏิทินกิจกรรม',
    imageUrl: '/assets/hero-banner.png',
    linkUrl: '/calendar',
    displayOrder: 3,
  },
  {
    id: 4,
    title: 'ติดตามข่าวสารและกิจกรรม\nผ่านช่องทาง LINE และ Facebook',
    description:
      'ไม่พลาดทุกการอัปเดตจากสมาคมศิษย์เก่าโรงเรียนพรหมานุสรณ์จังหวัดเพชรบุรี',
    imageUrl: '/assets/popup-image.png',
    linkUrl: '/contacts',
    displayOrder: 4,
  },
];

export async function fetchHomePopups(): Promise<HomePopupItem[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/popups`, { cache: 'no-store' });
    if (!res.ok) return FALLBACK_POPUPS;
    const json = await res.json();
    if (!json?.success || !Array.isArray(json.data) || json.data.length === 0) {
      return FALLBACK_POPUPS;
    }
    return json.data.map((p: any) => ({
      id: p.id,
      title: p.title,
      description: p.description,
      imageUrl: resolveMediaUrl(p.media?.fileUrl, '/assets/popup-image.png'),
      linkUrl: p.linkUrl,
      displayOrder: p.displayOrder,
    }));
  } catch {
    return FALLBACK_POPUPS;
  }
}

export async function fetchHomeBanners(): Promise<HomeBannerItem[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/banners`, { cache: 'no-store' });
    if (!res.ok) return FALLBACK_BANNERS;
    const json = await res.json();
    if (!json?.success || !Array.isArray(json.data) || json.data.length === 0) {
      return FALLBACK_BANNERS;
    }
    return json.data.map((b: any) => ({
      id: b.id,
      title: b.title,
      subtitle: b.subtitle,
      imageUrl: resolveMediaUrl(b.media?.fileUrl, '/assets/hero-banner.png'),
      linkUrl: b.linkUrl ?? (b.news?.slug ? `/news/${b.news.slug}` : null),
    }));
  } catch {
    return FALLBACK_BANNERS;
  }
}

export async function fetchHomeFeaturedNews(): Promise<{
  primary: HomeNewsItem;
  secondary: HomeNewsItem[];
}> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/featured-news`, { cache: 'no-store' });
    if (!res.ok) {
      return { primary: FALLBACK_PRIMARY_NEWS, secondary: FALLBACK_SECONDARY_NEWS };
    }
    const json = await res.json();
    if (!json?.success || !Array.isArray(json.data) || json.data.length === 0) {
      return { primary: FALLBACK_PRIMARY_NEWS, secondary: FALLBACK_SECONDARY_NEWS };
    }

    const mapped: HomeNewsItem[] = json.data
      .filter((item: any) => item.news)
      .map((item: any, idx: number) => ({
        id: item.news.id,
        title: item.news.title,
        slug: item.news.slug,
        summary: item.news.summary ?? '',
        coverImageUrl: resolveMediaUrl(
          item.news.coverImageUrl,
          idx === 0 ? '/assets/featured-primary.png' : '/assets/featured-card.png'
        ),
        categoryLabel: item.news.tags?.[0]?.name ?? 'ข่าวประชาสัมพันธ์',
        categoryColor: item.news.tags?.[0]?.color ?? '#60a5fa',
        dateLabel: formatThaiShortDate(item.news.publishedAt ?? item.news.createdAt),
      }));

    if (mapped.length === 0) {
      return { primary: FALLBACK_PRIMARY_NEWS, secondary: FALLBACK_SECONDARY_NEWS };
    }

    return {
      primary: mapped[0],
      secondary: mapped.length > 1 ? mapped.slice(1) : FALLBACK_SECONDARY_NEWS,
    };
  } catch {
    return { primary: FALLBACK_PRIMARY_NEWS, secondary: FALLBACK_SECONDARY_NEWS };
  }
}

export interface CommitteeMember {
  id: number | string;
  name: string;
  position: string;
  generation?: string | null;
  imageUrl: string;
  displayOrder: number;
}

// ข้อมูลตามดีไซน์ Figma [F-08] ใช้เมื่อ API ใช้ไม่ได้หรือยังไม่มีข้อมูล
export const FALLBACK_COMMITTEE_MEMBERS: CommitteeMember[] = [
  { name: 'นายสมชาย วงศ์ประเสริฐ', position: 'ประธานสมาคม', generation: 'ศิษย์เก่ารุ่นที่ 18 (ปีการศึกษา 2526)', imageUrl: '/assets/members/president.webp' },
  { name: 'นางพรทิพย์ ศรีสุข', position: 'อุปนายกสมาคม', imageUrl: '/assets/members/member-1.webp' },
  { name: 'นายวีระพงษ์ แก้วมณี', position: 'เลขานุการ', imageUrl: '/assets/members/member-2.webp' },
  { name: 'นางสาวกนกวรรณ ทองดี', position: 'เหรัญญิก', imageUrl: '/assets/members/member-3.webp' },
  { name: 'นายธนากร ใจดี', position: 'กรรมการ', imageUrl: '/assets/members/member-4.webp' },
  { name: 'นางวิไลวรรณ สุขสันต์', position: 'กรรมการ', imageUrl: '/assets/members/member-5.webp' },
  { name: 'นายประเสริฐ บุญมา', position: 'กรรมการ', imageUrl: '/assets/members/member-6.webp' },
  { name: 'นางอรุณี พึ่งบุญ', position: 'กรรมการ', imageUrl: '/assets/members/member-7.webp' },
  { name: 'นายกิตติพัฒน์ มีสุข', position: 'กรรมการ', imageUrl: '/assets/members/member-9.webp' },
  { name: 'นายณัฐวุฒิ เพชรรัตน์', position: 'กรรมการ', imageUrl: '/assets/members/member-8.webp' },
].map((member, index) => ({ ...member, id: index + 1, displayOrder: index + 1 }));

export async function fetchCommitteeMembers(): Promise<CommitteeMember[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/committee-members`, { cache: 'no-store' });
    if (!res.ok) return FALLBACK_COMMITTEE_MEMBERS;
    const json = await res.json();
    if (!json?.success || !Array.isArray(json.data) || json.data.length === 0) {
      return FALLBACK_COMMITTEE_MEMBERS;
    }
    return json.data.map((m: any) => ({
      id: m.id,
      name: m.name,
      position: m.position,
      generation: m.generation,
      imageUrl: resolveMediaUrl(m.imageUrl, '/assets/logo.png'),
      displayOrder: m.displayOrder,
    }));
  } catch {
    return FALLBACK_COMMITTEE_MEMBERS;
  }
}

/** ภาพแบนเนอร์หน้าคณะกรรมการ คืน null เมื่อยังไม่เคยบันทึกหรือเรียก API ไม่ได้ */
export async function fetchMembersBanner(): Promise<string | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/pages/members`, { cache: 'no-store' });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data?.bannerImageUrl ?? null;
  } catch {
    return null;
  }
}

export async function fetchAboutPage(): Promise<AboutPageData> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/pages/about`, { cache: 'no-store' });
    if (!res.ok) return FALLBACK_ABOUT;
    const json = await res.json();
    return json?.success ? toAboutPageData(json.data) : FALLBACK_ABOUT;
  } catch {
    return FALLBACK_ABOUT;
  }
}

/** คืน null เมื่อยังไม่เคยบันทึกหรือเรียก API ไม่ได้ */
export async function fetchContactPage(): Promise<ContactData | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/pages/contacts`, { cache: 'no-store' });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.success ? toContactData(json.data) : null;
  } catch {
    return null;
  }
}
