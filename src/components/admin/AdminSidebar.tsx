'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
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
    href: '/admin/vote',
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
  // Only used below lg, where the menu collapses behind a burger button
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleLogout() {
    await adminApi.logout().catch(() => undefined);
    router.push('/admin/login');
  }

  return (
    <aside className="sticky top-0 z-40 flex max-h-screen w-full lg:w-[264px] shrink-0 flex-col gap-[6px] overflow-y-auto bg-[#1f2022] px-[16px] py-[12px] lg:h-screen lg:py-[24px] text-white">
      {/* Brand Header */}
      <div className="flex shrink-0 items-center justify-between gap-[12px] lg:pb-[24px]">
        <Link href="/admin" className="flex min-w-0 items-center gap-[12px] px-[8px]">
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
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label={menuOpen ? 'ปิดเมนู' : 'เปิดเมนู'}
          aria-expanded={menuOpen}
          className="inline-flex shrink-0 items-center justify-center rounded-lg border border-white/20 p-2.5 text-white hover:bg-white/5 cursor-pointer lg:hidden"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            {menuOpen ? (
              <path d="M6 6l12 12M18 6L6 18" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
        </button>
      </div>

      <div className={`${menuOpen ? 'flex' : 'hidden'} flex-col gap-[6px] pt-[12px] lg:flex lg:flex-1 lg:pt-0`}>
        {/* Menu List */}
        <nav
          aria-label="เมนูผู้ดูแลระบบ"
          className="flex flex-col gap-[6px]"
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
                onClick={() => setMenuOpen(false)}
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
          className="flex w-full items-center gap-[12px] rounded-[10px] p-[12px] font-medium text-[16px] leading-normal text-[#c3cbe0] transition-colors hover:bg-white/5 hover:text-[#e0678a] cursor-pointer"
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
      </div>
    </aside>
  );
}
