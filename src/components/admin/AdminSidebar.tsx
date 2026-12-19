'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { adminApi } from '@/lib/adminApi';

export type AdminSidebarKey =
  | 'Home'
  | 'About'
  | 'News'
  | 'Calendar'
  | 'Vote'
  | 'Member'
  | 'Contact';

interface SidebarItem {
  key: AdminSidebarKey;
  label: string;
  href: string;
  exact: boolean;
  icon: string;
  activeIcon: string;
}

const SIDEBAR_ITEMS: SidebarItem[] = [
  {
    key: 'Home',
    label: 'หน้าแรก',
    href: '/admin',
    exact: true,
    icon: '/assets/admin/icon-home.svg',
    activeIcon: '/assets/admin/icon-home-active.svg',
  },
  {
    key: 'About',
    label: 'เกี่ยวกับสมาคม',
    href: '/admin/about',
    exact: false,
    icon: '/assets/admin/icon-landmark.svg',
    activeIcon: '/assets/admin/icon-landmark-active.svg',
  },
  {
    key: 'News',
    label: 'ข่าวสารและกิจกรรม',
    href: '/admin/news',
    exact: false,
    icon: '/assets/admin/icon-news-inactive.svg',
    activeIcon: '/assets/admin/icon-news-active.svg',
  },
  {
    key: 'Calendar',
    label: 'ปฏิทินกิจกรรม',
    href: '/admin/calendar',
    exact: false,
    icon: '/assets/admin/icon-calendar.svg',
    activeIcon: '/assets/admin/icon-calendar-active.svg',
  },
  {
    key: 'Vote',
    label: 'โหวต',
    href: '/admin/polls',
    exact: false,
    icon: '/assets/admin/icon-vote.svg',
    activeIcon: '/assets/admin/icon-vote-active.svg',
  },
  {
    key: 'Member',
    label: 'คณะกรรมการ',
    href: '/admin/committee',
    exact: false,
    icon: '/assets/admin/icon-users.svg',
    activeIcon: '/assets/admin/icon-users-active.svg',
  },
  {
    key: 'Contact',
    label: 'ติดต่อเรา',
    href: '/admin/contacts',
    exact: false,
    icon: '/assets/admin/icon-mail.svg',
    activeIcon: '/assets/admin/icon-mail-active.svg',
  },
];

interface AdminSidebarProps {
  active?: AdminSidebarKey;
}

export function AdminSidebar({ active }: AdminSidebarProps) {
  const pathname = usePathname() ?? '/admin';
  const normalizedPath =
    pathname.endsWith('/') && pathname.length > 1 ? pathname.slice(0, -1) : pathname;
  const router = useRouter();

  async function handleLogout() {
    await adminApi.logout().catch(() => undefined);
    router.push('/admin/login');
  }

  return (
    <aside className="flex w-full lg:w-[264px] shrink-0 flex-col gap-[6px] bg-[#1f2022] px-[16px] py-[24px] text-white lg:sticky lg:top-0 lg:h-screen">
      {/* Brand Header */}
      <Link
        href="/admin"
        className="flex items-center gap-[12px] px-[8px] pb-[24px] shrink-0"
      >
        <img
          src="/assets/logo.png"
          alt="สมาคมศิษย์เก่า"
          width={48}
          height={48}
          className="h-[48px] w-[48px] shrink-0 object-contain"
        />
        <div className="flex flex-col items-start leading-normal min-w-0">
          <p className="truncate font-bold text-[16px] text-white">สมาคมศิษย์เก่า</p>
          <p className="truncate font-light text-[13px] text-[#c3cbe0]">
            ระบบจัดการเว็บไซต์
          </p>
        </div>
      </Link>

      {/* Menu List */}
      <nav
        aria-label="เมนูผู้ดูแลระบบ"
        className="flex flex-row lg:flex-col gap-[6px] overflow-x-auto lg:overflow-visible"
      >
        {SIDEBAR_ITEMS.map((item) => {
          const isActive = active
            ? active === item.key
            : item.exact
            ? normalizedPath === item.href
            : normalizedPath === item.href || normalizedPath.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.key}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              className={`flex items-center gap-[12px] whitespace-nowrap rounded-[10px] p-[12px] text-[16px] leading-normal transition-colors ${
                isActive
                  ? 'bg-[#24365c] font-bold text-white'
                  : 'font-medium text-[#c3cbe0] hover:bg-white/5 hover:text-[#e0678a]'
              }`}
            >
              <img
                src={isActive ? item.activeIcon : item.icon}
                alt=""
                width={20}
                height={20}
                className="h-[20px] w-[20px] shrink-0"
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Spacer */}
      <div className="hidden lg:block flex-1" />

      {/* Account / Logout */}
      <button
        type="button"
        onClick={handleLogout}
        className="mt-2 lg:mt-0 flex w-full items-center gap-[12px] rounded-[10px] p-[12px] font-medium text-[16px] leading-normal text-[#c3cbe0] transition-colors hover:bg-white/5 hover:text-[#e0678a] cursor-pointer"
      >
        <img
          src="/assets/admin/icon-logout.svg"
          alt=""
          width={20}
          height={20}
          className="h-[20px] w-[20px] shrink-0"
        />
        <span>ออกจากระบบ</span>
      </button>
    </aside>
  );
}
