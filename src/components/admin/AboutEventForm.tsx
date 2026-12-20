'use client';

import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { resolveMediaUrl } from '@/lib/api';

export const MAX_STORY_LENGTH = 1500;

export interface AboutEventDraft {
  id: number;
  year: string;
  title: string;
  html: string;
  /** ข้อความล้วน คั่นย่อหน้าด้วย \n ใช้แสดงสรุปและนับตัวอักษร */
  text: string;
  imageUrl: string | null;
}

interface AboutEventFormProps {
  value: AboutEventDraft;
  error: string | null;
  onChange: (patch: Partial<AboutEventDraft>) => void;
  onPickImage: (file: File) => void;
  onCancel: () => void;
  onSave: () => void;
}

const INPUT_CLASS =
  'h-[52px] w-full rounded-[10px] border border-[#c9ccd8] bg-white px-[16px] text-[18px] font-light text-[#1f2022] focus:border-[#c24a70] focus:outline-none';
const LABEL_CLASS = 'text-[18px] font-medium leading-[1.6] text-[#1f2022]';
const SMALL_BUTTON_CLASS =
  'flex h-[38px] cursor-pointer items-center gap-[6px] rounded-[8px] border bg-white px-[12px] text-[14px] font-medium';

export function AboutEventForm({
  value,
  error,
  onChange,
  onPickImage,
  onCancel,
  onSave,
}: AboutEventFormProps) {
  const editor = useEditor({
    immediatelyRender: false,
    // ปิดรูปแบบอื่น เพราะ backend เก็บเฉพาะย่อหน้า ตัวหนา และตัวเอียง
    extensions: [
      StarterKit.configure({
        heading: false,
        bulletList: false,
        orderedList: false,
        listItem: false,
        listKeymap: false,
        blockquote: false,
        codeBlock: false,
        code: false,
        horizontalRule: false,
        strike: false,
        underline: false,
        link: false,
      }),
    ],
    content: value.html,
    editorProps: {
      attributes: {
        'aria-label': 'เนื้อเรื่อง',
        class:
          'min-h-[140px] rounded-[10px] border border-[#c9ccd8] bg-white px-[16px] py-[14px] text-[18px] font-light leading-[1.6] text-[#1f2022] focus:border-[#c24a70] focus:outline-none [&>p+p]:mt-[1.6em]',
      },
    },
    onUpdate: ({ editor }) =>
      onChange({ html: editor.getHTML(), text: editor.getText({ blockSeparator: '\n' }) }),
  });

  const active = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor?.isActive('bold') ?? false,
      italic: editor?.isActive('italic') ?? false,
    }),
  });

  const tools = [
    {
      label: 'B',
      title: 'ตัวหนา',
      className: 'font-bold',
      pressed: active?.bold,
      run: () => editor?.chain().focus().toggleBold().run(),
    },
    {
      label: 'I',
      title: 'ตัวเอียง',
      className: 'font-medium italic',
      pressed: active?.italic,
      run: () => editor?.chain().focus().toggleItalic().run(),
    },
    {
      label: 'ย่อหน้า',
      title: 'ขึ้นย่อหน้าใหม่',
      className: 'font-medium',
      pressed: undefined,
      run: () => editor?.chain().focus().splitBlock().run(),
    },
  ];

  const length = value.text.replace(/\n/g, '').length;

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) onPickImage(file);
  }

  return (
    <form
      noValidate
      className="flex w-full flex-col gap-[20px] p-[4px]"
      onSubmit={(e) => {
        e.preventDefault();
        onSave();
      }}
    >
      <div className="flex flex-col gap-[16px] sm:flex-row">
        <label className="flex shrink-0 flex-col gap-[8px] sm:w-[180px]">
          <span className={LABEL_CLASS}>
            ปี พ.ศ. <span className="text-[#b20e26]">*</span>
          </span>
          <input
            inputMode="numeric"
            maxLength={4}
            value={value.year}
            onChange={(e) => onChange({ year: e.target.value.replace(/\D/g, '') })}
            className={INPUT_CLASS}
          />
        </label>
        <label className="flex min-w-0 flex-1 flex-col gap-[8px]">
          <span className={LABEL_CLASS}>
            ชื่อช่วงเวลา <span className="text-[#b20e26]">*</span>
          </span>
          <input
            maxLength={200}
            value={value.title}
            onChange={(e) => onChange({ title: e.target.value })}
            className={INPUT_CLASS}
          />
        </label>
      </div>

      <div className="flex flex-col gap-[8px]">
        <p className={LABEL_CLASS}>
          เนื้อเรื่อง <span className="text-[#b20e26]">*</span>
        </p>
        <div className="flex w-fit items-center gap-[4px] rounded-[8px] bg-[#f9f9f9] px-[6px] py-[4px]">
          {tools.map((tool) => (
            <button
              key={tool.label}
              type="button"
              title={tool.title}
              aria-pressed={tool.pressed}
              onClick={tool.run}
              className={`cursor-pointer rounded-[6px] px-[10px] py-[4px] text-[14px] text-[#464646] hover:bg-[#eceef4] aria-pressed:bg-[#e6e9f5] ${tool.className}`}
            >
              {tool.label}
            </button>
          ))}
        </div>
        <EditorContent editor={editor} />
        <p
          className={`text-right text-[13px] font-light ${
            length > MAX_STORY_LENGTH ? 'text-[#b20e26]' : 'text-[#616161]'
          }`}
        >
          เว้นบรรทัดเพื่อขึ้นย่อหน้าใหม่ · {length.toLocaleString('en-US')}/
          {MAX_STORY_LENGTH.toLocaleString('en-US')}
        </p>
      </div>

      <div className="flex flex-col gap-[8px]">
        <p className="flex items-center gap-[8px]">
          <span className={LABEL_CLASS}>รูปภาพ</span>
          <span className="text-[14px] font-light text-[#616161]">(ไม่บังคับ)</span>
        </p>
        <div className="flex flex-col gap-[16px] sm:flex-row sm:items-center">
          {value.imageUrl ? (
            <img
              src={resolveMediaUrl(value.imageUrl)}
              alt=""
              className="h-[140px] w-[240px] shrink-0 rounded-[10px] object-cover"
            />
          ) : (
            <div className="flex h-[140px] w-[240px] shrink-0 items-center justify-center rounded-[10px] bg-[#f5f6f9] text-[14px] font-light text-[#616161]">
              ยังไม่มีรูป
            </div>
          )}
          <div className="flex flex-col gap-[8px]">
            <div className="flex flex-wrap gap-[8px]">
              <label className={`${SMALL_BUTTON_CLASS} border-[#c9ccd8] text-[#1f2022]`}>
                <img src="/assets/admin/about-image.svg" alt="" width={16} height={16} />
                {value.imageUrl ? 'เปลี่ยนรูป' : 'เลือกรูป'}
                <input
                  type="file"
                  accept="image/jpeg,image/png"
                  onChange={handleFile}
                  className="sr-only"
                />
              </label>
              {value.imageUrl && (
                <button
                  type="button"
                  onClick={() => onChange({ imageUrl: null })}
                  className={`${SMALL_BUTTON_CLASS} border-[#f1c4cc] text-[#b20e26]`}
                >
                  <img src="/assets/admin/about-trash-sm.svg" alt="" width={16} height={16} />
                  ลบรูป
                </button>
              )}
            </div>
            <p className="text-[13px] font-light text-[#616161]">
              แนะนำแนวนอน 3:2 · JPG, PNG ไม่เกิน 5 MB
              <br />
              ถ้าไม่ใส่รูป เนื้อเรื่องจะแสดงเต็มความกว้าง
            </p>
          </div>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-right text-[14px] font-medium text-[#b20e26]">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-[12px]">
        <button
          type="button"
          onClick={onCancel}
          className="h-[40px] cursor-pointer rounded-[10px] border border-[#c9ccd8] bg-white px-[18px] text-[16px] font-medium text-[#1f2022]"
        >
          ยกเลิก
        </button>
        <button
          type="submit"
          className="h-[40px] cursor-pointer rounded-[10px] bg-[#c24a70] px-[18px] text-[16px] font-bold text-white hover:bg-[#e0678a]"
        >
          บันทึกช่วงเวลา
        </button>
      </div>
    </form>
  );
}
