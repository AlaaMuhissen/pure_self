/**
 * RichTextEditor.tsx — admin/community/components
 *
 * TipTap editor limited to what the server keeps after sanitizing:
 * headings (2, 3), bold, italic, underline, strike, lists, quotes, links.
 */

import React, { useEffect } from 'react';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import styles from '../adminCommunity.module.css';

interface Props {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}

const RichTextEditor: React.FC<Props> = ({ value, onChange, placeholder }) => {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        code: false,
        codeBlock: false,
        horizontalRule: false,
        link: { openOnClick: false, autolink: true, protocols: ['https', 'http', 'mailto'] },
      }),
    ],
    content: value,
    editorProps: {
      attributes: { dir: 'rtl', class: styles.editorArea, 'aria-label': placeholder ?? 'نص المنشور' },
    },
    onUpdate: ({ editor: e }) => onChange(e.isEmpty ? '' : e.getHTML()),
  });

  // Load new content when a different post is opened
  useEffect(() => {
    if (editor && value !== editor.getHTML() && !(value === '' && editor.isEmpty)) {
      editor.commands.setContent(value, { emitUpdate: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor]);

  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e?.isActive('bold') ?? false,
      italic: e?.isActive('italic') ?? false,
      underline: e?.isActive('underline') ?? false,
      strike: e?.isActive('strike') ?? false,
      h2: e?.isActive('heading', { level: 2 }) ?? false,
      h3: e?.isActive('heading', { level: 3 }) ?? false,
      bullet: e?.isActive('bulletList') ?? false,
      ordered: e?.isActive('orderedList') ?? false,
      quote: e?.isActive('blockquote') ?? false,
      link: e?.isActive('link') ?? false,
      empty: e?.isEmpty ?? true,
    }),
  });

  if (!editor || !state) return <div className={styles.editor} style={{ minHeight: 220 }} />;

  const setLink = () => {
    const prev = editor.getAttributes('link').href as string | undefined;
    const url = window.prompt('الرابط (https://...)', prev ?? 'https://');
    if (url === null) return;
    if (url.trim() === '' || url.trim() === 'https://') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    if (!/^(https?:\/\/|mailto:)/i.test(url.trim())) {
      window.alert('يجب أن يبدأ الرابط بـ https:// أو mailto:');
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run();
  };

  const B: React.FC<{ on: boolean; label: string; onClick: () => void; children: React.ReactNode }> = ({ on, label, onClick, children }) => (
    <button type="button" className={`${styles.tool} ${on ? styles.toolOn : ''}`} aria-pressed={on}
      aria-label={label} title={label} onMouseDown={e => e.preventDefault()} onClick={onClick}>
      {children}
    </button>
  );

  return (
    <div className={styles.editor}>
      <div className={styles.toolbar} role="toolbar" aria-label="تنسيق النص">
        <B on={state.h2} label="عنوان" onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>H2</B>
        <B on={state.h3} label="عنوان فرعي" onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>H3</B>
        <span className={styles.toolSep} />
        <B on={state.bold} label="غامق" onClick={() => editor.chain().focus().toggleBold().run()}><b>B</b></B>
        <B on={state.italic} label="مائل" onClick={() => editor.chain().focus().toggleItalic().run()}><i>I</i></B>
        <B on={state.underline} label="تسطير" onClick={() => editor.chain().focus().toggleUnderline().run()}><u>U</u></B>
        <B on={state.strike} label="يتوسطه خط" onClick={() => editor.chain().focus().toggleStrike().run()}><s>S</s></B>
        <span className={styles.toolSep} />
        <B on={state.bullet} label="قائمة نقطية" onClick={() => editor.chain().focus().toggleBulletList().run()}>•</B>
        <B on={state.ordered} label="قائمة مرقمة" onClick={() => editor.chain().focus().toggleOrderedList().run()}>1.</B>
        <B on={state.quote} label="اقتباس" onClick={() => editor.chain().focus().toggleBlockquote().run()}>❝</B>
        <B on={state.link} label="رابط" onClick={setLink}>🔗</B>
      </div>
      <div className={styles.editorWrap}>
        {state.empty && placeholder && <div className={styles.editorPlaceholder} aria-hidden>{placeholder}</div>}
        <EditorContent editor={editor} />
      </div>
    </div>
  );
};

export default RichTextEditor;
