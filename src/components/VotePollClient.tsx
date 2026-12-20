'use client';

import Link from 'next/link';
import { FormEvent, useMemo, useState } from 'react';
import {
  formatRemainingTime,
  formatThaiShortDate,
  PublicPoll,
  resolveMediaUrl,
  submitPollVote,
} from '@/lib/voteApi';

interface VotePollClientProps {
  initialPoll: PublicPoll;
}

export function VotePollClient({ initialPoll }: VotePollClientProps) {
  const [poll, setPoll] = useState<PublicPoll>(initialPoll);
  const [selectedOptionId, setSelectedOptionId] = useState<number | null>(
    initialPoll.options[0]?.id ?? null
  );

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [generation, setGeneration] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [hasVoted, setHasVoted] = useState(false);

  const selectedOption = useMemo(() => {
    const idx = poll.options.findIndex((opt) => opt.id === selectedOptionId);
    if (idx === -1) return null;
    return { option: poll.options[idx], index: idx };
  }, [poll.options, selectedOptionId]);

  const remainingText = useMemo(
    () => formatRemainingTime(poll.endsAt, poll.isOpen),
    [poll.endsAt, poll.isOpen]
  );

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);

    if (!poll.isOpen) {
      setErrorMessage('หัวข้อโหวตนี้ปิดรับการลงคะแนนแล้ว');
      return;
    }

    const trimmedFirst = firstName.trim();
    const trimmedLast = lastName.trim();
    const cleanedPhone = phone.replace(/[\s-]/g, '').trim();
    const trimmedGen = generation.trim();

    if (!trimmedFirst || !trimmedLast || !cleanedPhone || !trimmedGen) {
      setErrorMessage('กรุณากรอกข้อมูลยืนยันตัวตนให้ครบทุกช่อง (ชื่อ นามสกุล เบอร์โทรศัพท์ และรุ่น)');
      return;
    }

    if (!/^0\d{8,9}$/.test(cleanedPhone)) {
      setErrorMessage('กรุณากรอกเบอร์โทรศัพท์ที่ถูกต้อง (9–10 หลัก ขึ้นต้นด้วย 0 เช่น 081-234-5678)');
      return;
    }

    if (!selectedOptionId) {
      setErrorMessage('กรุณาเลือกตัวเลือกที่คุณต้องการโหวต 1 แบบ');
      return;
    }

    // Demo fallback mode when backend poll is not yet seeded in DB
    if (poll.isFallback) {
      const nextTotal = (poll.totalVotes ?? 0) + 1;
      setPoll((prev) => ({
        ...prev,
        totalVotes: nextTotal,
        options: prev.options.map((opt) => {
          const nextCount = (opt.voteCount ?? 0) + (opt.id === selectedOptionId ? 1 : 0);
          return {
            ...opt,
            voteCount: nextCount,
            percentage: Math.round((nextCount / nextTotal) * 1000) / 10,
          };
        }),
      }));
      setHasVoted(true);
      return;
    }

    setSubmitting(true);
    const result = await submitPollVote(poll.id, {
      optionId: selectedOptionId,
      firstName: trimmedFirst,
      lastName: trimmedLast,
      generation: trimmedGen,
      phone: cleanedPhone,
    });
    setSubmitting(false);

    if (!result.ok) {
      setErrorMessage(result.message ?? 'ไม่สามารถส่งคำตอบได้ กรุณาลองใหม่อีกครั้ง');
      return;
    }

    if (result.poll) {
      setPoll(result.poll);
    }
    setHasVoted(true);
  }

  return (
    <div className="flex flex-1 flex-col bg-white">
      {/* Breadcrumb (Figma 248:5738) */}
      <div className="mx-auto w-full max-w-[1590px] px-5 sm:px-10 pt-8 sm:pt-12">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-[10px] text-[16px] sm:text-[18px] font-medium leading-[1.6] text-[#1f2022]"
        >
          <Link href="/" className="transition-colors hover:text-[#e0678a]">
            หน้าแรก
          </Link>
          <span aria-hidden="true" className="text-[#616161]">
            ›
          </span>
          <Link href="/news" className="transition-colors hover:text-[#e0678a]">
            ข่าวสาร
          </Link>
          <span aria-hidden="true" className="text-[#616161]">
            ›
          </span>
          <span className="font-bold text-[#1f2022]">{poll.title}</span>
        </nav>
      </div>

      {/* Main Vote Content Container (Figma 248:5747 - max-w-[1200px]) */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-[44px] sm:gap-[56px] px-5 sm:px-8 pt-8 sm:pt-12 pb-[80px] sm:pb-[96px]"
      >
        {/* Poll Header (Figma 248:5748) */}
        <section className="flex flex-col gap-[16px]">
          <div className="flex flex-wrap items-center gap-[12px]">
            {poll.isOpen ? (
              <span className="inline-flex items-center gap-[8px] rounded-full bg-[#e7f5ec] px-[14px] py-[4px] font-bold text-[15px] sm:text-[16px] leading-[1.6] text-[#17693a]">
                <span className="size-[8px] rounded-full bg-[#17693a]" />
                เปิดรับการโหวต
              </span>
            ) : (
              <span className="inline-flex items-center gap-[8px] rounded-full bg-[#f1f3f5] px-[14px] py-[4px] font-bold text-[15px] sm:text-[16px] leading-[1.6] text-[#616161]">
                <span className="size-[8px] rounded-full bg-[#616161]" />
                ปิดรับการโหวตแล้ว
              </span>
            )}
          </div>

          <h1 className="font-bold text-[30px] sm:text-[42px] lg:text-[48px] leading-[1.2] tracking-[0.02em] text-[#1f2022]">
            {poll.title}
          </h1>

          {poll.description && (
            <p className="font-medium text-[17px] sm:text-[20px] leading-[1.6] text-[#464646]">
              {poll.description}
            </p>
          )}

          {/* 4-Column Poll Info Strip (Figma 248:5757) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-[48px] rounded-[12px] bg-[#f9f9f9] px-[24px] py-[16px]">
            <div className="flex flex-col gap-[2px]">
              <span className="font-light text-[14px] leading-[1.6] text-[#616161]">ปิดรับโหวต</span>
              <span className="font-bold text-[17px] sm:text-[18px] leading-[1.6] text-[#1f2022]">
                {formatThaiShortDate(poll.endsAt)}
              </span>
            </div>
            <div className="flex flex-col gap-[2px]">
              <span className="font-light text-[14px] leading-[1.6] text-[#616161]">
                เวลาที่เหลือ
              </span>
              <span className="font-bold text-[17px] sm:text-[18px] leading-[1.6] text-[#1f2022]">
                {remainingText}
              </span>
            </div>
            <div className="flex flex-col gap-[2px]">
              <span className="font-light text-[14px] leading-[1.6] text-[#616161]">
                สิทธิ์การโหวต
              </span>
              <span className="font-bold text-[17px] sm:text-[18px] leading-[1.6] text-[#1f2022]">
                1 คน ต่อ 1 เสียง
              </span>
            </div>
            <div className="flex flex-col gap-[2px]">
              <span className="font-light text-[14px] leading-[1.6] text-[#616161]">ตัวเลือก</span>
              <span className="font-bold text-[17px] sm:text-[18px] leading-[1.6] text-[#1f2022]">
                {poll.options.length} แบบ (เลือกได้ 1)
              </span>
            </div>
          </div>
        </section>

        {/* Success Notice after Voting */}
        {hasVoted && (
          <div
            role="status"
            className="flex flex-col gap-2 rounded-[16px] border border-[#b7e1c7] bg-[#e7f5ec] px-6 py-5 text-[#17693a]"
          >
            <p className="font-bold text-[20px]">บันทึกคำตอบของคุณเรียบร้อยแล้ว ขอบคุณที่ร่วมโหวต!</p>
            <p className="text-[16px] leading-[1.6]">
              คุณได้โหวตให้{' '}
              <span className="font-bold">
                {selectedOption
                  ? `แบบที่ ${selectedOption.index + 1} ${selectedOption.option.label}`
                  : 'ตัวเลือกที่คุณเลือก'}
              </span>
              {poll.showResultsPublic && poll.totalVotes !== null
                ? ` — ขณะนี้มีผู้ร่วมโหวตทั้งหมด ${poll.totalVotes.toLocaleString('th-TH')} เสียง`
                : ''}
            </p>
          </div>
        )}

        {/* Step 1: Identity Form (Figma 248:5770) */}
        <section className="flex flex-col gap-[24px]">
          <div className="flex items-center gap-[16px]">
            <div className="flex size-[44px] shrink-0 items-center justify-center rounded-full bg-[#2c3882] font-bold text-[20px] text-white">
              1
            </div>
            <div className="flex flex-col gap-[2px]">
              <h2 className="font-bold text-[22px] sm:text-[24px] leading-[1.6] tracking-[0.24px] text-[#1f2022]">
                ยืนยันตัวตน
              </h2>
              <p className="font-light text-[16px] sm:text-[18px] leading-[1.6] text-[#616161]">
                กรอกข้อมูลให้ครบทุกช่องเพื่อยืนยันว่าคุณเป็นศิษย์เก่า
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-[24px] rounded-[16px] border border-[#e2e4ec] bg-white p-6 sm:p-[32px]">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-[24px]">
              <label className="flex flex-col gap-[8px]">
                <span className="flex items-center gap-[4px] font-medium text-[18px] leading-[1.6] text-[#1f2022]">
                  ชื่อ <span className="text-[#c24a70]">*</span>
                </span>
                <input
                  type="text"
                  name="firstName"
                  autoComplete="given-name"
                  required
                  disabled={!poll.isOpen || hasVoted || submitting}
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="เช่น สมชาย"
                  className="h-[56px] w-full rounded-[10px] border border-[#c9ccd8] bg-white px-[16px] text-[18px] text-[#1f2022] placeholder:font-light placeholder:text-[#616161] focus:border-[#2c3882] focus:outline-none disabled:bg-[#f9f9f9] disabled:text-[#616161]"
                />
              </label>

              <label className="flex flex-col gap-[8px]">
                <span className="flex items-center gap-[4px] font-medium text-[18px] leading-[1.6] text-[#1f2022]">
                  นามสกุล <span className="text-[#c24a70]">*</span>
                </span>
                <input
                  type="text"
                  name="lastName"
                  autoComplete="family-name"
                  required
                  disabled={!poll.isOpen || hasVoted || submitting}
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="เช่น ใจดี"
                  className="h-[56px] w-full rounded-[10px] border border-[#c9ccd8] bg-white px-[16px] text-[18px] text-[#1f2022] placeholder:font-light placeholder:text-[#616161] focus:border-[#2c3882] focus:outline-none disabled:bg-[#f9f9f9] disabled:text-[#616161]"
                />
              </label>

              <label className="flex flex-col gap-[8px]">
                <span className="flex items-center gap-[4px] font-medium text-[18px] leading-[1.6] text-[#1f2022]">
                  เบอร์โทรศัพท์ <span className="text-[#c24a70]">*</span>
                </span>
                <input
                  type="tel"
                  name="phone"
                  autoComplete="tel"
                  required
                  disabled={!poll.isOpen || hasVoted || submitting}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="เช่น 081-234-5678"
                  className="h-[56px] w-full rounded-[10px] border border-[#c9ccd8] bg-white px-[16px] text-[18px] text-[#1f2022] placeholder:font-light placeholder:text-[#616161] focus:border-[#2c3882] focus:outline-none disabled:bg-[#f9f9f9] disabled:text-[#616161]"
                />
              </label>

              <label className="flex flex-col gap-[8px]">
                <span className="flex items-center gap-[4px] font-medium text-[18px] leading-[1.6] text-[#1f2022]">
                  รุ่น <span className="text-[#c24a70]">*</span>
                </span>
                <input
                  type="text"
                  name="generation"
                  required
                  disabled={!poll.isOpen || hasVoted || submitting}
                  value={generation}
                  onChange={(e) => setGeneration(e.target.value)}
                  placeholder="เช่น 45"
                  className="h-[56px] w-full rounded-[10px] border border-[#c9ccd8] bg-white px-[16px] text-[18px] text-[#1f2022] placeholder:font-light placeholder:text-[#616161] focus:border-[#2c3882] focus:outline-none disabled:bg-[#f9f9f9] disabled:text-[#616161]"
                />
              </label>
            </div>

            <p className="font-light text-[15px] leading-[1.6] text-[#616161]">
              ข้อมูลนี้ใช้เพื่อตรวจสอบสิทธิ์การโหวตเท่านั้น และจะไม่แสดงต่อสาธารณะ
            </p>
          </div>
        </section>

        {/* Step 2: Choose Option Cards (Figma 248:5780) */}
        <section className="flex flex-col gap-[24px]">
          <div className="flex items-center gap-[16px]">
            <div className="flex size-[44px] shrink-0 items-center justify-center rounded-full bg-[#2c3882] font-bold text-[20px] text-white">
              2
            </div>
            <div className="flex flex-col gap-[2px]">
              <h2 className="font-bold text-[22px] sm:text-[24px] leading-[1.6] tracking-[0.24px] text-[#1f2022]">
                เลือกแบบเสื้อที่คุณชอบ
              </h2>
              <p className="font-light text-[16px] sm:text-[18px] leading-[1.6] text-[#616161]">
                แตะที่การ์ดเพื่อเลือก เลือกได้ 1 แบบ
              </p>
            </div>
          </div>

          <div
            role="radiogroup"
            aria-label={poll.title}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[24px]"
          >
            {poll.options.map((opt, idx) => {
              const isSelected = selectedOptionId === opt.id;
              const showResults =
                (hasVoted || !poll.isOpen) && poll.showResultsPublic && opt.percentage !== null;

              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={!poll.isOpen || hasVoted || submitting}
                  onClick={() => setSelectedOptionId(opt.id)}
                  className={`group flex flex-col overflow-hidden rounded-[16px] bg-white text-left transition-all disabled:cursor-default ${
                    isSelected
                      ? 'border-[3px] border-[#c24a70] shadow-[0px_12px_32px_0px_#0f213b2e]'
                      : 'border border-[#e2e4ec] shadow-[0px_4px_16px_0px_#0f213b12] hover:border-[#e0678a]'
                  }`}
                >
                  {/* Option Image Area (Figma #fcf3ea 384x440) */}
                  <div className="relative aspect-[384/440] w-full overflow-hidden bg-[#fcf3ea]">
                    {opt.imageUrl ? (
                      <img
                        src={resolveMediaUrl(opt.imageUrl, '/assets/vote/shirt-1.png')}
                        alt={opt.label}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[18px] text-[#616161]">
                        แบบที่ {idx + 1}
                      </div>
                    )}

                    {/* Selected Top-Right Pink Checkmark Badge */}
                    {isSelected && (
                      <div className="absolute right-[16px] top-[16px] flex size-[44px] items-center justify-center rounded-full bg-[#c24a70] text-white shadow-md">
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="size-[22px]"
                          aria-hidden="true"
                        >
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      </div>
                    )}
                  </div>

                  {/* Option Body */}
                  <div className="flex flex-1 flex-col gap-[8px] px-[24px] pt-[20px] pb-[24px]">
                    <span className="font-bold text-[16px] leading-[1.6] text-[#2c3882]">
                      แบบที่ {idx + 1}
                    </span>
                    <span className="font-bold text-[20px] leading-[1.6] tracking-[0.1px] text-[#1f2022] transition-colors group-hover:text-[#e0678a]">
                      {opt.label}
                    </span>
                    {opt.description && (
                      <p className="flex-1 font-light text-[16px] leading-[1.6] text-[#616161]">
                        {opt.description}
                      </p>
                    )}

                    {/* Live Results Bar (shown after voting or when poll is closed) */}
                    {showResults && (
                      <div className="mt-2 flex flex-col gap-1.5">
                        <div className="flex items-center justify-between text-[14px] font-medium text-[#1f2022]">
                          <span>{(opt.voteCount ?? 0).toLocaleString('th-TH')} เสียง</span>
                          <span className="font-bold text-[#c24a70]">{opt.percentage}%</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[#eef0f5]">
                          <div
                            className="h-full rounded-full bg-[#c24a70] transition-all duration-500"
                            style={{ width: `${Math.min(100, opt.percentage ?? 0)}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Select Control Bar */}
                    <div
                      className={`mt-2 flex h-[48px] w-full items-center justify-center gap-[10px] rounded-[10px] border transition-colors ${
                        isSelected
                          ? 'border-[#c24a70] bg-[#c24a70] text-white'
                          : 'border-[#c9ccd8] bg-white text-[#1f2022] group-hover:border-[#e0678a]'
                      }`}
                    >
                      <span
                        className={`flex size-[20px] items-center justify-center rounded-full border-2 ${
                          isSelected ? 'border-white bg-white' : 'border-[#8f95a6]'
                        }`}
                      >
                        {isSelected && <span className="size-[8px] rounded-full bg-[#c24a70]" />}
                      </span>
                      <span className="font-medium text-[18px] leading-[1.6]">
                        {isSelected ? 'เลือกแล้ว' : 'เลือกแบบนี้'}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Error Alert */}
        {errorMessage && (
          <div
            role="alert"
            className="rounded-[12px] border border-[#f5c2cf] bg-[#fdf2f5] px-5 py-4 font-medium text-[16px] text-[#a62c52]"
          >
            {errorMessage}
          </div>
        )}

        {/* Submit Bar (Figma 248:5786) */}
        <section className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 rounded-[16px] border border-[#e2e4ec] bg-[#f9f9f9] px-6 sm:px-[32px] py-[24px]">
          <div className="flex flex-col gap-[4px]">
            <span className="font-light text-[16px] leading-[1.6] text-[#616161]">
              ตัวเลือกของคุณ
            </span>
            <span className="font-bold text-[22px] sm:text-[24px] leading-[1.6] tracking-[0.24px] text-[#1f2022]">
              {selectedOption
                ? `แบบที่ ${selectedOption.index + 1}  ${selectedOption.option.label}`
                : 'ยังไม่ได้เลือกตัวเลือก'}
            </span>
            <span className="font-light text-[15px] leading-[1.6] text-[#616161]">
              {hasVoted
                ? 'บันทึกคำตอบของคุณเรียบร้อยแล้ว'
                : 'กรุณาตรวจสอบข้อมูลก่อนกดส่งคำตอบ'}
            </span>
          </div>

          <button
            type="submit"
            disabled={!poll.isOpen || hasVoted || submitting}
            className="flex h-[60px] w-full sm:w-[260px] shrink-0 items-center justify-center rounded-[12px] bg-[#c24a70] font-bold text-[22px] leading-[1.6] tracking-[0.11px] text-white transition-colors hover:bg-[#e0678a] disabled:cursor-not-allowed disabled:bg-[#c9ccd8]"
          >
            {submitting ? 'กำลังส่งคำตอบ...' : hasVoted ? 'ส่งคำตอบแล้ว' : 'ส่งคำตอบ'}
          </button>
        </section>
      </form>
    </div>
  );
}
