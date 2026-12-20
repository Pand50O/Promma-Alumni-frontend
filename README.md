# Promma-Alumni-frontend

เว็บไซต์สมาคมศิษย์เก่าโรงเรียนพรหมานุสรณ์จังหวัดเพชรบุรี (Next.js 15 App Router + React 19 + Tailwind CSS v4)

## การรัน

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck
npm run build
```

ตั้งค่า URL ของ backend ด้วย `NEXT_PUBLIC_API_URL` (ดู `.env.local.example` ค่าเริ่มต้น `http://localhost:4000`)

## หน้าที่มี (Public)

| Route | ไฟล์ | รายละเอียด | API ที่เรียก |
| --- | --- | --- | --- |
| `/` | `src/app/page.tsx` | หน้าแรก: แบนเนอร์สไลด์, ข่าวเด่น + ข่าวรอง, ปฏิทินกิจกรรม (ข้อมูลชุดเดียวกับ `/calendar`: ข่าว + โหวต + วันสำคัญไทย) | `/api/banners`, `/api/featured-news`, `/api/news`, `/api/polls` |
| `/about` | `src/app/about/page.tsx` | ความเป็นมาของสมาคม (Figma `[F-07] About`, node `248:5601`) | `GET /api/pages/about` (ถ้าเรียกไม่ได้หรือยังไม่เคยบันทึก ใช้เนื้อหาใน `src/lib/aboutContent.ts`) |
| `/contacts` | `src/app/contacts/page.tsx` | ติดต่อเรา: แบนเนอร์, ข้อมูลสำนักงาน, ช่องทางติดตาม, แผนที่ (Figma node `262:2129`) | `GET /api/pages/contacts` (ถ้าเรียกไม่ได้หรือยังไม่เคยบันทึก ใช้ค่าใน `src/lib/contactContent.ts`; ยังไม่ใส่ลิงก์แผนที่จะแสดงภาพจำลอง `public/assets/contacts/map.webp`) |
| `/members` | `src/app/members/page.tsx` | คณะกรรมการบริหาร (Figma `[F-08] Member`, node `22:741`) | `/api/committee-members`, `GET /api/pages/members` (ภาพแบนเนอร์ ถ้ายังไม่เคยบันทึกใช้ `public/assets/members/hero.webp`) |
| `/news` | `src/app/news/page.tsx` | รายการข่าวสารทั้งหมด ค้นหาและกรองตามแท็ก | `/api/news`, `/api/tags` |
| `/news/[slug]` | `src/app/news/[slug]/page.tsx` | รายละเอียดข่าวสาร + แสดงและดาวน์โหลดไฟล์แนบ PDF | `/api/news/:idOrSlug` |
| `/vote` | `src/app/vote/page.tsx` | รายการกิจกรรมโหวตศิษย์เก่า | `/api/polls` |
| `/vote/[slug]` | `src/app/vote/[slug]/page.tsx` | หน้าโหวต 2 ขั้นตอน (ยืนยันตัวตน + เลือกแบบ, Figma `[F-06] Vote`, node `248:5733`) | `/api/polls/:idOrSlug`, `POST /api/polls/:id/vote` |

ระบบ popup ต้อนรับถูกถอดออกจาก frontend แล้ว (backend ยังมี `/api/popups` แต่หน้าเว็บไม่ได้เรียกใช้)

## หน้าที่มี (Admin)

ทุกเส้นทาง `/admin/*` (ยกเว้น `/admin/login`) ถูกป้องกันด้วย Server-side Middleware (`src/middleware.ts`) ที่ตรวจสอบ HttpOnly cookie `access_token` ผ่าน `GET /api/auth/me` ก่อน render หน้าเว็บ

| Route | ไฟล์ | รายละเอียด | API ที่เรียก |
| --- | --- | --- | --- |
| `/admin/login` | `src/app/admin/login/page.tsx` | เข้าสู่ระบบผู้ดูแล (Figma `194:1285`) | `POST /api/auth/login` |
| `/admin` | `src/app/admin/page.tsx` | จัดการหน้าแรก: แบนเนอร์, คลังรูปภาพ, ข่าวเด่น/ข่าวรอง (Figma `241:1633`) | `/api/banners`, `/api/media`, `/api/uploads`, `/api/featured-news` |
| `/admin/about` | `src/app/admin/about/page.tsx` | จัดการหน้าเกี่ยวกับสมาคม: แบนเนอร์และช่วงเวลาความเป็นมา (Figma `334:2485`), ฟอร์มอยู่ที่ `src/components/admin/AboutEventForm.tsx` | `GET`/`PATCH /api/pages/about`, `POST /api/uploads/image` |
| `/admin/contacts` | `src/app/admin/contacts/page.tsx` | จัดการข้อมูลติดต่อ: แบนเนอร์, ที่อยู่/โทรศัพท์/อีเมล, ช่องทางติดตาม, แผนที่ (Figma `379:3083`) ส่วนหัวและการ์ดแบนเนอร์ใช้ร่วมกับ `/admin/about` ที่ `src/components/admin/PageEditor.tsx` ข้อมูลแสดงที่ `/contacts` และ `Footer` (โทรสารบันทึกได้แต่ยังไม่มีที่แสดงในดีไซน์) | `GET`/`PATCH /api/pages/contacts`, `POST /api/uploads/image` |
| `/admin/committee` | `src/app/admin/committee/page.tsx` | จัดการคณะกรรมการ (Figma `316:2150`): เพิ่ม/แก้ไข/ลบ และลากเรียงลำดับในกลุ่ม บันทึกทันที เพิ่มได้จากปุ่มมุมขวาบนปุ่มเดียว (Figma มีการ์ดเพิ่มในกลุ่มด้วย แต่เอาออก) โมดัลอยู่ที่ `src/components/admin/MemberModals.tsx` (Figma `317:2444`, `318:2449`, `319:2478`) คำกล่าวของประธานเก็บในช่อง `bio` (หน้า `/members` ยังไม่แสดง) **ยังไม่มี backend รองรับ:** หลายวาระ, ย้ายลำดับกลุ่ม | `GET`/`POST`/`PATCH`/`DELETE /api/committee-members`, `GET`/`PATCH /api/pages/members`, `POST /api/uploads/image` |
| `/admin/news` | `src/app/admin/news/page.tsx` | รายการข่าวสารทั้งหมด (ค้นหา/กรองสถานะ/ลบ, Figma `297:5212`); จอแคบกว่า 1280px แสดงแต่ละข่าวเป็นการ์ดแทนแถวตาราง | `/api/news`, `/api/tags` |
| `/admin/news/new` | `src/app/admin/news/new/page.tsx` | สร้างข่าวสารใหม่ + อัปโหลดรูปปก/ไฟล์แนบ PDF | `POST /api/news`, `/api/uploads` |
| `/admin/news/[id]` | `src/app/admin/news/[id]/page.tsx` | แก้ไขข่าวสารตาม ID | `GET/PATCH /api/news/:id`, `/api/uploads` |

