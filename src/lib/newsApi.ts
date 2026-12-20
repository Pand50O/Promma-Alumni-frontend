import { formatThaiShortDate, resolveMediaUrl } from './api';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export interface PublicTag {
  id: number;
  name: string;
  slug: string;
  color: string;
}

export interface PublicNewsAttachment {
  id: number;
  fileType: 'IMAGE' | 'PDF';
  fileUrl: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  displayOrder: number;
}

export interface PublicNewsItem {
  id: number;
  title: string;
  slug: string;
  summary: string | null;
  body: string;
  coverImageUrl: string | null;
  status: string;
  publishedAt: string | null;
  createdAt: string;
  tags: PublicTag[];
  attachments: PublicNewsAttachment[];
  author?: { id: number; username: string; displayName: string | null };
}

export interface PaginatedPublicNews {
  items: PublicNewsItem[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export async function fetchPublicTags(): Promise<PublicTag[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/tags`, { cache: 'no-store' });
    if (!res.ok) return [];
    const json = await res.json();
    return json?.success && Array.isArray(json.data) ? json.data : [];
  } catch {
    return [];
  }
}

export async function fetchPublicNewsList(params: {
  q?: string;
  tag?: string;
  page?: number;
  limit?: number;
  order?: 'asc' | 'desc';
}): Promise<PaginatedPublicNews> {
  const sp = new URLSearchParams();
  if (params.q) sp.set('q', params.q);
  if (params.tag) sp.set('tags', params.tag);
  sp.set('page', String(params.page ?? 1));
  sp.set('limit', String(params.limit ?? 12));
  sp.set('order', params.order ?? 'desc');

  try {
    const res = await fetch(`${API_BASE_URL}/api/news?${sp.toString()}`, {
      cache: 'no-store',
    });
    if (!res.ok) {
      return { items: [], meta: { page: 1, limit: 12, total: 0, totalPages: 1 } };
    }
    const json = await res.json();
    if (!json?.success || !Array.isArray(json.data)) {
      return { items: [], meta: { page: 1, limit: 12, total: 0, totalPages: 1 } };
    }
    return {
      items: json.data,
      meta: json.meta ?? {
        page: params.page ?? 1,
        limit: params.limit ?? 12,
        total: json.data.length,
        totalPages: 1,
      },
    };
  } catch {
    return { items: [], meta: { page: 1, limit: 12, total: 0, totalPages: 1 } };
  }
}

export async function fetchPublicNewsDetail(slugOrId: string): Promise<PublicNewsItem | null> {
  let normalized = slugOrId;
  try {
    normalized = decodeURIComponent(slugOrId);
  } catch {
    // Keep original if malformed
  }

  try {
    const res = await fetch(`${API_BASE_URL}/api/news/${encodeURIComponent(normalized)}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.success && json.data ? (json.data as PublicNewsItem) : null;
  } catch {
    return null;
  }
}

export { formatThaiShortDate, resolveMediaUrl };
