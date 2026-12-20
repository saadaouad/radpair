import type { Editor } from '@tiptap/react';
import { Redo2, Undo2 } from 'lucide-react';

import { Button } from '@/components/ui/button.tsx';

const formats = [
  {
    id: 'bold',
    label: 'Bold',
    run: (editor: Editor) => editor.chain().focus().toggleBold().run()
  },
  {
    id: 'italic',
    label: 'Italic',
    run: (editor: Editor) => editor.chain().focus().toggleItalic().run()
  },
  {
    id: 'h1',
    label: 'H1',
    run: (editor: Editor) => editor.chain().focus().toggleHeading({ level: 1 }).run()
  },
  {
    id: 'h2',
    label: 'H2',
    run: (editor: Editor) => editor.chain().focus().toggleHeading({ level: 2 }).run()
  },
  {
    id: 'h3',
    label: 'H3',
    run: (editor: Editor) => editor.chain().focus().toggleHeading({ level: 3 }).run()
  }
] as const;

export type ReportToolbarState = {
  bold: boolean;
  italic: boolean;
  h1: boolean;
  h2: boolean;
  h3: boolean;
  canUndo: boolean;
  canRedo: boolean;
};

export const ReportToolbar = ({
  editor,
  readOnly,
  active
}: {
  editor: Editor | null;
  readOnly: boolean;
  active: ReportToolbarState | null;
}) => {
  const pressed = {
    bold: active?.bold ?? false,
    italic: active?.italic ?? false,
    h1: active?.h1 ?? false,
    h2: active?.h2 ?? false,
    h3: active?.h3 ?? false
  };

  return (
    <div className="flex flex-wrap items-center gap-1 border-b p-2">
      {!readOnly && editor ? (
        <>
          <Button
            aria-label="Undo"
            className="size-8 p-0"
            disabled={!active?.canUndo}
            onClick={() => editor.chain().focus().undo().run()}
            size="sm"
            type="button"
            variant="ghost"
          >
            <Undo2 aria-hidden className="size-4" />
          </Button>
          <Button
            aria-label="Redo"
            className="size-8 p-0"
            disabled={!active?.canRedo}
            onClick={() => editor.chain().focus().redo().run()}
            size="sm"
            type="button"
            variant="ghost"
          >
            <Redo2 aria-hidden className="size-4" />
          </Button>
          <span aria-hidden className="mx-1 h-6 w-px bg-border" />
        </>
      ) : null}
      {formats.map((format) => (
        <Button
          aria-pressed={pressed[format.id]}
          disabled={readOnly || !editor}
          key={format.id}
          onClick={() => {
            if (editor) {
              format.run(editor);
            }
          }}
          size="sm"
          type="button"
          variant={pressed[format.id] ? 'default' : 'ghost'}
        >
          {format.label}
        </Button>
      ))}
    </div>
  );
};
