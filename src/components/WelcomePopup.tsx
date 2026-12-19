'use client';

import { useEffect, useState } from 'react';
import type { HomePopupItem } from '@/lib/api';

interface WelcomePopupProps {
  popups: HomePopupItem[];
}

const SESSION_KEY = 'promma_alumni_welcome_popup_seen';

export function WelcomePopup({ popups }: WelcomePopupProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (popups.length === 0) return;
    try {
      const seen = window.sessionStorage.getItem(SESSION_KEY);
      if (seen !== 'true') {
        setIsOpen(true);
        window.sessionStorage.setItem(SESSION_KEY, 'true');
      }
    } catch {
      setIsOpen(true);
    }
  }, [popups.length]);

  useEffect(() => {
    if (!isOpen || popups.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % popups.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [isOpen, popups.length]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      } else if (e.key === 'ArrowRight' && popups.length > 1) {
        setActiveIndex((prev) => (prev + 1) % popups.length);
      } else if (e.key === 'ArrowLeft' && popups.length > 1) {
        setActiveIndex((prev) => (prev - 1 + popups.length) % popups.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, popups.length]);

  if (!isOpen || popups.length === 0) return null;

  const current = popups[activeIndex] ?? popups[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="ประกาศจากสมาคม"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#080a12d6] px-4 py-5 overflow-y-auto"
      onClick={() => setIsOpen(false)}
    >
      <div
        className="flex w-full max-w-[1100px] flex-col items-center gap-[18px] sm:gap-[24px] lg:gap-[28px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Popup Card (1100 x 619 ratio, capped gracefully for laptop viewports) */}
        <div className="relative w-full aspect-[1100/619] max-h-[66vh] min-h-[300px] overflow-hidden rounded-[20px] shadow-[0px_24px_32px_rgba(0,0,0,0.45)] bg-[#0d1c33]">
          {popups.map((slide, idx) => (
            <img
              key={slide.id}
              src={slide.imageUrl}
              alt={slide.title}
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
                idx === activeIndex ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            />
          ))}

          {/* Left-to-right dark gradient overlay matching Figma */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                'linear-gradient(90deg, rgba(13, 28, 51, 0.96) 0%, rgba(13, 28, 51, 0.78) 55%, rgba(13, 28, 51, 0.1) 100%)',
            }}
          />

          {/* Close Button (top-right 48x48 white circle) */}
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="ปิด Popup"
            className="absolute right-[16px] top-[16px] sm:right-[24px] sm:top-[24px] z-20 flex h-[40px] w-[40px] sm:h-[48px] sm:w-[48px] items-center justify-center rounded-full bg-white shadow-md transition-transform hover:scale-105 cursor-pointer"
          >
            <img
              src="/assets/icon-close.svg"
              alt=""
              width={22}
              height={22}
              className="h-[22px] w-[22px] shrink-0"
            />
          </button>

          {/* Left Content */}
          <div className="relative z-10 flex h-full max-w-[624px] flex-col items-start justify-center gap-[12px] sm:gap-[18px] px-6 sm:px-[64px] py-6">
            <h2 className="whitespace-pre-line font-bold text-[24px] sm:text-[34px] lg:text-[40px] leading-[1.2] tracking-[0.6px] text-white">
              {current.title}
            </h2>

            {current.description && (
              <p className="whitespace-pre-line font-light text-[14px] sm:text-[18px] leading-[1.6] text-white/88">
                {current.description}
              </p>
            )}
          </div>
        </div>

        {/* Enter Site Button (#C24A70 -> hover #E0678A) */}
        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="inline-flex items-center justify-center rounded-full bg-[#c24a70] px-[44px] py-[14px] font-bold text-[18px] sm:text-[20px] leading-[1.6] tracking-[0.1px] text-white transition-colors hover:bg-[#e0678a] cursor-pointer"
        >
          เข้าสู่เว็บไซต์
        </button>

        {/* Carousel Dots */}
        {popups.length > 1 && (
          <div
            role="tablist"
            aria-label="เลือกหน้าต่างประกาศ"
            className="flex items-center gap-[12px]"
          >
            {popups.map((slide, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`ประกาศที่ ${idx + 1}`}
                  onClick={() => setActiveIndex(idx)}
                  className={`h-[12px] rounded-full transition-all cursor-pointer ${
                    isActive
                      ? 'w-[40px] bg-white'
                      : 'w-[12px] bg-white/40 hover:bg-white/75'
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
