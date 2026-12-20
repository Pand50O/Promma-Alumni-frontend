'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { HomeBannerItem } from '@/lib/api';

interface HeroBannerProps {
  banners: HomeBannerItem[];
}

export function HeroBanner({ banners }: HeroBannerProps) {
  const slides = banners.length > 0 ? banners : [];
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [slides.length]);

  if (slides.length === 0) return null;

  const current = slides[activeIndex] ?? slides[0];

  const imageContent = (
    <div className="relative h-[420px] sm:h-[560px] lg:h-[760px] 2xl:h-[964px] w-full overflow-hidden bg-[#10213b]">
      {slides.map((slide, idx) => (
        <img
          key={slide.id}
          src={slide.imageUrl}
          alt={slide.title}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
            idx === activeIndex ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        />
      ))}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(180deg, rgba(8, 17, 31, 0.464) 0%, rgba(8, 17, 31, 0) 21%, rgba(8, 17, 31, 0) 64%, rgba(8, 17, 31, 0.672) 100%)',
        }}
      />
    </div>
  );

  return (
    <section
      aria-label="แบนเนอร์ประชาสัมพันธ์"
      className="relative w-full"
    >
      {current.linkUrl ? (
        <Link href={current.linkUrl} className="block">
          {imageContent}
        </Link>
      ) : (
        imageContent
      )}

      {slides.length > 1 && (
        <div
          role="tablist"
          aria-label="เลือกภาพแบนเนอร์"
          className="absolute bottom-[24px] lg:bottom-[32px] left-1/2 z-10 flex -translate-x-1/2 items-center gap-[14px]"
        >
          {slides.map((slide, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`สไลด์ที่ ${idx + 1}: ${slide.title}`}
                onClick={() => setActiveIndex(idx)}
                className={`h-[14px] w-[14px] rounded-full transition-all cursor-pointer ${
                  isActive
                    ? 'bg-white scale-110 shadow-sm'
                    : 'bg-white/45 hover:bg-white/75'
                }`}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
