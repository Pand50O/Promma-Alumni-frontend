'use client';

import { Color } from '@tiptap/extension-color';
import Image from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import TextAlign from '@tiptap/extension-text-align';
import { TextStyle } from '@tiptap/extension-text-style';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { useEffect, useRef, useState } from 'react';

const TEXT_COLOR_PRESETS = [
  { label: 'สีดำ (ค่าเริ่มต้น)', value: '#1f2022' },
  { label: 'สีเทา', value: '#616161' },
  { label: 'สีกรมท่า', value: '#2c3882' },
  { label: 'สีชมพูสมาคม', value: '#e0678a' },
  { label: 'สีชมพูเข้ม', value: '#c24a70' },
  { label: 'สีแดง', value: '#dc2626' },
  { label: 'สีส้ม', value: '#ea580c' },
  { label: 'สีเขียว', value: '#16a34a' },
  { label: 'สีน้ำเงิน', value: '#2563eb' },
];

export interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  onUploadImage: (file: File) => Promise<{ url: string; alt: string }>;
  placeholder?: string;
}

export function RichTextEditor({
  value,
  onChange,
  onUploadImage,
  placeholder = 'เริ่มเขียนเนื้อหาข่าวที่นี่...',
}: RichTextEditorProps) {
  const inlineImageInputRef = useRef<HTMLInputElement>(null);
  const [showColorMenu, setShowColorMenu] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: {
          openOnClick: false,
          autolink: true,
          HTMLAttributes: {
            rel: 'noopener noreferrer nofollow',
            target: '_blank',
          },
        },
      }),
      TextStyle,
      Color,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      Image.configure({
        HTMLAttributes: {
          class: 'my-4 max-w-full rounded-[8px]',
        },
      }),
      Placeholder.configure({
        placeholder,
      }),
    ],
    content: value,
    editorProps: {
      attributes: {
        class:
          'min-h-[380px] px-6 py-5 text-[16px] leading-[1.8] text-[#1f2022] focus:outline-none [&_h1]:mt-5 [&_h1]:mb-2.5 [&_h1]:text-[26px] [&_h1]:font-bold [&_h1]:text-[#1f2022] [&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:text-[22px] [&_h2]:font-bold [&_h2]:text-[#1f2022] [&_h3]:mt-3 [&_h3]:mb-1.5 [&_h3]:text-[18px] [&_h3]:font-bold [&_h3]:text-[#1f2022] [&_p]:mb-3 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_a]:text-[#2c3882] [&_a]:underline [&_blockquote]:border-l-4 [&_blockquote]:border-[#e2e4ec] [&_blockquote]:pl-4 [&_blockquote]:text-[#616161]',
      },
    },
    onUpdate: ({ editor: ed }) => {
      onChange(ed.getHTML());
    },
  });

  // Sync external loaded HTML (e.g. when edit page finishes fetching record)
  useEffect(() => {
    if (!editor) return;
    if (value !== editor.getHTML()) {
      editor.commands.setContent(value || '', { emitUpdate: false });
    }
  }, [editor, value]);

  async function handleImageFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editor) return;

    setUploadingImage(true);
    try {
      const { url, alt } = await onUploadImage(file);
      editor.chain().focus().setImage({ src: url, alt }).run();
    } finally {
      setUploadingImage(false);
    }
  }

  function handleSetLink() {
    if (!editor) return;
    const previousUrl = (editor.getAttributes('link').href as string | undefined) ?? '';
    const url = window.prompt('กรอกลิงก์ URL (เว้นว่างเพื่อลบลิงก์)', previousUrl);
    if (url === null) return;
    const trimmed = url.trim();
    if (!trimmed) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: trimmed }).run();
  }

  const currentHeadingValue = editor?.isActive('heading', { level: 1 })
    ? 'H1'
    : editor?.isActive('heading', { level: 2 })
    ? 'H2'
    : editor?.isActive('heading', { level: 3 })
    ? 'H3'
    : 'P';

  const activeColor =
    (editor?.getAttributes('textStyle').color as string | undefined) ?? '#1f2022';

  function btnClass(active: boolean) {
    return `rounded px-2.5 py-1 text-[14px] transition-colors cursor-pointer ${
      active
        ? 'bg-[#e6e9f5] font-bold text-[#2c3882]'
        : 'text-[#1f2022] hover:bg-white hover:shadow-xs'
    }`;
  }

  return (
    <div className="flex flex-col">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[#e2e4ec] bg-[#fafbfc] px-4 py-2.5">
        <button
          type="button"
          title="ย้อนกลับ"
          disabled={!editor?.can().undo()}
          onClick={() => editor?.chain().focus().undo().run()}
          className="rounded px-2.5 py-1 text-[14px] font-medium text-[#464646] hover:bg-white hover:shadow-xs disabled:opacity-35 cursor-pointer"
        >
          ↶
        </button>
        <button
          type="button"
          title="ทำซ้ำ"
          disabled={!editor?.can().redo()}
          onClick={() => editor?.chain().focus().redo().run()}
          className="rounded px-2.5 py-1 text-[14px] font-medium text-[#464646] hover:bg-white hover:shadow-xs disabled:opacity-35 cursor-pointer"
        >
          ↷
        </button>

        <span className="mx-1 h-5 w-px bg-[#e2e4ec]" />

        {/* Heading / Block Selector */}
        <select
          aria-label="รูปแบบข้อความ"
          value={currentHeadingValue}
          onChange={(e) => {
            if (!editor) return;
            const val = e.target.value;
            if (val === 'P') {
              editor.chain().focus().setParagraph().run();
            } else if (val === 'H1') {
              editor.chain().focus().setHeading({ level: 1 }).run();
            } else if (val === 'H2') {
              editor.chain().focus().setHeading({ level: 2 }).run();
            } else if (val === 'H3') {
              editor.chain().focus().setHeading({ level: 3 }).run();
            }
          }}
          className="h-[32px] rounded-md border border-[#d6d9e2] bg-white px-2 text-[13px] font-medium text-[#1f2022]"
        >
          <option value="P">ย่อหน้า</option>
          <option value="H1">หัวข้อใหญ่สุด (H1)</option>
          <option value="H2">หัวข้อใหญ่ (H2)</option>
          <option value="H3">หัวข้อย่อย (H3)</option>
        </select>

        <span className="mx-1 h-5 w-px bg-[#e2e4ec]" />

        {/* Marks */}
        <button
          type="button"
          title="ตัวหนา"
          onClick={() => editor?.chain().focus().toggleBold().run()}
          className={`${btnClass(Boolean(editor?.isActive('bold')))} font-bold`}
        >
          B
        </button>
        <button
          type="button"
          title="ตัวเอียง"
          onClick={() => editor?.chain().focus().toggleItalic().run()}
          className={`${btnClass(Boolean(editor?.isActive('italic')))} italic`}
        >
          I
        </button>
        <button
          type="button"
          title="ขีดเส้นใต้"
          onClick={() => editor?.chain().focus().toggleUnderline().run()}
          className={`${btnClass(Boolean(editor?.isActive('underline')))} underline`}
        >
          U
        </button>
        <button
          type="button"
          title="ขีดฆ่า"
          onClick={() => editor?.chain().focus().toggleStrike().run()}
          className={`${btnClass(Boolean(editor?.isActive('strike')))} line-through`}
        >
          S
        </button>

        {/* Text Color Picker */}
        <div className="relative">
          <button
            type="button"
            title="เปลี่ยนสีข้อความ"
            onClick={() => setShowColorMenu((prev) => !prev)}
            className="flex h-[32px] items-center gap-1 rounded px-2.5 py-1 text-[14px] font-bold text-[#1f2022] hover:bg-white cursor-pointer"
          >
            <span className="flex flex-col items-center leading-none">
              <span>A</span>
              <span
                className="mt-0.5 h-[3px] w-[14px] rounded-full"
                style={{ backgroundColor: activeColor }}
              />
            </span>
            <span className="text-[10px] text-[#616161]">▾</span>
          </button>

          {showColorMenu && (
            <div className="absolute left-0 top-full z-40 mt-1.5 w-[220px] rounded-[12px] border border-[#e2e4ec] bg-white p-3 shadow-[0_8px_24px_rgba(15,33,59,0.14)]">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[12px] font-bold text-[#616161]">เลือกสีข้อความ</span>
                <button
                  type="button"
                  onClick={() => {
                    editor?.chain().focus().unsetColor().run();
                    setShowColorMenu(false);
                  }}
                  className="text-[11px] font-medium text-[#2c3882] hover:text-[#e0678a] cursor-pointer"
                >
                  รีเซ็ตสีดำ
                </button>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {TEXT_COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    title={preset.label}
                    onClick={() => {
                      editor?.chain().focus().setColor(preset.value).run();
                      setShowColorMenu(false);
                    }}
                    className={`size-7 rounded-full border transition-transform hover:scale-110 cursor-pointer ${
                      activeColor.toLowerCase() === preset.value.toLowerCase()
                        ? 'ring-2 ring-[#e0678a] ring-offset-1 border-white'
                        : 'border-[#d6d9e2]'
                    }`}
                    style={{ backgroundColor: preset.value }}
                  />
                ))}
              </div>
              <label className="mt-3 flex items-center justify-between gap-2 border-t border-[#eef0f5] pt-2.5 text-[12px] font-medium text-[#464646] cursor-pointer">
                <span>กำหนดสีเอง</span>
                <input
                  type="color"
                  value={activeColor.startsWith('#') ? activeColor : '#1f2022'}
                  onChange={(e) => editor?.chain().focus().setColor(e.target.value).run()}
                  className="h-6 w-10 cursor-pointer rounded border border-[#d6d9e2] bg-transparent p-0"
                />
              </label>
            </div>
          )}
        </div>

        <span className="mx-1 h-5 w-px bg-[#e2e4ec]" />

        {/* Alignment */}
        <button
          type="button"
          title="ชิดซ้าย"
          onClick={() => editor?.chain().focus().setTextAlign('left').run()}
          className={btnClass(Boolean(editor?.isActive({ textAlign: 'left' })))}
        >
          ≡ ซ้าย
        </button>
        <button
          type="button"
          title="กึ่งกลาง"
          onClick={() => editor?.chain().focus().setTextAlign('center').run()}
          className={btnClass(Boolean(editor?.isActive({ textAlign: 'center' })))}
        >
          ≡ กลาง
        </button>
        <button
          type="button"
          title="ชิดขวา"
          onClick={() => editor?.chain().focus().setTextAlign('right').run()}
          className={btnClass(Boolean(editor?.isActive({ textAlign: 'right' })))}
        >
          ≡ ขวา
        </button>

        <span className="mx-1 h-5 w-px bg-[#e2e4ec]" />

        {/* Lists & Link */}
        <button
          type="button"
          title="รายการแบบจุด"
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
          className={btnClass(Boolean(editor?.isActive('bulletList')))}
        >
          • รายการ
        </button>
        <button
          type="button"
          title="รายการแบบตัวเลข"
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
          className={btnClass(Boolean(editor?.isActive('orderedList')))}
        >
          1. ลำดับ
        </button>
        <button
          type="button"
          title="แทรกหรือแก้ไขลิงก์"
          onClick={handleSetLink}
          className={btnClass(Boolean(editor?.isActive('link')))}
        >
          🔗 ลิงก์
        </button>

        {/* Insert Inline Image */}
        <input
          ref={inlineImageInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => void handleImageFileChange(e)}
        />
        <button
          type="button"
          disabled={uploadingImage}
          onClick={() => inlineImageInputRef.current?.click()}
          className="ml-1 inline-flex items-center gap-1.5 rounded-[8px] border border-[#f3c6d3] bg-[#fff5f8] px-3 py-1 text-[13px] font-bold text-[#c24a70] hover:bg-[#fce7ef] disabled:opacity-50 cursor-pointer"
        >
          <img
            src="/assets/admin/icon-image.svg"
            alt=""
            width={14}
            height={14}
            className="h-[14px] w-[14px]"
          />
          <span>{uploadingImage ? 'กำลังอัปโหลด...' : 'แทรกรูป'}</span>
        </button>
      </div>

      {/* Tiptap Content Area */}
      <div onClick={() => showColorMenu && setShowColorMenu(false)}>
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
