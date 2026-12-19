import Link from 'next/link';

const FOOTER_LINKS = [
  { label: 'หน้าแรก', href: '/' },
  { label: 'เกี่ยวกับสมาคม', href: '/about' },
  { label: 'เกี่ยวกับสมาชิก', href: '/members' },
  { label: 'ข่าวสาร', href: '/news' },
  { label: 'ปฏิทินกิจกรรม', href: '/calendar' },
  { label: 'ติดต่อ', href: '/contacts' },
];

export function Footer() {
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
              <div className="font-bold text-[20px] leading-[1.6] tracking-[0.1px] text-white">
                <p className="mb-0">สมาคมศิษย์เก่า</p>
                <p>โรงเรียนพรหมานุสรณ์จังหวัดเพชรบุรี</p>
              </div>
            </div>
            <p className="font-light text-[18px] lg:text-[20px] leading-[1.6] text-white">
              278 ถนนบันไดอิฐ ตำบลคลองกระแชง
            </p>
            <p className="font-light text-[18px] lg:text-[20px] leading-[1.6] text-white">
              อำเภอเมืองเพชรบุรี จังหวัดเพชรบุรี 76000
            </p>
            <p className="font-light text-[18px] lg:text-[20px] leading-[1.6] text-white">
              โทร. 032-425-070
            </p>
            <p className="font-light text-[18px] lg:text-[20px] leading-[1.6] text-white">
              อีเมล info@promma.ac.th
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
            <div className="flex items-center gap-[25px]">
              <a
                href="#line"
                aria-label="LINE สมาคมศิษย์เก่าโรงเรียนพรหมานุสรณ์"
                className="inline-flex transition-transform hover:scale-105"
              >
                <img
                  src="/assets/icon-line.svg"
                  alt="LINE"
                  width={50}
                  height={50}
                  className="h-[50px] w-[50px] shrink-0"
                />
              </a>
              <a
                href="#facebook"
                aria-label="Facebook สมาคมศิษย์เก่าโรงเรียนพรหมานุสรณ์"
                className="inline-flex transition-transform hover:scale-105"
              >
                <img
                  src="/assets/icon-facebook.svg"
                  alt="Facebook"
                  width={52}
                  height={52}
                  className="h-[52px] w-[52px] shrink-0"
                />
              </a>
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
