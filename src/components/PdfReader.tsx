'use client';

export interface PdfReaderProps {
  url: string;
  fileName: string;
}

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000').replace(
  /\/$/,
  ''
);

/**
 * Use same-origin /uploads/... URL (proxied by next.config.ts to backend)
 * so the browser's native PDF viewer (Chrome PDF Viewer) embeds cleanly.
 */
function toSameOriginPdfUrl(rawUrl: string): string {
  if (rawUrl.startsWith(`${API_BASE_URL}/uploads/`)) {
    return rawUrl.slice(API_BASE_URL.length);
  }
  if (rawUrl.startsWith('http://localhost:4000/uploads/')) {
    return rawUrl.slice('http://localhost:4000'.length);
  }
  return rawUrl;
}

export function PdfReader({ url, fileName }: PdfReaderProps) {
  const pdfUrl = toSameOriginPdfUrl(url);

  return (
    <div className="flex flex-col overflow-hidden rounded-[14px] border border-[#e4e7ee] bg-[#faf9fd] shadow-[0_4px_16px_rgba(15,33,59,0.08)]">
      {/* Native Browser / Chrome PDF Viewer */}
      <iframe
        src={pdfUrl}
        title="เอกสารแนบ PDF"
        className="h-[780px] w-full border-0 bg-[#525659]"
        allowFullScreen
      />

      {/* Fallback Action Bar (helpful on mobile browsers) */}
      <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#e4e7ee] bg-white px-4 sm:px-6 py-3.5">
        <a
          href={pdfUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center rounded-full border border-[#d6d9e2] bg-white px-4 py-1.5 text-[14px] font-medium text-[#2c3882] transition-colors hover:border-[#e0678a] hover:text-[#e0678a]"
        >
          เปิดแท็บใหม่
        </a>
        <a
          href={pdfUrl}
          download={fileName}
          className="inline-flex items-center justify-center rounded-full bg-[#e0678a] px-5 py-1.5 font-bold text-[14px] text-white transition-colors hover:bg-[#c24a70]"
        >
          ดาวน์โหลด PDF
        </a>
      </div>
    </div>
  );
}
