import { Dialog } from 'radix-ui';

import { Button } from '@/components/ui/button.tsx';

export const ImageViewerDialog = ({
  open,
  onOpenChange,
  title,
  description,
  imageUrl,
  imageAlt,
  canInsert,
  onInsert,
  canPrevious,
  canNext,
  onPrevious,
  onNext
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  imageUrl?: string;
  imageAlt?: string;
  canInsert?: boolean;
  onInsert?: () => void;
  canPrevious?: boolean;
  canNext?: boolean;
  onPrevious?: () => void;
  onNext?: () => void;
}) => {
  const showInsert = onInsert !== undefined;
  const showNav = onPrevious !== undefined || onNext !== undefined;

  return (
    <Dialog.Root onOpenChange={onOpenChange} open={open}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/70" />
        <Dialog.Content
          className="fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100%-2rem)] w-[min(100%-2rem,56rem)] -translate-x-1/2 -translate-y-1/2 flex-col gap-3 rounded-xl bg-background p-4 shadow-lg"
          onKeyDown={(event) => {
            if (event.key === 'ArrowLeft' && onPrevious) {
              event.preventDefault();
              onPrevious();
            }
            if (event.key === 'ArrowRight' && onNext) {
              event.preventDefault();
              onNext();
            }
          }}
        >
          <div className="flex items-center justify-between gap-3">
            <Dialog.Title className="text-sm font-medium">{title}</Dialog.Title>
            <div className="flex gap-2">
              {showInsert ? (
                <Button disabled={!canInsert} onClick={onInsert} size="sm" type="button">
                  Insert image
                </Button>
              ) : null}
              <Dialog.Close asChild>
                <Button size="sm" type="button" variant="outline">
                  Close
                </Button>
              </Dialog.Close>
            </div>
          </div>
          <Dialog.Description className="sr-only">{description}</Dialog.Description>
          {imageUrl ? (
            <img
              alt={imageAlt ?? ''}
              className="max-h-[70vh] w-full rounded-lg bg-muted object-contain"
              src={imageUrl}
            />
          ) : null}
          {showNav ? (
            <div className="flex justify-center gap-2">
              <Button
                disabled={!canPrevious}
                onClick={onPrevious}
                size="sm"
                type="button"
                variant="outline"
              >
                Previous
              </Button>
              <Button
                disabled={!canNext}
                onClick={onNext}
                size="sm"
                type="button"
                variant="outline"
              >
                Next
              </Button>
            </div>
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
