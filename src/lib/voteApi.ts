import { formatThaiShortDate, resolveMediaUrl } from '@/lib/api';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export { formatThaiShortDate, resolveMediaUrl };

export type PollStatus = 'DRAFT' | 'PUBLISHED' | 'CLOSED';

export interface PublicPollOption {
  id: number;
  label: string;
  description: string | null;
  imageUrl: string | null;
  displayOrder: number;
  voteCount: number | null;
  percentage: number | null;
}

export interface PublicPoll {
  id: number;
  title: string;
  slug: string;
  description: string | null;
  startsAt: string;
  endsAt: string;
  status: PollStatus;
  showResultsPublic: boolean;
  newsId: number | null;
  isOpen: boolean;
  totalVotes: number | null;
  createdAt: string;
  updatedAt: string;
  options: PublicPollOption[];
  isFallback?: boolean;
}

export interface VoteSubmissionInput {
  optionId: number;
  firstName: string;
  lastName: string;
  generation: string;
  phone: string;
}

export interface VoteSubmissionResponse {
  ok: boolean;
  code?: string;
  message?: string;
  poll?: PublicPoll;
}

export const FALLBACK_POLL: PublicPoll = {
  id: 0,
  title: 'โหวตสีเสื้องานคืนสู่เหย้า',
  slug: 'homecoming-shirt-2569',
  description:
    'สมาคมศิษย์เก่าโรงเรียนพรหมานุสรณ์จังหวัดเพชรบุรี จัดกิจกรรมคืนสู่เหย้า จึงอยากทราบว่าแต่ละคนอยากได้เสื้อแบบไหน',
  startsAt: '2026-01-01T00:00:00.000Z',
  endsAt: '2026-12-31T16:59:59.000Z',
  status: 'PUBLISHED',
  showResultsPublic: true,
  newsId: null,
  isOpen: true,
  totalVotes: 0,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
  isFallback: true,
  options: [
    {
      id: 1,
      label: 'กรมท่า  ลายอาคารเรียน',
      description: 'เสื้อสีกรมท่า ลายเส้นอาคารเรียนสีชมพู',
      imageUrl: '/assets/vote/shirt-1.png',
      displayOrder: 1,
      voteCount: 0,
      percentage: 0,
    },
    {
      id: 2,
      label: 'ครีม  ลายริ้วพลิ้วไหว',
      description: 'เสื้อสีครีม ลายริ้วสีกรมท่า ชมพู และฟ้า',
      imageUrl: '/assets/vote/shirt-2.png',
      displayOrder: 2,
      voteCount: 0,
      percentage: 0,
    },
    {
      id: 3,
      label: 'ชมพู  ลายตะวันริมน้ำ',
      description: 'เสื้อสีชมพู ลายดวงอาทิตย์และสายน้ำ',
      imageUrl: '/assets/vote/shirt-3.png',
      displayOrder: 3,
      voteCount: 0,
      percentage: 0,
    },
  ],
};

export function formatRemainingTime(endsAtIso: string, isOpen: boolean): string {
  if (!isOpen) return 'ปิดรับแล้ว';
  const diffMs = new Date(endsAtIso).getTime() - Date.now();
  if (Number.isNaN(diffMs) || diffMs <= 0) return 'ปิดรับแล้ว';
  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (days >= 1) return `${days} วัน`;
  const hours = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60)));
  return `${hours} ชั่วโมง`;
}

export async function fetchPublicPolls(options?: {
  allowFallback?: boolean;
}): Promise<PublicPoll[]> {
  const allowFallback = options?.allowFallback ?? true;
  try {
    const res = await fetch(`${API_BASE_URL}/api/polls?limit=50`, { cache: 'no-store' });
    if (!res.ok) return allowFallback ? [FALLBACK_POLL] : [];
    const json = await res.json();
    if (!json?.success || !Array.isArray(json.data) || json.data.length === 0) {
      return allowFallback ? [FALLBACK_POLL] : [];
    }
    return json.data as PublicPoll[];
  } catch {
    return allowFallback ? [FALLBACK_POLL] : [];
  }
}

export async function fetchPublicPollDetail(idOrSlug: string): Promise<PublicPoll | null> {
  let normalized = idOrSlug;
  try {
    normalized = decodeURIComponent(idOrSlug);
  } catch {
    // Keep original if malformed
  }

  try {
    const res = await fetch(`${API_BASE_URL}/api/polls/${encodeURIComponent(normalized)}`, {
      cache: 'no-store',
    });
    if (res.ok) {
      const json = await res.json();
      if (json?.success && json.data) {
        return json.data as PublicPoll;
      }
    }
  } catch {
    // Fallback below if slug matches demo poll
  }

  if (normalized === FALLBACK_POLL.slug || normalized === 'demo' || normalized === '1') {
    return FALLBACK_POLL;
  }

  return null;
}

export async function submitPollVote(
  pollId: number,
  input: VoteSubmissionInput
): Promise<VoteSubmissionResponse> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/polls/${pollId}/vote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const json = await res.json().catch(() => null);

    if (!res.ok || !json?.success) {
      return {
        ok: false,
        code: json?.error?.code ?? 'VOTE_FAILED',
        message: json?.error?.message ?? 'ไม่สามารถส่งคำตอบได้ กรุณาลองใหม่อีกครั้ง',
      };
    }

    return {
      ok: true,
      poll: json.data as PublicPoll,
    };
  } catch {
    return {
      ok: false,
      code: 'NETWORK_ERROR',
      message: 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง',
    };
  }
}
