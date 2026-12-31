import { useTranslation } from './i18n.js';

interface FolderColorPickerProps {
  currentColor: string;
  onSelectColor: (color: string) => void;
}

const FOLDER_COLORS = [
  ['red', '#ef4444'],
  ['orange', '#f97316'],
  ['yellow', '#eab308'],
  ['green', '#22c55e'],
  ['blue', '#3b82f6'],
  ['purple', '#a855f7'],
  ['gray', '#6b7280'],
] as const;

export function FolderColorPicker({ currentColor, onSelectColor }: FolderColorPickerProps) {
  const { t } = useTranslation();
  return (
    <div className="grid grid-cols-7 justify-items-center">
      {FOLDER_COLORS.map(([name, value]) => (
        <button key={value} type="button" aria-label={t(`folders.colors.${name}`)} title={t(`folders.colors.${name}`)}
          aria-pressed={currentColor === value} onClick={() => onSelectColor(value)}
          className="flex aspect-square w-full max-w-11 items-center justify-center rounded-full">
          <span className={`h-[82%] w-[82%] rounded-full ${currentColor === value ? 'ring-[2.5px] ring-text ring-offset-2 ring-offset-surface' : ''}`} style={{ background: value }} />
        </button>
      ))}
    </div>
  );
}
