import type { AboutPageData, AboutPageRecord } from './aboutContent';
import type { ContactData, ContactPageRecord } from './contactContent';
import { resolveMediaUrl } from './api';

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export interface AuthUser {
  id: number;
  username: string;
  displayName: string | null;
  role: 'USER' | 'ADMIN';
  isActive: boolean;
}

export interface MediaAssetItem {
  id: number;
  title: string;
  fileType: 'IMAGE' | 'PDF';
  fileUrl: string;
  originalFileName: string;
  mimeType: string;
  fileSize: number;
}

export interface AdminPopupRecord {
  id: number;
  title: string;
  description: string | null;
  mediaId: number;
  linkUrl: string | null;
  displayOrder: number;
  isActive: boolean;
  media: {
    id: number;
    title: string;
    fileUrl: string;
  };
}

export interface AdminBannerRecord {
  id: number;
  title: string;
  subtitle: string | null;
  mediaId: number;
  linkUrl: string | null;
  newsId: number | null;
  displayOrder: number;
  isActive: boolean;
  media: {
    id: number;
    title: string;
    fileUrl: string;
  };
}

export interface AdminTagRecord {
  id: number;
  name: string;
  slug: string;
  color: string;
  scope: 'NEWS' | 'ACTIVITY' | 'BOTH';
}

export interface AdminNewsAttachment {
  id?: number;
  fileType: 'IMAGE' | 'PDF';
  fileUrl: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  displayOrder: number;
}

export interface AdminNewsRecord {
  id: number;
  title: string;
  slug: string;
  summary: string | null;
  body?: string;
  coverImageUrl: string | null;
  status: 'DRAFT' | 'PUBLISHED' | 'SCHEDULED';
  publishedAt: string | null;
  createdAt: string;
  updatedAt?: string;
  tags?: Array<{ id: number; name: string; color: string }>;
  attachments?: AdminNewsAttachment[];
  featuredNews?: { id: number; displayOrder: number } | null;
}

export interface AdminFeaturedNewsRecord {
  id: number;
  newsId: number;
  displayOrder: number;
  slotType: 'PRIMARY' | 'SECONDARY';
  secondaryRank: number | null;
  news: AdminNewsRecord;
}

export interface AdminMemberRecord {
  id: number;
  name: string;
  position: string;
  imageUrl: string | null;
  bio: string | null;
  displayOrder: number;
}

export interface CommitteeMemberPayload {
  name: string;
  position: string;
  imageUrl: string;
  bio?: string | null;
  displayOrder?: number;
}

export interface AdminPollOptionInput {
  label: string;
  description?: string | null;
  imageUrl?: string | null;
  displayOrder?: number;
}

export interface AdminPollOptionRecord {
  id: number;
  label: string;
  description: string | null;
  imageUrl: string | null;
  displayOrder: number;
  voteCount: number | null;
  percentage: number | null;
}

export interface AdminPollRecord {
  id: number;
  title: string;
  slug: string;
  description: string | null;
  startsAt: string;
  endsAt: string;
  status: 'DRAFT' | 'PUBLISHED' | 'CLOSED';
  showResultsPublic: boolean;
  newsId: number | null;
  isOpen: boolean;
  totalVotes: number | null;
  createdAt: string;
  updatedAt: string;
  options: AdminPollOptionRecord[];
}

export interface AdminPollVoteRecord {
  id: number;
  pollId: number;
  optionId: number;
  firstName: string;
  lastName: string;
  generation: string;
  phone: string;
  createdAt: string;
  option: {
    id: number;
    label: string;
    displayOrder: number;
  };
}
async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      ...(init.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(init.headers ?? {}),
    },
  });

  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) {
    const message = json?.error?.message ?? `Request failed (${res.status})`;
    throw new Error(message);
  }
  return json.data as T;
}

/** หน้าเนื้อหา คืน null เมื่อยังไม่เคยบันทึก */
async function getPage<T>(slug: 'about' | 'contacts' | 'members'): Promise<T | null> {
  const res = await fetch(`${API_BASE_URL}/api/pages/${slug}`, { cache: 'no-store' });
  if (res.status === 404) return null;
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) throw new Error(`Request failed (${res.status})`);
  return json.data as T;
}

