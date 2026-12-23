import { useTranslation } from '@tmc/ui';
import type { EquipmentElement } from '@tmc/core';
import { useBoardStore } from '../../store';

export type EquipmentToolAction =
  | 'smaller'
  | 'larger'
  | 'rotateLeft'
  | 'rotateRight'
  | 'colorPrev'
  | 'colorNext'
  | 'toggleLock';

export const EQUIPMENT_TOOL_SCALE_STEP = 1.1;
export const EQUIPMENT_TOOL_ROTATE_STEP = 15;

/**
 * Apply one touch action to the selected equipment using existing store
 * actions. Locked equipment stays untouched (the store guards size/rotation,
 * but color cycling needs the same guard here).
 */
export function runEquipmentToolAction(
  equipment: EquipmentElement,
  action: EquipmentToolAction,
): void {
  const store = useBoardStore.getState();
  if (store.selectedIds.length !== 1 || store.selectedIds[0] !== equipment.id) return;

  if (action === 'toggleLock') {
    if (!store.isElementLocked(equipment.id)) {
      store.lockSelected();
      return;
    }
    const element = store.elements.find((el) => el.id === equipment.id);
    if (element?.locked === true) store.unlockSelected();
    return;
  }

  if (store.isElementLocked(equipment.id)) return;

  switch (action) {
    case 'smaller':
      store.scaleSelectedEquipmentBy(1 / EQUIPMENT_TOOL_SCALE_STEP);
      break;
    case 'larger':
      store.scaleSelectedEquipmentBy(EQUIPMENT_TOOL_SCALE_STEP);
      break;
    case 'rotateLeft':
      store.rotateSelected(-EQUIPMENT_TOOL_ROTATE_STEP);
      break;
    case 'rotateRight':
      store.rotateSelected(EQUIPMENT_TOOL_ROTATE_STEP);
      break;
    case 'colorPrev':
      store.cycleSelectedColor(-1);
      break;
    case 'colorNext':
      store.cycleSelectedColor(1);
      break;
  }
}

const CONTROL_CLASS =
  'inline-flex min-h-11 min-w-11 touch-manipulation items-center justify-center gap-1 rounded-full bg-white/10 px-2 whitespace-nowrap active:bg-white/30 disabled:opacity-40';

function LockGlyph({ locked }: { locked: boolean }) {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="5" y="10" width="14" height="11" rx="3" />
      {locked ? (
        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      ) : (
        <path d="M8 10V7a4 4 0 0 1 7.5-2" />
      )}
    </svg>
  );
}

