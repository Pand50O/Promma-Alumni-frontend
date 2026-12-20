import type { Metadata } from 'next';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { fetchContactPage, resolveMediaUrl } from '@/lib/api';
import { channelHref, PUBLIC_FALLBACK_CONTACT } from '@/lib/contactContent';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'ติดต่อเรา | สมาคมศิษย์เก่าโรงเรียนพรหมานุสรณ์จังหวัดเพชรบุรี',
};

const CHANNEL_ICONS: Record<string, string> = {
  facebook: '/assets/contacts/facebook.svg',
  line: '/assets/contacts/line.svg',
};

const LABEL_CLASS = 'text-[16px] font-medium leading-[1.6] text-[#c24a70]';
const VALUE_CLASS = 'break-words text-[20px] font-bold text-[#1f2022]';

export default async function ContactsPage() {
  const contact = (await fetchContactPage()) ?? PUBLIC_FALLBACK_CONTACT;
  const channels = contact.channels.filter((channel) => channel.enabled);
  // ดีไซน์แยกชื่อเป็น 2 บรรทัด: ชื่อสมาคม และชื่อโรงเรียน
  const [association, ...school] = contact.name.split(/(?=โรงเรียน)/);

  const details = [
    {
      icon: 'phone',
      label: 'โทรศัพท์',
      value: contact.phone,
      href: `tel:${contact.phone.replace(/[^\d+]/g, '')}`,
    },
    { icon: 'email', label: 'อีเมล', value: contact.email, href: `mailto:${contact.email}` },
    { icon: 'clock', label: 'เวลาทำการ', value: contact.hours },
  ].filter((item) => item.value);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />
      <main className="flex-1 pb-[64px] lg:pb-[96px]">
        <img
          src={resolveMediaUrl(contact.bannerImageUrl)}
          alt="อาคารเรียนโรงเรียนพรหมานุสรณ์จังหวัดเพชรบุรี"
          width={1920}
          height={327}
          className="h-[200px] w-full object-cover md:h-[260px] xl:h-[327px]"
        />

        <div className="mx-auto mt-[48px] w-full max-w-[1638px] px-6">
          <h1 className="text-[34px] font-bold leading-[1.2] tracking-[0.02em] text-[#1f2022] lg:text-[48px]">
            ติดต่อเรา
          </h1>
        </div>

        <div className="mx-auto mt-[36px] grid w-full max-w-[1608px] grid-cols-1 gap-[28px] px-6 lg:grid-cols-[minmax(0,564fr)_minmax(0,968fr)]">
          <section className="flex flex-col gap-[18px] rounded-[18px] border border-[#e2e4ec] p-[24px] xl:p-[34px]">
            <div className="flex flex-col gap-[8px] leading-[1.6]">
              <h2 className="text-[26px] font-bold tracking-[0.015em] text-[#1f2022] xl:text-[32px]">
                สำนักงาน{association}
              </h2>
              {school.length > 0 && (
                <p className="text-[20px] font-bold tracking-[0.01em] text-[#1f2022] xl:text-[24px]">
                  {school.join('')}
                </p>
              )}
              <p className="text-[18px] font-medium text-[#464646] xl:text-[20px]">
                {contact.address}
              </p>
            </div>

            <div className="h-px bg-[#e2e4ec]" />

            {details.map((item) => (
              <div key={item.icon} className="flex items-center gap-[14px]">
                <span className="flex size-[42px] shrink-0 items-center justify-center rounded-full bg-[#f9ebf2]">
                  <img src={`/assets/contacts/${item.icon}.svg`} alt="" width={21} height={21} />
                </span>
                <div className="flex min-w-0 flex-col gap-[2px]">
                  <p className={LABEL_CLASS}>{item.label}</p>
                  {item.href ? (
                    <a href={item.href} className={`${VALUE_CLASS} hover:text-[#c24a70]`}>
                      {item.value}
                    </a>
                  ) : (
                    <p className={VALUE_CLASS}>{item.value}</p>
                  )}
                </div>
              </div>
            ))}

            {channels.length > 0 && (
              <div className="flex flex-col gap-[3px]">
                <p className={LABEL_CLASS}>ช่องทางติดตาม</p>
                {channels.map((channel) => {
                  const icon = CHANNEL_ICONS[channel.id];
                  const external = !channel.url.startsWith('#');
                  return (
                    <a
                      key={channel.id}
                      href={channelHref(channel.url)}
                      target={external ? '_blank' : undefined}
                      rel={external ? 'noreferrer' : undefined}
                      className="flex min-h-[33px] items-center gap-[12px] hover:text-[#c24a70]"
                    >
                      {icon ? (
                        <img src={icon} alt="" width={25} height={25} className="shrink-0" />
                      ) : (
                        // ช่องทางที่ยังไม่มีไอคอน
                        <span className="size-[25px] shrink-0 rounded-full bg-[#f9ebf2]" />
                      )}
                      <span className={`${VALUE_CLASS} min-w-0 text-inherit`}>{channel.name}</span>
                    </a>
                  );
                })}
              </div>
            )}
          </section>

          <section className="flex flex-col overflow-hidden rounded-[18px] border border-[#e6e8ef] bg-white lg:min-h-[644px]">
            <div className="relative h-[280px] sm:h-[400px] lg:h-auto lg:flex-1">
              {contact.mapEmbedUrl ? (
                <iframe
                  src={contact.mapEmbedUrl}
                  title="แผนที่สำนักงานสมาคม"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="absolute inset-0 size-full"
                />
              ) : (
                <img
                  src="/assets/contacts/map.webp"
                  alt="ภาพแผนที่จำลอง"
                  className="absolute inset-0 size-full object-cover"
                />
              )}
            </div>
            <h2 className="px-[28px] py-[22px] text-[20px] font-bold leading-[1.6] tracking-[0.01em] text-[#1f2022] lg:h-[112px] lg:text-[24px]">
              แผนที่สำนักงานสมาคม
            </h2>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
