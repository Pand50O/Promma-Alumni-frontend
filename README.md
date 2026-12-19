# Promma-Alumni-frontend

เว็บไซต์สมาคมศิษย์เก่าโรงเรียนพรหมานุสรณ์จังหวัดเพชรบุรี (Next.js App Router + React + Tailwind CSS v4)

## การรัน

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck
```

ตั้งค่า URL ของ backend ด้วย `NEXT_PUBLIC_API_URL` (ดู `.env.local.example` ค่าเริ่มต้น `http://localhost:4000`)

## หน้าที่มี

| Route | ไฟล์ | รายละเอียด | API ที่เรียก |
| --- | --- | --- | --- |
| `/` | `src/app/page.tsx` | หน้าแรก: popup, แบนเนอร์, ข่าวเด่น, ปฏิทิน | `/api/popups`, `/api/banners`, `/api/featured-news` |
| `/about` | `src/app/about/page.tsx` | ความเป็นมาของสมาคม (Figma `[F-07] About`, node `248:5601`) | ไม่มี (เนื้อหาคงที่) |
| `/members` | `src/app/members/page.tsx` | คณะกรรมการบริหาร (Figma `[F-08] Member`, node `22:741`) | `/api/committee-members` |

ฟังก์ชันเรียก API อยู่ใน `src/lib/api.ts` และใช้ข้อมูล fallback เมื่อ API ใช้ไม่ได้หรือไม่มีข้อมูล

## Component

| ไฟล์ | ใช้ที่ |
| --- | --- |
| `Header.tsx`, `Footer.tsx` | ทุกหน้า |
| `HeroBanner.tsx`, `NewsSection.tsx`, `ActivityCalendarSection.tsx`, `WelcomePopup.tsx` | หน้าแรก |
| `CommitteeCards.tsx` (`PresidentCard`, `MemberGrid`) | `/members` |

## หมายเหตุหน้า `/members`

- จัดกลุ่มตาม `position`: ขึ้นต้นด้วย "ประธาน" เป็นการ์ดใหญ่, "กรรมการ" อยู่กลุ่มล่าง, ตำแหน่งอื่นเป็นผู้บริหาร
- วาระ (`2567 – 2569`) กำหนดไว้ในไฟล์หน้า
- รูปอยู่ใน `public/assets/members/` แปลงเป็น WebP จากต้นฉบับที่ `D:\PROMMA-WEBAPP\DISIGN\IMAGE\AI-GENERATED` (รูปบุคคลกว้าง 800px)
- ข้อมูลใน database (seed ของ backend) ชี้มาที่รูปในโฟลเดอร์นี้ ห้ามเปลี่ยนชื่อไฟล์โดยไม่แก้ seed
- `member-9.webp` ใช้กับนายกิตติพัฒน์ (ใน Figma ใช้รูปซ้ำกับนายธนากร)

## หมายเหตุหน้า `/about`

- เนื้อหาประวัติ 4 ช่วงปีอยู่ในค่าคงที่ `HISTORY` ในไฟล์หน้า เพราะ backend ยังไม่มี `/api/pages/about` (มีแค่ใน docs ของ backend)
- รูปอยู่ใน `public/assets/about/` แปลงเป็น WebP จากรูปใน Figma
