'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { HomeNewsItem } from '@/lib/api';

interface NewsSectionProps {
  primary: HomeNewsItem;
  secondary: HomeNewsItem[];
}

export function NewsSection({ primary, secondary }: NewsSectionProps) {
  const [startIndex, setStartIndex] = useState(0);
  const visibleCount = Math.min(3, secondary.length);
  const canNavigate = secondary.length > 1;

  const visibleCards = Array.from({ length: visibleCount }, (_, offset) => {
    return secondary[(startIndex + offset) % secondary.length];
  });

  const handlePrev = () => {
    if (!canNavigate) return;
    setStartIndex((prev) => (prev - 1 + secondary.length) % secondary.length);
  };

  const handleNext = () => {
    if (!canNavigate) return;
    setStartIndex((prev) => (prev + 1) % secondary.length);
  };

  return (
    <section aria-label="ข่าวสาร" className="w-full">
      {/* Primary Featured News */}
      <div className="mx-auto max-w-[1590px] px-5 sm:px-8 lg:px-12 2xl:px-0">
        <h2 className="mb-[32px] lg:mb-[44px] font-bold text-[34px] lg:text-[48px] leading-[1.2] tracking-[0.96px] text-black">
          ข่าวสาร
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,780fr)_minmax(0,730fr)] gap-[24px] items-start">
          <Link
            href={`/news/${primary.slug}`}
            className="block overflow-hidden bg-[#f3f4f6] aspect-[780/465] w-full"
          >
            <img
              src={primary.coverImageUrl}
              alt={primary.title}
              className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.02]"
            />
          </Link>

          <div className="flex flex-col gap-[16px] items-start">
            <div className="flex flex-wrap items-center gap-[20px]">
              <span
                className="inline-flex items-center rounded-[4px] border-2 px-[10px] py-[2px] font-bold text-[18px] lg:text-[24px] leading-[1.6] tracking-[0.24px]"
                style={{
                  borderColor: primary.categoryColor,
                  color: primary.categoryColor,
                }}
              >
                {primary.categoryLabel}
              </span>
              <time className="font-medium text-[18px] lg:text-[20px] leading-[1.6] text-[#464646]">
                {primary.dateLabel}
              </time>
            </div>

            <Link href={`/news/${primary.slug}`} className="group">
              <h3 className="font-bold text-[24px] lg:text-[32px] leading-[1.6] tracking-[0.48px] text-[#1f2022] group-hover:text-[#e0678a] transition-colors">
                {primary.title}
              </h3>
            </Link>

            <p className="font-medium text-[16px] lg:text-[18px] leading-[1.6] text-[#464646]">
              {primary.summary}
            </p>

            <Link
              href={`/news/${primary.slug}`}
              className="inline-flex items-center gap-[6px] font-bold text-[16px] leading-[1.6] text-[#2c3882] transition-colors hover:text-[#e0678a]"
            >
              <span>เปิดดูข่าวนี้</span>
              <img
                src="/assets/icon-ext.svg"
                alt=""
                width={16}
                height={16}
                className="h-[16px] w-[16px] shrink-0"
              />
            </Link>
          </div>
        </div>
      </div>

      {/* Secondary News Carousel Band */}
      {secondary.length > 0 && (
        <div className="mt-[48px] w-full bg-[#faf9fd] py-[36px] lg:py-[48px]">
          <div className="mx-auto max-w-[1710px] px-3 sm:px-6 lg:px-[48px]">
            <div className="flex items-start gap-[6px] sm:gap-[12px] lg:gap-[16px]">
              <button
                type="button"
                onClick={handlePrev}
                disabled={!canNavigate}
                aria-label="ข่าวรองก่อนหน้า"
                className="flex h-[279px] w-[48px] shrink-0 items-center justify-center rounded-lg transition-all hover:bg-white/90 active:scale-95 disabled:opacity-30 cursor-pointer disabled:cursor-default"
              >
                <img
                  src="/assets/icon-carousel-left.svg"
                  alt=""
                  width={48}
                  height={279}
                  className="block h-[279px] w-[48px] shrink-0"
                />
              </button>

              <div className="grid flex-1 grid-cols-1 md:grid-cols-3 gap-[24px] xl:gap-[51px]">
                {visibleCards.map((item) => (
                  <article
                    key={item.id}
                    className="flex flex-col bg-white transition-shadow hover:shadow-md"
                  >
                    <Link
                      href={`/news/${item.slug}`}
                      className="block aspect-[496/279] w-full overflow-hidden bg-[#f3f4f6]"
                    >
                      <img
                        src={item.coverImageUrl}
                        alt={item.title}
                        className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                      />
                    </Link>
                    <div className="flex flex-1 flex-col gap-[8px] px-[20px] pt-[24px] pb-[28px]">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="inline-flex items-center rounded-[4px] border-[1.5px] px-[10px] py-[2px] font-bold text-[14px] leading-normal"
                          style={{
                            borderColor: item.categoryColor,
                            color: item.categoryColor,
                          }}
                        >
                          {item.categoryLabel}
                        </span>
                        <time className="font-medium text-[16px] xl:text-[20px] leading-[1.6] text-[#464646] whitespace-nowrap">
                          {item.dateLabel}
                        </time>
                      </div>
                      <Link href={`/news/${item.slug}`} className="group">
                        <h3 className="line-clamp-2 font-bold text-[20px] xl:text-[24px] leading-[1.6] tracking-[0.24px] text-[#1f2022] group-hover:text-[#e0678a] transition-colors">
                          {item.title}
                        </h3>
                      </Link>
                      <p className="line-clamp-2 font-medium text-[16px] xl:text-[18px] leading-[1.6] text-[#464646]">
                        {item.summary}
                      </p>
                    </div>
                  </article>
                ))}
              </div>

              <button
                type="button"
                onClick={handleNext}
                disabled={!canNavigate}
                aria-label="ข่าวรองถัดไป"
                className="flex h-[279px] w-[48px] shrink-0 items-center justify-center rounded-lg transition-all hover:bg-white/90 active:scale-95 disabled:opacity-30 cursor-pointer disabled:cursor-default"
              >
                <img
                  src="/assets/icon-carousel-right.svg"
                  alt=""
                  width={48}
                  height={279}
                  className="block h-[279px] w-[48px] shrink-0"
                />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
