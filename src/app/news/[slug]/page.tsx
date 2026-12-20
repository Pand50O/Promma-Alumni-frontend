import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { PdfReader } from '@/components/PdfReader';
import {
  fetchPublicNewsDetail,
  formatThaiShortDate,
  resolveMediaUrl,
} from '@/lib/newsApi';

export const dynamic = 'force-dynamic';

interface NewsDetailPageProps {
  params: Promise<{ slug: string }>;
}

export default async function PublicNewsDetailPage({ params }: NewsDetailPageProps) {
  const { slug } = await params;
  const article = await fetchPublicNewsDetail(slug);

  if (!article) {
    notFound();
  }

  const primaryTag = article.tags?.[0];
  const pdfAttachments = (article.attachments ?? []).filter((a) => a.fileType === 'PDF');
  const galleryAttachments = (article.attachments ?? []).filter((a) => a.fileType === 'IMAGE');

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Header />

      {/* Hero Banner with Centered Article Title & Meta (Figma 320:10989) */}
      <div className="relative flex min-h-[260px] sm:min-h-[340px] lg:min-h-[420px] w-full items-center justify-center overflow-hidden bg-[#10213b] px-5 py-12">
        <img
          src="/assets/login-banner.png"
          alt={article.title}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'linear-gradient(180deg, rgba(16, 33, 59, 0.55) 0%, rgba(16, 33, 59, 0.82) 100%)',
          }}
        />
        <div className="relative z-10 mx-auto flex max-w-[1100px] flex-col items-center gap-4 text-center">
          <h1 className="font-bold text-[26px] sm:text-[36px] lg:text-[44px] leading-[1.3] text-white drop-shadow">
            {article.title}
          </h1>
          <div className="flex flex-wrap items-center justify-center gap-4">
            {primaryTag && (
              <span
                className="inline-flex items-center rounded-[4px] border-2 bg-white/10 px-3 py-0.5 text-[15px] font-bold backdrop-blur-xs"
                style={{ borderColor: primaryTag.color, color: '#ffffff' }}
              >
                {primaryTag.name}
              </span>
            )}
            <time className="font-medium text-[17px] text-white/90">
              {formatThaiShortDate(article.publishedAt ?? article.createdAt)}
            </time>
          </div>
        </div>
      </div>

      {/* Breadcrumb */}
      <div className="mx-auto w-full max-w-[1386px] px-5 sm:px-8 pt-8">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-[16px] text-[#616161]">
          <Link href="/" className="hover:text-[#e0678a]">
            หน้าแรก
          </Link>
          <span>›</span>
          <Link href="/news" className="hover:text-[#e0678a]">
            ข่าวสาร
          </Link>
          <span>›</span>
          <span className="truncate font-medium text-[#1f2022] max-w-[560px]">
            {article.title}
          </span>
        </nav>
      </div>

      {/* Main Article Body */}
      <main className="mx-auto flex w-full max-w-[1386px] flex-1 flex-col gap-8 px-5 sm:px-8 pt-8 pb-[88px]">
        {/* Cover Image */}
        {article.coverImageUrl && (
          <div className="aspect-[1386/655] w-full overflow-hidden rounded-[12px] bg-[#f3f4f6]">
            <img
              src={resolveMediaUrl(article.coverImageUrl)}
              alt={article.title}
              className="h-full w-full object-cover"
            />
          </div>
        )}

        {/* Rich HTML Content from news.body */}
        <article
          className="text-[18px] leading-[1.85] text-[#1f2022] [&_h1]:mt-8 [&_h1]:mb-3 [&_h1]:text-[30px] [&_h1]:font-bold [&_h1]:text-[#1f2022] [&_h2]:mt-8 [&_h2]:mb-3 [&_h2]:text-[26px] [&_h2]:font-bold [&_h2]:text-[#1f2022] [&_h3]:mt-6 [&_h3]:mb-2 [&_h3]:text-[22px] [&_h3]:font-bold [&_h3]:text-[#1f2022] [&_p]:mb-4 [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:mb-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_a]:text-[#2c3882] [&_a]:underline hover:[&_a]:text-[#e0678a] [&_img]:my-6 [&_img]:max-w-full [&_img]:rounded-[10px]"
          dangerouslySetInnerHTML={{ __html: article.body }}
        />

        {/* Embedded PDF Reader (react-pdf) + Download Button */}
        {pdfAttachments.length > 0 && (
          <section className="mt-4 flex flex-col gap-6">
            {pdfAttachments.map((pdf) => {
              const pdfUrl = resolveMediaUrl(pdf.fileUrl);
              return <PdfReader key={pdf.id} url={pdfUrl} fileName={pdf.fileName} />;
            })}
          </section>
        )}

        {/* Extra Gallery Images */}
        {galleryAttachments.length > 0 && (
          <section className="mt-4">
            <h2 className="mb-4 font-bold text-[24px] text-[#1f2022]">ภาพบรรยากาศเพิ่มเติม</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {galleryAttachments.map((img) => (
                <div
                  key={img.id}
                  className="aspect-[16/10] overflow-hidden rounded-[10px] bg-[#f3f4f6]"
                >
                  <img
                    src={resolveMediaUrl(img.fileUrl)}
                    alt={img.fileName}
                    className="h-full w-full object-cover"
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Back to News List */}
        <div className="mt-6 border-t border-[#e4e7ee] pt-6">
          <Link
            href="/news"
            className="inline-flex items-center gap-2 font-bold text-[16px] text-[#2c3882] hover:text-[#e0678a]"
          >
            <span>← กลับไปหน้าข่าวสารทั้งหมด</span>
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
