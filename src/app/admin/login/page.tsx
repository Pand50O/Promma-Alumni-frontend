'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { adminApi } from '@/lib/adminApi';

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [forgotNotice, setForgotNotice] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);

    if (!username.trim() || !password) {
      setErrorMessage('กรุณากรอกชื่อผู้ใช้และรหัสผ่าน');
      return;
    }

    setSubmitting(true);
    try {
      const { user } = await adminApi.login(username.trim(), password);
      if (user.role !== 'ADMIN') {
        await adminApi.logout().catch(() => undefined);
        setErrorMessage('บัญชีนี้ไม่มีสิทธิ์ผู้ดูแลระบบ');
        return;
      }
      router.push('/admin');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />

      {/* School Building Hero Banner (327px) */}
      <div className="relative h-[200px] sm:h-[260px] lg:h-[327px] w-full overflow-hidden bg-[#10213b]">
        <img
          src="/assets/login-banner.png"
          alt="อาคารโรงเรียนพรหมานุสรณ์จังหวัดเพชรบุรี"
          className="h-full w-full object-cover"
        />
      </div>

      {/* Login Section (#F9F9F9) */}
      <main className="flex flex-1 flex-col items-center gap-[28px] bg-[#f9f9f9] px-4 pt-[56px] sm:pt-[72px] pb-[80px]">
        <div className="w-full max-w-[520px] rounded-[16px] border border-[#e2e4ec] bg-white px-6 sm:px-[40px] pt-[44px] pb-[40px] shadow-[0px_8px_32px_0px_rgba(31,32,34,0.08)]">
          {/* Heading Group */}
          <div className="mb-[28px] flex flex-col items-center gap-[12px] text-center">
            <h1 className="font-bold text-[28px] sm:text-[32px] leading-[1.6] tracking-[0.48px] text-[#1f2022]">
              เข้าสู่ระบบผู้ดูแล
            </h1>
            <p className="font-light text-[16px] sm:text-[18px] leading-[1.6] text-[#616161]">
              กรุณาเข้าสู่ระบบด้วยบัญชีผู้ดูแล เพื่อจัดการข้อมูลของสมาคมศิษย์เก่า
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-[24px]">
            <div className="flex flex-col gap-[20px]">
              {/* Username Field */}
              <div className="flex flex-col gap-[8px]">
                <label
                  htmlFor="admin-username"
                  className="flex items-center gap-[4px] font-medium text-[18px] leading-[1.6] text-[#1f2022]"
                >
                  <span>ชื่อผู้ใช้</span>
                  <span className="text-[#c24a70]">*</span>
                </label>
                <input
                  id="admin-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="กรอกชื่อผู้ใช้"
                  className="h-[56px] w-full rounded-[10px] border border-[#c9ccd8] bg-white px-[16px] font-light text-[18px] text-[#1f2022] placeholder:text-[#616161] focus:border-[#2c3882] focus:outline-none focus:ring-2 focus:ring-[#2c3882]/15"
                />
              </div>

              {/* Password Field */}
              <div className="flex flex-col gap-[8px]">
                <label
                  htmlFor="admin-password"
                  className="flex items-center gap-[4px] font-medium text-[18px] leading-[1.6] text-[#1f2022]"
                >
                  <span>รหัสผ่าน</span>
                  <span className="text-[#c24a70]">*</span>
                </label>
                <input
                  id="admin-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="กรอกรหัสผ่าน"
                  className="h-[56px] w-full rounded-[10px] border border-[#c9ccd8] bg-white px-[16px] font-light text-[18px] text-[#1f2022] placeholder:text-[#616161] focus:border-[#2c3882] focus:outline-none focus:ring-2 focus:ring-[#2c3882]/15"
                />
              </div>
            </div>

            {/* Error Alert */}
            {errorMessage && (
              <div
                role="alert"
                className="rounded-[10px] border border-[#f5c2cf] bg-[#fff3f6] px-4 py-3 text-[15px] font-medium text-[#b4234e]"
              >
                {errorMessage}
              </div>
            )}

            {/* Options Row */}
            <div className="flex items-center justify-between gap-4">
              <label className="flex items-center gap-[10px] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-[20px] w-[20px] rounded-[5px] border-[1.5px] border-[#c9ccd8] accent-[#c24a70] cursor-pointer"
                />
                <span className="font-light text-[16px] sm:text-[18px] leading-[1.6] text-[#1f2022]">
                  จดจำการเข้าสู่ระบบ
                </span>
              </label>

              <button
                type="button"
                onClick={() => setForgotNotice((prev) => !prev)}
                className="font-medium text-[16px] sm:text-[18px] leading-[1.6] text-[#c24a70] transition-colors hover:text-[#e0678a] cursor-pointer"
              >
                ลืมรหัสผ่าน?
              </button>
            </div>

            {forgotNotice && (
              <p className="rounded-[10px] bg-[#f6f7fb] px-4 py-2.5 text-[14px] text-[#464646]">
                กรุณาติดต่อผู้ดูแลระบบหลักของสมาคมฯ เพื่อรีเซ็ตรหัสผ่าน
              </p>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={submitting}
              className="flex h-[52px] w-full items-center justify-center rounded-[10px] bg-[#c24a70] px-[16px] font-bold text-[18px] text-white transition-colors hover:bg-[#e0678a] disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
            </button>
          </form>

          {/* Divider */}
          <div className="my-[28px] h-px w-full bg-[#e2e4ec]" />

          {/* Security Note */}
          <div className="flex items-center justify-center gap-[8px]">
            <img
              src="/assets/icon-shield-check.svg"
              alt=""
              width={18}
              height={18}
              className="h-[18px] w-[18px] shrink-0"
            />
            <p className="font-light text-[16px] sm:text-[18px] leading-[1.6] text-[#616161]">
              สำหรับผู้ดูแลระบบที่ได้รับอนุญาตเท่านั้น
            </p>
          </div>
        </div>

        {/* Back to Home Link */}
        <Link
          href="/"
          className="inline-flex items-center gap-[8px] font-medium text-[18px] leading-[1.6] text-[#2c3882] transition-colors hover:text-[#e0678a]"
        >
          <img
            src="/assets/icon-arrow-left.svg"
            alt=""
            width={18}
            height={18}
            className="h-[18px] w-[18px] shrink-0"
          />
          <span>กลับสู่หน้าหลัก</span>
        </Link>
      </main>

      <Footer />
    </div>
  );
}
