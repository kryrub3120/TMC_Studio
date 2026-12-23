/** Line icons of the workbench, all drawn on a 24 by 24 grid. */

const PATHS = {
  library: 'M4 4h4v16H4zM8 4h4v16H8zM13.5 5.2l3.8-1L21 19l-3.8 1z',
  add: 'M12 5v14M5 12h14',
  squad: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M2.5 20a6.5 6.5 0 0 1 13 0M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.3a6.5 6.5 0 0 1 3.5 5.7',
  exercise: 'M5 3h14v18H5zM8.5 6.5h7v5h-7zM8.5 15h7M8.5 18h5',
  plan: 'M4 5h16v16H4zM8 2.5V7M16 2.5V7M4 9.5h16M8 13.5h8M8 17h5',
  pitch: 'M2 5h20v14H2zM12 5v14M12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5M2 9h3v6H2M22 9h-3v6h3',
  layers: 'M12 3l9 5-9 5-9-5zM3 12.5l9 5 9-5M3 16.5l9 5 9-5',
  board: 'M2 5h20v14H2zM12 5v14M12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5',
  help: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M9.3 9.5a2.7 2.7 0 1 1 4 2.3c-.9.5-1.3 1-1.3 1.9M12 16.7v.1',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  undo: 'M9 4 3 10l6 6M4 10h10q7 0 7 9',
  redo: 'M15 4l6 6-6 6M20 10H10q-7 0-7 9',
  pen: 'M4 20h4L20.5 7.5l-4-4L4 16z',
  marker: 'M9 14 17.5 4.5l3 3L11 16zM9 14l-3 4h4l1-2M3 21h18',
  text: 'M5 5h14M12 5v14M9 19h6',
  sliders: 'M4 7h9m4 0h3M4 17h3m4 0h9M13 4v6h4V4zM7 14v6h4v-6z',
} as const;

export type WorkIconName = keyof typeof PATHS;

export function WorkIcon({ name, size = 22 }: { name: WorkIconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={name === 'more' ? 3.2 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
