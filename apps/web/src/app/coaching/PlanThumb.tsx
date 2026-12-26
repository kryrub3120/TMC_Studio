/** The small picture of an exercise in a plan. */
import { ProjectPreview } from '@tmc/ui';
import type { SessionExerciseItem } from '@tmc/core';

export function Thumb({ item, large }: { item: SessionExerciseItem; large?: boolean }) {
  const size = large ? 'h-16 w-[104px]' : 'h-11 w-[68px]';
  if (!item.previewDocument) return large ? <span className={`${size} shrink-0 rounded-lg bg-surface2`} /> : null;
  return (
    <span className={`pointer-events-none block shrink-0 overflow-hidden rounded-lg ${size}`}>
      <ProjectPreview project={{ id: item.id, name: item.name, updatedAt: item.previewDocument.updatedAt,
        document: item.previewDocument, isCloud: false }} />
    </span>
  );
}
