import { Dialog } from 'radix-ui';

import { Button } from '@/components/ui/button.tsx';

export const LeaveDialog = ({
  open,
  onStay,
  onLeave
}: {
  open: boolean;
  onStay: () => void;
  onLeave: () => void;
}) => {
  return (
    <Dialog.Root open={open}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content
          className="fixed top-1/2 left-1/2 z-50 w-[min(100%-2rem,28rem)] -translate-x-1/2 -translate-y-1/2 space-y-3 rounded-xl bg-background p-4 shadow-lg"
          onEscapeKeyDown={(event) => {
            event.preventDefault();
            onStay();
          }}
          onPointerDownOutside={(event) => {
            event.preventDefault();
            onStay();
          }}
        >
          <Dialog.Title className="text-lg font-semibold">
            This report hasn't been saved
          </Dialog.Title>
          <Dialog.Description className="text-sm text-muted-foreground">
            Your text stays in the editor if you stay on this page.
          </Dialog.Description>
          <div className="flex justify-end gap-2">
            <Button onClick={onStay} type="button" variant="outline">
              Stay
            </Button>
            <Button onClick={onLeave} type="button">
              Leave
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