export const adminApi = {
  resolveUrl: resolveMediaUrl,

  async login(username: string, password: string): Promise<{ user: AuthUser }> {
    return requestJson('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  },

  async logout(): Promise<void> {
    await requestJson('/api/auth/logout', { method: 'POST' });
  },

  async getMe(): Promise<{ user: AuthUser }> {
    return requestJson('/api/auth/me');
  },

  async listMediaImages(): Promise<MediaAssetItem[]> {
    return requestJson('/api/media?fileType=IMAGE&limit=100');
  },

  async deleteMedia(id: number): Promise<void> {
    await requestJson(`/api/media/${id}`, { method: 'DELETE' });
  },

  async uploadImage(file: File): Promise<MediaAssetItem> {
    const formData = new FormData();
    formData.append('file', file);
    const uploaded = await requestJson<{
      id: number;
      title: string;
      fileType: 'IMAGE' | 'PDF';
      url: string;
      fileName: string;
      mimeType: string;
      size: number;
    }>('/api/uploads/image', {
      method: 'POST',
      body: formData,
    });

    return {
      id: uploaded.id,
      title: uploaded.title,
      fileType: uploaded.fileType,
      fileUrl: uploaded.url,
      originalFileName: uploaded.fileName,
      mimeType: uploaded.mimeType,
      fileSize: uploaded.size,
    };
  },

  async uploadFile(file: File, newsTitle?: string): Promise<MediaAssetItem> {
    const formData = new FormData();
    formData.append('file', file);
    if (newsTitle) {
      formData.append('newsTitle', newsTitle);
    }
    const uploaded = await requestJson<{
      id: number;
      title: string;
      fileType: 'IMAGE' | 'PDF';
      url: string;
      fileName: string;
      mimeType: string;
      size: number;
    }>('/api/uploads/file', {
      method: 'POST',
      body: formData,
    });

    return {
      id: uploaded.id,
      title: uploaded.title,
      fileType: uploaded.fileType,
      fileUrl: uploaded.url,
      originalFileName: uploaded.fileName,
      mimeType: uploaded.mimeType,
      fileSize: uploaded.size,
    };
  },

  // About page ([F-07])
  getAboutPage: () => getPage<AboutPageRecord>('about'),
  async saveAboutPage(data: AboutPageData): Promise<AboutPageRecord> {
    return requestJson('/api/pages/about', {
      method: 'PATCH',
      body: JSON.stringify({
        bannerImageUrl: data.bannerImageUrl,
        metadata: { events: data.events },
      }),
    });
  },

  // Contacts page ([F-07])
  getContactPage: () => getPage<ContactPageRecord>('contacts'),
  async saveContactPage({ bannerImageUrl, ...metadata }: ContactData): Promise<ContactPageRecord> {
    return requestJson('/api/pages/contacts', {
      method: 'PATCH',
      body: JSON.stringify({ bannerImageUrl, metadata }),
    });
  },

  // Committee members ([F-08])
  getMembersPage: () => getPage<{ bannerImageUrl: string | null }>('members'),
  saveMembersBanner: (bannerImageUrl: string) =>
    requestJson('/api/pages/members', {
      method: 'PATCH',
      body: JSON.stringify({ bannerImageUrl }),
    }),
  listCommitteeMembers: () =>
    requestJson<AdminMemberRecord[]>('/api/committee-members', { cache: 'no-store' }),
  createCommitteeMember: (payload: CommitteeMemberPayload) =>
    requestJson<AdminMemberRecord>('/api/committee-members', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateCommitteeMember: (id: number, payload: Partial<CommitteeMemberPayload>) =>
    requestJson<AdminMemberRecord>(`/api/committee-members/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  async deleteCommitteeMember(id: number): Promise<void> {
    await requestJson(`/api/committee-members/${id}`, { method: 'DELETE' });
  },

  // Tags
  async listTags(): Promise<AdminTagRecord[]> {
    return requestJson('/api/tags');
  },
  async createTag(payload: {
    name: string;
    color: string;
    scope?: 'NEWS' | 'ACTIVITY' | 'BOTH';
  }): Promise<AdminTagRecord> {
    return requestJson('/api/tags', {
      method: 'POST',
      body: JSON.stringify({ scope: 'NEWS', ...payload }),
    });
  },

  // Popups
  async listPopups(): Promise<AdminPopupRecord[]> {
    return requestJson('/api/popups?includeInactive=true');
  },
  async createPopup(payload: {
    title: string;
    description?: string | null;
    mediaId: number;
    linkUrl?: string | null;
    displayOrder?: number;
    isActive?: boolean;
  }): Promise<AdminPopupRecord> {
    return requestJson('/api/popups', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  async updatePopup(
    id: number,
    payload: Partial<{
      title: string;
      description: string | null;
      mediaId: number;
      isActive: boolean;
      displayOrder: number;
    }>
  ): Promise<AdminPopupRecord> {
    return requestJson(`/api/popups/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  async reorderPopups(orderedIds: number[]): Promise<AdminPopupRecord[]> {
    return requestJson('/api/popups/reorder', {
      method: 'PATCH',
      body: JSON.stringify({ orderedIds }),
    });
  },
  async deletePopup(id: number): Promise<void> {
    await requestJson(`/api/popups/${id}`, { method: 'DELETE' });
  },

  // Banners
  async listBanners(): Promise<AdminBannerRecord[]> {
    return requestJson('/api/banners?includeInactive=true');
  },
  async createBanner(payload: {
    title: string;
    subtitle?: string | null;
    mediaId: number;
    displayOrder?: number;
    isActive?: boolean;
  }): Promise<AdminBannerRecord> {
    return requestJson('/api/banners', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  async reorderBanners(orderedIds: number[]): Promise<AdminBannerRecord[]> {
    return requestJson('/api/banners/reorder', {
      method: 'PATCH',
      body: JSON.stringify({ orderedIds }),
    });
  },
  async deleteBanner(id: number): Promise<void> {
    await requestJson(`/api/banners/${id}`, { method: 'DELETE' });
  },

  // News & Featured News
  async listAllNews(): Promise<AdminNewsRecord[]> {
    return requestJson('/api/news?includeUnpublished=true&limit=100');
  },
  async getNewsById(id: string | number): Promise<AdminNewsRecord> {
    return requestJson(`/api/news/${id}`);
  },
  async createNews(payload: {
    title: string;
    summary?: string | null;
    body: string;
    coverImageUrl?: string | null;
    status: 'DRAFT' | 'PUBLISHED' | 'SCHEDULED';
    publishedAt?: string | null;
    tagIds?: number[];
    attachments?: AdminNewsAttachment[];
  }): Promise<AdminNewsRecord> {
    return requestJson('/api/news', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  async updateNews(
    id: number,
    payload: {
      title?: string;
      summary?: string | null;
      body?: string;
      coverImageUrl?: string | null;
      status?: 'DRAFT' | 'PUBLISHED' | 'SCHEDULED';
      publishedAt?: string | null;
      tagIds?: number[];
      attachments?: AdminNewsAttachment[];
    }
  ): Promise<AdminNewsRecord> {
    return requestJson(`/api/news/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  async deleteNews(id: number): Promise<void> {
    await requestJson(`/api/news/${id}`, { method: 'DELETE' });
  },
  async listFeaturedNews(): Promise<AdminFeaturedNewsRecord[]> {
    return requestJson('/api/featured-news');
  },
  async addFeaturedNews(newsId: number, displayOrder?: number): Promise<AdminFeaturedNewsRecord> {
    return requestJson('/api/featured-news', {
      method: 'POST',
      body: JSON.stringify({ newsId, ...(displayOrder ? { displayOrder } : {}) }),
    });
  },

  // Polls ([F-06] Vote)
  async listAllPolls(): Promise<AdminPollRecord[]> {
    return requestJson('/api/polls?includeDrafts=true&limit=100');
  },
  async getPollById(id: string | number): Promise<AdminPollRecord> {
    return requestJson(`/api/polls/${id}`);
  },
  async createPoll(payload: {
    title: string;
    slug?: string;
    description?: string | null;
    startsAt: string;
    endsAt: string;
    status: 'DRAFT' | 'PUBLISHED' | 'CLOSED';
    showResultsPublic: boolean;
    newsId?: number | null;
    options: AdminPollOptionInput[];
  }): Promise<AdminPollRecord> {
    return requestJson('/api/polls', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  async updatePoll(
    id: number,
    payload: {
      title?: string;
      slug?: string;
      description?: string | null;
      startsAt?: string;
      endsAt?: string;
      status?: 'DRAFT' | 'PUBLISHED' | 'CLOSED';
      showResultsPublic?: boolean;
      newsId?: number | null;
      options?: AdminPollOptionInput[];
    }
  ): Promise<AdminPollRecord> {
    return requestJson(`/api/polls/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  async deletePoll(id: number): Promise<void> {
    await requestJson(`/api/polls/${id}`, { method: 'DELETE' });
  },
  async listPollVotes(id: number): Promise<AdminPollVoteRecord[]> {
    return requestJson(`/api/polls/${id}/votes`);
  },
  async reorderFeaturedNews(orderedIds: number[]): Promise<AdminFeaturedNewsRecord[]> {
    return requestJson('/api/featured-news/reorder', {
      method: 'PATCH',
      body: JSON.stringify({ orderedIds }),
    });
  },
  async deleteFeaturedNews(id: number): Promise<void> {
    await requestJson(`/api/featured-news/${id}`, { method: 'DELETE' });
  },
};