## โครงสร้างหลัก (`src/`)

- `src/middleware.ts` — ตรวจสิทธิ์ `ADMIN` ฝั่งเซิร์ฟเวอร์ก่อนเข้า `/admin/*`
- `src/lib/`
  - `api.ts` — API หน้าแรก & คณะกรรมการ + ข้อมูล fallback
  - `committee.ts` — วาระ, ตำแหน่ง และการจัดกลุ่มกรรมการ (ใช้ทั้ง `/members` และ `/admin/committee`)
  - `newsApi.ts` — API ข่าวสารฝั่ง Public + helper แปลงวันที่ไทย
  - `voteApi.ts` — API โหวตฝั่ง Public + ข้อมูลตัวอย่างตาม Figma
  - `adminApi.ts` — API ฝั่ง Admin ทั้งหมด (`credentials: 'include'`)
- `src/components/`
  - `Header.tsx`, `Footer.tsx` — ใช้ทุกหน้า Public (`Footer` ดึงข้อมูลติดต่อจาก `GET /api/pages/contacts` และมีค่าตั้งต้นเมื่อเรียกไม่ได้) — `Header` ใช้ปุ่ม burger เมื่อจอแคบกว่า 1280px (ชื่อโรงเรียนตัดบรรทัดได้บนจอแคบ) และลดระยะห่างเมนูช่วง 1280–1439px
  - `HeroBanner.tsx`, `NewsSection.tsx`, `ActivityCalendarSection.tsx` — หน้าแรก
  - `CalendarPageClient.tsx` (หน้า `/calendar`), `CalendarEventChip.tsx` — ปฏิทินกิจกรรม; ข้อมูลสร้างจาก `src/lib/calendarItems.ts` (สีของข่าวมาจากสีแท็กแรกของข่าว, โหวตสีชมพู, วันสำคัญไทยสีส้ม)
  - `CommitteeCards.tsx` (`PresidentCard`, `MemberGrid`) — หน้า `/members`
  - `VotePollClient.tsx` — ฟอร์มและระบบโหวตหน้า `/vote/[slug]`
- `src/components/admin/`
  - `AdminSidebar.tsx` — แถบเมนูด้านซ้ายของระบบ Admin (Figma `241:1597`) จอกว้างต่ำกว่า 1024px จะเป็นแถบบนพร้อมปุ่ม burger (หัวข้อของแต่ละหน้าจึง sticky เฉพาะจอตั้งแต่ 1024px)
  - `NewsEditorForm.tsx` — ฟอร์มสร้าง/แก้ไขข่าวสาร
  - `DeleteNewsModal.tsx` — โมดัลยืนยันการลบข่าวสาร
  - `MemberModals.tsx` — โมดัลเพิ่ม/แก้ไข และยืนยันการลบกรรมการ

## หมายเหตุหน้า `/members`

- จัดกลุ่มตาม `position`: ขึ้นต้นด้วย "ประธาน" เป็นการ์ดใหญ่, "กรรมการ" อยู่กลุ่มล่าง, ขึ้นต้นด้วย "ที่ปรึกษา" อยู่ส่วนที่ปรึกษาสมาคม (แสดงเมื่อมีข้อมูล), ตำแหน่งอื่นเป็นผู้บริหาร
- วาระ (`2567 – 2569`) กำหนดไว้ใน `src/lib/committee.ts`
- รูปอยู่ใน `public/assets/members/` แปลงเป็น WebP จากต้นฉบับที่ `D:\PROMMA-WEBAPP\DISIGN\IMAGE\AI-GENERATED` (รูปบุคคลกว้าง 800px)
- ข้อมูลใน database (seed ของ backend) ชี้มาที่รูปในโฟลเดอร์นี้ ห้ามเปลี่ยนชื่อไฟล์โดยไม่แก้ seed
- `member-9.webp` ใช้กับนายกิตติพัฒน์ (ใน Figma ใช้รูปซ้ำกับนายธนากร)

## หมายเหตุหน้า `/about`

- เนื้อหาแก้ได้ที่ `/admin/about` ค่าตั้งต้น 4 ช่วงปีอยู่ใน `src/lib/aboutContent.ts`
- รูปอยู่ใน `public/assets/about/` แปลงเป็น WebP จากรูปใน Figma