export function EquipmentTools({
  equipment,
  onClose,
}: {
  equipment: EquipmentElement;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const live = useBoardStore((state) => {
    const element = state.elements.find((el) => el.id === equipment.id);
    return element && element.type === 'equipment' ? element : undefined;
  });
  const locked = useBoardStore((state) => {
    const element = state.elements.find((el) => el.id === equipment.id);
    if (!element) return equipment.locked === true;
    return (
      element.locked === true ||
      state.groups.some(
        (group) => group.locked && group.memberIds.includes(equipment.id),
      )
    );
  });
  const groupLocked = useBoardStore(s => s.groups.some(g => g.locked && g.memberIds.includes(equipment.id)));
  const current = live ?? equipment;
  const scalePercent = Math.round((current.scale ?? 1) * 100);
  const rotation = ((Math.round(current.rotation ?? 0) % 360) + 360) % 360;
  const color = current.color ?? '#ffffff';
  const run = (action: EquipmentToolAction) =>
    runEquipmentToolAction(current, action);
  const lockLabel = t(locked ? 'equipmentTools.unlock' : 'equipmentTools.lock');

  return (
    <div
      data-testid="equipment-tools"
      data-touch-layer=""
      data-equipment-type={equipment.equipmentType}
      data-locked={locked ? 'true' : 'false'}
      role="group"
      aria-label={t('equipmentTools.label')}
      className="flex w-max max-w-full flex-col gap-1 rounded-[28px] bg-slate-950 p-2 text-sm text-white shadow-xl"
      onPointerDown={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
    >
      <div className="flex flex-wrap items-center gap-1">
        <button
          type="button"
          data-testid="equipment-tools-smaller"
          className={CONTROL_CLASS}
          aria-label={t('equipmentTools.smaller')}
          data-tip={t('equipmentTools.smaller')}
          disabled={locked}
          onClick={() => run('smaller')}
        >
          −
        </button>
        <output
          data-testid="equipment-tools-size"
          aria-live="polite"
          aria-label={t('equipmentTools.size')}
          className="min-w-12 px-1 text-center font-semibold tabular-nums"
        >
          {t('equipmentTools.sizeValue', { percent: scalePercent })}
        </output>
        <button
          type="button"
          data-testid="equipment-tools-larger"
          className={CONTROL_CLASS}
          aria-label={t('equipmentTools.larger')}
          data-tip={t('equipmentTools.larger')}
          disabled={locked}
          onClick={() => run('larger')}
        >
          +
        </button>

        <span className="mx-0.5 h-6 w-px bg-white/15" aria-hidden="true" />

        <button
          type="button"
          data-testid="equipment-tools-rotate-left"
          className={CONTROL_CLASS}
          aria-label={t('equipmentTools.rotateLeft')}
          data-tip={t('equipmentTools.rotateLeft')}
          disabled={locked}
          onClick={() => run('rotateLeft')}
        >
          ↺
        </button>
        <output
          data-testid="equipment-tools-rotation"
          aria-live="polite"
          aria-label={t('equipmentTools.rotation')}
          className="min-w-12 px-1 text-center font-semibold tabular-nums"
        >
          {t('equipmentTools.rotationValue', { degrees: rotation })}
        </output>
        <button
          type="button"
          data-testid="equipment-tools-rotate-right"
          className={CONTROL_CLASS}
          aria-label={t('equipmentTools.rotateRight')}
          data-tip={t('equipmentTools.rotateRight')}
          disabled={locked}
          onClick={() => run('rotateRight')}
        >
          ↻
        </button>

        <span className="mx-0.5 h-6 w-px bg-white/15" aria-hidden="true" />

        <button
          type="button"
          data-testid="equipment-tools-color-prev"
          className={CONTROL_CLASS}
          aria-label={t('equipmentTools.previousColor')}
          data-tip={t('equipmentTools.previousColor')}
          disabled={locked}
          onClick={() => run('colorPrev')}
        >
          ‹
        </button>
        <span
          data-testid="equipment-tools-color"
          role="img"
          aria-label={t('equipmentTools.colorValue', { color })}
          className="h-6 w-6 shrink-0 rounded-full border border-white/40"
          style={{ backgroundColor: color }}
        />
        <button
          type="button"
          data-testid="equipment-tools-color-next"
          className={CONTROL_CLASS}
          aria-label={t('equipmentTools.nextColor')}
          data-tip={t('equipmentTools.nextColor')}
          disabled={locked}
          onClick={() => run('colorNext')}
        >
          ›
        </button>

        <button
          type="button"
          data-testid="equipment-tools-lock"
          className={CONTROL_CLASS + ' grow px-3 font-semibold'}
          disabled={groupLocked}
          aria-label={lockLabel}
          aria-pressed={locked}
          data-tip={lockLabel}
          onClick={() => run('toggleLock')}
        >
          <LockGlyph locked={locked} />
          {lockLabel}
        </button>
        <button
          type="button"
          data-testid="equipment-tools-close"
          className={CONTROL_CLASS}
          aria-label={t('equipmentTools.close')}
          data-tip={t('equipmentTools.close')}
          onClick={onClose}
        >
          ×
        </button>
      </div>

      {locked && (
        <p
          data-testid="equipment-tools-locked"
          role="status"
          className="px-2 text-xs font-medium text-amber-200"
        >
          {t('equipmentTools.lockedHint')}
        </p>
      )}
    </div>
  );
}
