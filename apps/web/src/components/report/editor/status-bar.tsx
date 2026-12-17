import { Button } from '@/components/ui/button.tsx';

export const ReportStatusBar = ({
  readOnly,
  changed,
  status,
  label,
  message,
  onRetry,
  onLoadLatest,
  onOverwrite,
  onSign
}: {
  readOnly: boolean;
  changed: boolean;
  status: string;
  label: string;
  message: string;
  onRetry: () => void;
  onLoadLatest: () => void;
  onOverwrite: () => void;
  onSign: () => void;
}) => {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 px-4 py-3 backdrop-blur lg:static lg:z-auto lg:border-0 lg:bg-transparent lg:p-0">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-end gap-3 lg:mx-0 lg:max-w-none">
        {readOnly ? (
          <p className="mr-auto text-sm text-muted-foreground">
            This report is signed and can no longer be changed.
          </p>
        ) : status === 'failed' ? (
          <div className="mr-auto flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <p aria-live="polite" className="text-sm text-destructive">
              {label}
            </p>
            <p className="text-sm text-muted-foreground">{message}</p>
            <Button onClick={onRetry} size="sm" type="button" variant="outline">
              Retry
            </Button>
          </div>
        ) : status === 'conflict' ? (
          <div className="mr-auto min-w-0 space-y-2">
            <p className="text-sm text-muted-foreground">Conflict</p>
            <p className="text-sm">
              This report was updated somewhere else. Your text is still in the editor, so you can
              copy it before loading the other version.
            </p>
            <div className="flex flex-nowrap items-center gap-2">
              <Button onClick={onLoadLatest} size="sm" type="button" variant="outline">
                Load latest
              </Button>
              <Button onClick={onOverwrite} size="sm" type="button">
                Overwrite with mine
              </Button>
            </div>
          </div>
        ) : changed ? (
          <p aria-live="polite" className="mr-auto text-sm text-muted-foreground">
            {label}
          </p>
        ) : null}
        {readOnly ? null : (
          <Button onClick={onSign} type="button">
            Sign report
          </Button>
        )}
      </div>
    </div>
  );
};
