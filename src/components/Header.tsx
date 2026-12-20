'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

const NAV_ITEMS = [
  { label: 'หน้าแรก', href: '/' },
  { label: 'เกี่ยวกับสมาคม', href: '/about' },
  { label: 'เกี่ยวกับสมาชิก', href: '/members' },
  { label: 'ข่าวสาร/กิจกรรม', href: '/news' },
  { label: 'ปฏิทินกิจกรรม', href: '/calendar' },
  { label: 'ติดต่อ', href: '/contacts' },
];

export function Header() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-sm border-b border-transparent">
      <div className="mx-auto flex h-[88px] lg:h-[110px] max-w-[1920px] items-center justify-between gap-1 px-4 sm:px-6 lg:pl-[32px] lg:pr-[64px] xl:pl-[40px] xl:pr-[40px] min-[1440px]:pr-[96px]">
        <Link href="/" className="flex items-center gap-[8px] min-w-0">
          <img
            src="/assets/logo.png"
            alt="ตราโรงเรียนพรหมานุสรณ์จังหวัดเพชรบุรี"
            width={76}
            height={76}
            className="h-[54px] w-[54px] lg:h-[76px] lg:w-[76px] object-contain shrink-0"
          />
          <div className="font-medium text-[#1f2022] text-[15px] sm:text-[18px] lg:text-[20px] leading-[1.45] lg:leading-[1.6]">
            <p className="mb-0">สมาคมศิษย์เก่า</p>
            <p>
              <span className="inline-block">โรงเรียนพรหมานุสรณ์</span>
              <span className="inline-block">จังหวัดเพชรบุรี</span>
            </p>
          </div>
        </Link>

        <nav
          aria-label="เมนูหลัก"
          className="hidden xl:flex items-center gap-[24px] min-[1440px]:gap-[40px] 2xl:gap-[56px] font-medium text-[20px] leading-[1.6] text-[#464646]"
        >
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`whitespace-nowrap transition-colors hover:text-[#e0678a] ${
                item.href === '/' && pathname === '/' ? 'text-[#1f2022] font-semibold' : ''
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label="เปิดเมนู"
          aria-expanded={mobileMenuOpen}
          className="xl:hidden inline-flex items-center justify-center rounded-lg border border-[#e4e7ee] p-2.5 text-[#1f2022] hover:bg-[#faf9fd]"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            {mobileMenuOpen ? (
              <>
                <path d="M6 6l12 12" />
                <path d="M18 6l-12 12" />
              </>
            ) : (
              <>
                <path d="M4 7h16" />
                <path d="M4 12h16" />
                <path d="M4 17h16" />
              </>
            )}
          </svg>
        </button>
      </div>

      {mobileMenuOpen && (
        <nav className="xl:hidden border-t border-[#e4e7ee] bg-white px-6 py-4">
          <ul className="flex flex-col gap-3 font-medium text-[18px] text-[#464646]">
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-1.5 transition-colors hover:text-[#e0678a]"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
