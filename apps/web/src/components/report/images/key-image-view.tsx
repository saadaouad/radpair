import { Fragment } from '@tiptap/pm/model';
import { NodeSelection } from '@tiptap/pm/state';
import type { Editor, ReactNodeViewProps } from '@tiptap/react';
import { NodeViewWrapper, useEditorState } from '@tiptap/react';
import { ChevronDown, ChevronUp, GripVertical, X } from 'lucide-react';
import { useMemo, useState } from 'react';

import { ImageViewerDialog } from '@/components/report/images/image-viewer-dialog.tsx';
import type { KeyImageOptions } from '@/components/report/images/key-image.ts';
import { Button } from '@/components/ui/button.tsx';
import { cn } from 'cn';

const moveKeyImage = (editor: Editor, pos: number, direction: -1 | 1) => {
  const { state } = editor;
  const node = state.doc.nodeAt(pos);
  if (node?.type.name !== 'keyImage') {
    return false;
  }

  const resolved = state.doc.resolve(pos);
  const index = resolved.index();
  const nextIndex = index + direction;
  if (nextIndex < 0 || nextIndex >= resolved.parent.childCount) {
    return false;
  }

  const sibling = resolved.parent.child(nextIndex);
  const start = direction === 1 ? pos : pos - sibling.nodeSize;
  const end = direction === 1 ? pos + node.nodeSize + sibling.nodeSize : pos + node.nodeSize;
  const swapped = direction === 1 ? [sibling, node] : [node, sibling];
  const nextPos = direction === 1 ? pos + sibling.nodeSize : start;
  const tr = state.tr.replaceWith(start, end, Fragment.fromArray(swapped));
  tr.setSelection(NodeSelection.create(tr.doc, nextPos)).scrollIntoView();
  editor.view.dispatch(tr);
  return true;
};

const maxCaptionLength = 240;

export const KeyImageView = ({
  node,
  editor,
  getPos,
  updateAttributes,
  deleteNode,
  selected,
  extension
}: ReactNodeViewProps) => {
  const images = (extension.options as KeyImageOptions).images;
  const imageId = typeof node.attrs.imageId === 'string' ? node.attrs.imageId : '';
  const caption = typeof node.attrs.caption === 'string' ? node.attrs.caption : '';
  const imagesById = useMemo(() => new Map(images.map((item) => [item.id, item])), [images]);
  const image = imagesById.get(imageId);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [captionFocused, setCaptionFocused] = useState(false);
  const moveState = useEditorState({
    editor,
    selector: ({ editor: current }) => {
      const position = typeof getPos === 'function' ? getPos() : undefined;
      if (!current || typeof position !== 'number') {
        return { canMoveUp: false, canMoveDown: false };
      }
      const resolved = current.state.doc.resolve(position);
      const index = resolved.index();
      return {
        canMoveUp: index > 0,
        canMoveDown: index < resolved.parent.childCount - 1
      };
    }
  });

  const move = (direction: -1 | 1) => {
    const current = typeof getPos === 'function' ? getPos() : undefined;
    if (typeof current !== 'number') {
      return;
    }
    moveKeyImage(editor, current, direction);
  };

  const showCaptionCount = editor.isEditable && (captionFocused || caption.length > 200);
  const thumbLabel = image ? `View image ${image.position}` : 'View image';

  return (
    <NodeViewWrapper
      className={cn(
        'my-3 w-full max-w-xl scroll-mb-24 rounded-xl border bg-background p-3 lg:max-w-[50%] lg:scroll-mb-0',
        selected && 'bg-muted/30 ring-2 ring-ring'
      )}
      data-key-image=""
    >
      <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2">
        <div className="flex min-w-0 items-center gap-1.5">
          {editor.isEditable ? (
            <span
              className="flex shrink-0 cursor-grab text-muted-foreground active:cursor-grabbing"
              data-drag-handle=""
            >
              <GripVertical aria-hidden className="size-4" />
            </span>
          ) : null}
          <span className="text-xs font-medium text-muted-foreground">Key image</span>
        </div>
        {editor.isEditable ? (
          <div className="flex shrink-0 items-center gap-0.5">
            <Button
              aria-label="Move image up"
              className="size-8 p-0"
              disabled={!moveState?.canMoveUp}
              onClick={() => move(-1)}
              size="sm"
              type="button"
              variant="ghost"
            >
              <ChevronUp aria-hidden className="size-4" />
            </Button>
            <Button
              aria-label="Move image down"
              className="size-8 p-0"
              disabled={!moveState?.canMoveDown}
              onClick={() => move(1)}
              size="sm"
              type="button"
              variant="ghost"
            >
              <ChevronDown aria-hidden className="size-4" />
            </Button>
            <Button
              aria-label="Remove image from report"
              className="size-8 p-0 text-muted-foreground hover:text-destructive"
              onClick={() => deleteNode()}
              size="sm"
              type="button"
              variant="ghost"
            >
              <X aria-hidden className="size-4" />
            </Button>
          </div>
        ) : null}
      </div>

      <div className="mt-3 flex items-start gap-3">
        {image ? (
          <button
            aria-label={thumbLabel}
            className="group relative shrink-0 cursor-pointer overflow-hidden rounded-lg bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => setViewerOpen(true)}
            type="button"
          >
            <img
              alt=""
              className="h-auto w-24 max-h-24 object-cover"
              draggable={false}
              src={image.thumbnailUrl}
            />
            <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 text-xs font-medium text-white opacity-0 transition group-hover:bg-black/40 group-hover:opacity-100 group-focus-visible:bg-black/40 group-focus-visible:opacity-100">
              View
            </span>
          </button>
        ) : (
          <div className="flex size-24 shrink-0 items-center justify-center rounded-lg bg-muted px-2 text-center text-xs text-muted-foreground">
            Image unavailable
          </div>
        )}

        {editor.isEditable ? (
          <div className="min-w-0 flex-1 space-y-1">
            <label className="sr-only" htmlFor={`caption-${imageId}`}>
              Caption
            </label>
            <input
              aria-describedby={showCaptionCount ? `caption-count-${imageId}` : undefined}
              className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              id={`caption-${imageId}`}
              maxLength={maxCaptionLength}
              onBlur={() => setCaptionFocused(false)}
              onChange={(event) => updateAttributes({ caption: event.target.value })}
              onFocus={() => setCaptionFocused(true)}
              onKeyDown={(event) => event.stopPropagation()}
              onMouseDown={(event) => event.stopPropagation()}
              placeholder="Caption this finding…"
              value={caption}
            />
            {showCaptionCount ? (
              <p
                className="text-right text-xs text-muted-foreground"
                id={`caption-count-${imageId}`}
              >
                {caption.length}/{maxCaptionLength}
              </p>
            ) : null}
          </div>
        ) : (
          <p className="min-w-0 flex-1 text-sm leading-relaxed">
            {caption.trim() ? (
              caption
            ) : (
              <span className="text-muted-foreground italic">No caption</span>
            )}
          </p>
        )}
      </div>

      {image ? (
        <ImageViewerDialog
          description={`Larger view of key image ${image.position}.`}
          imageAlt={`Series ${image.position}`}
          imageUrl={image.url}
          onOpenChange={setViewerOpen}
          open={viewerOpen}
          title={`Image ${image.position}`}
        />
      ) : null}
    </NodeViewWrapper>
  );
};
