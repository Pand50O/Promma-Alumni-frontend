'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { fetchContactPage } from '@/lib/api';
import { channelHref, PUBLIC_FALLBACK_CONTACT } from '@/lib/contactContent';

const FOOTER_LINKS = [
  { label: 'หน้าแรก', href: '/' },
  { label: 'เกี่ยวกับสมาคม', href: '/about' },
  { label: 'เกี่ยวกับสมาชิก', href: '/members' },
  { label: 'ข่าวสาร', href: '/news' },
  { label: 'ปฏิทินกิจกรรม', href: '/calendar' },
  { label: 'ติดต่อ', href: '/contacts' },
];

const CHANNEL_ICONS: Record<string, { src: string; size: number }> = {
  line: { src: '/assets/icon-line.svg', size: 50 },
  facebook: { src: '/assets/icon-facebook.svg', size: 52 },
};

export function Footer() {
  const [contact, setContact] = useState(PUBLIC_FALLBACK_CONTACT);

  useEffect(() => {
    void fetchContactPage().then((data) => data && setContact(data));
  }, []);

  return (
    <footer className="w-full bg-[#10213b] text-white">
      <div className="mx-auto flex max-w-[1920px] flex-col gap-[23px] px-6 sm:px-10 lg:px-[120px] py-[34px]">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[minmax(0,610fr)_minmax(0,486fr)_minmax(0,440fr)] gap-[40px] lg:gap-[54px] items-start">
          {/* Column 1: Association Info */}
          <div className="flex flex-col gap-[9px]">
            <div className="flex items-center gap-[8px] mb-1">
              <img
                src="/assets/logo-footer.png"
                alt="ตราโรงเรียนพรหมานุสรณ์จังหวัดเพชรบุรี"
                width={76}
                height={76}
                className="h-[76px] w-[76px] object-contain shrink-0"
              />
              {/* ขึ้นบรรทัดใหม่หน้าคำว่า โรงเรียน ตามดีไซน์ */}
              <p className="whitespace-pre-line font-bold text-[20px] leading-[1.6] tracking-[0.1px] text-white">
                {contact.name.replace(/\s*(?=โรงเรียน)/, '\n')}
              </p>
            </div>
            <p className="whitespace-pre-line font-light text-[18px] lg:text-[20px] leading-[1.6] text-white">
              {contact.address.replace(/\s+(?=อำเภอ)/, '\n')}
            </p>
            <p className="font-light text-[18px] lg:text-[20px] leading-[1.6] text-white">
              โทร. {contact.phone}
            </p>
            <p className="font-light text-[18px] lg:text-[20px] leading-[1.6] text-white">
              อีเมล {contact.email}
            </p>
          </div>

          {/* Column 2: Site Links */}
          <ul className="flex flex-col gap-[6px]">
            {FOOTER_LINKS.map((item) => (
              <li key={item.href} className="flex h-[42px] items-center">
                <Link
                  href={item.href}
                  className="font-light text-[18px] lg:text-[20px] leading-[1.6] text-white/95 transition-colors hover:text-[#e0678a]"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>

          {/* Column 3: Social Channels */}
          <div className="flex flex-col gap-[18px]">
            <p className="font-light text-[18px] lg:text-[20px] leading-[1.6] text-white">
              ช่องทางการติดตามสมาคม
            </p>
            <div className="flex flex-wrap items-center gap-[25px]">
              {contact.channels
                .filter((channel) => channel.enabled)
                .map((channel) => {
                  const icon = CHANNEL_ICONS[channel.id];
                  const external = !channel.url.startsWith('#');
                  return (
                    <a
                      key={channel.id}
                      href={channelHref(channel.url)}
                      target={external ? '_blank' : undefined}
                      rel={external ? 'noreferrer' : undefined}
                      aria-label={`${channel.name} สมาคมศิษย์เก่าโรงเรียนพรหมานุสรณ์`}
                      className="inline-flex transition-transform hover:scale-105"
                    >
                      {icon ? (
                        <img
                          src={icon.src}
                          alt={channel.name}
                          width={icon.size}
                          height={icon.size}
                          className="shrink-0"
                        />
                      ) : (
                        // ช่องทางที่ยังไม่มีไอคอน แสดงเป็นป้ายชื่อ
                        <span className="rounded-full border border-[#516071] px-[16px] py-[10px] text-[16px]">
                          {channel.name}
                        </span>
                      )}
                    </a>
                  );
                })}
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="h-px w-full bg-[#516071]" />

        {/* Copyright */}
        <p className="font-noto-thai text-[16px] leading-[26px] text-white">
          © สมาคมศิษย์เก่าโรงเรียนพรหมานุสรณ์จังหวัดเพชรบุรี
        </p>
      </div>
    </footer>
  );
}
