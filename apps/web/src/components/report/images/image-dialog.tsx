import type { StudyImageResponse } from '@repo/contracts';
import { memo, useMemo } from 'react';

import { ImageViewerDialog } from '@/components/report/images/image-viewer-dialog.tsx';

export const ImageDialog = memo(function ImageDialog({
  images,
  imageId,
  canInsert,
  onClose,
  onInsert,
  onShow
}: {
  images: StudyImageResponse[];
  imageId: string | null;
  canInsert: boolean;
  onClose: () => void;
  onInsert: () => void;
  onShow: (imageId: string) => void;
}) {
  const ordered = useMemo(
    () => [...images].sort((left, right) => left.position - right.position),
    [images]
  );
  const index = ordered.findIndex((image) => image.id === imageId);
  const image = index >= 0 ? ordered[index] : null;

  const show = (nextIndex: number) => {
    const next = ordered[nextIndex];
    if (next) {
      onShow(next.id);
    }
  };

  return (
    <ImageViewerDialog
      canInsert={canInsert}
      canNext={index >= 0 && index < ordered.length - 1}
      canPrevious={index > 0}
      description="Larger view of the study image. Previous and next move through the study images. Insert image places the current image in the report."
      imageAlt={image ? `Series ${image.position}` : undefined}
      imageUrl={image?.url}
      onInsert={onInsert}
      onNext={() => show(index + 1)}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      onPrevious={() => show(index - 1)}
      open={image !== null}
      title={image ? `Image ${image.position}` : 'Image'}
    />
  );
});
