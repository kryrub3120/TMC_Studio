/** Icons of the wheel that the pitch set (FieldIcons) does not have. */
const paths = {
  run: "M3 19 13 9 M17 5l2-2 M11 3h8v8",
  pass: "M3 20 20 3 M9 3h11v11",
  curve: "M3 20Q3 4 20 5 M14 1l6 4-5 6",
  dribble: "M3 21c-3-7 10-2 7-9s10-2 10-9 M13 4l7-1 1 7",
  scale: "M4 10V4h6 M4 4l6 6 M20 14v6h-6 M20 20l-6-6 M13 4q7 1 7 7 M4 13q1 7 7 7",
  copy: "M8 8h13v13H8z M15 5V3H3v12h2",
  more: "M3 6h5m4 0h9M3 18h10m4 0h4M8 4h4v4H8zM13 16h4v4h-4z",
  team: "M7 7h13l-4-4 M17 17H4l4 4",
  shape: "M4 4h7v7H4z M17 13a4 4 0 1 0 0 8a4 4 0 1 0 0-8",
  number: "M4 9h16M4 15h16M10 3 8 21M16 3l-2 18",
  color: "M12 3a9 9 0 1 0 0 18c2 0 2-2 1-3s0-3 2-3h3q3 0 3-3a9 9 0 0 0-9-9z M7.5 11h.01M11 7h.01M16 9h.01",
  lock: "M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4",
  unlock: "M5 11h14v10H5z M8 11V7a4 4 0 0 1 7.5-2",
  order: "M12 3 3 8l9 5 9-5z M3 13l9 5 9-5 M3 17l9 5 9-5",
  look: "M2 12Q12-1 22 12Q12 25 2 12Z M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6",
  lookOff: "M2 12Q12-1 22 12Q12 25 2 12Z M3 3l18 18",
  follow: "M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20 M12 8l4 3-1.5 4.5h-5L8 11z",
  rotate: "M21 12a9 9 0 1 1-3-6.7 M21 3v6h-6",
  renumber: "M4 7l3-2v14 M13 7q0-2 3-2t3 2q0 2-6 12h6",
  edit: "M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z",
  alignLeft: "M4 6h16M4 12h10M4 18h13",
  alignCenter: "M4 6h16M7 12h10M5 18h14",
  alignRight: "M4 6h16M10 12h10M7 18h13",
  alignJustify: "M4 6h16M4 12h16M4 18h16",
  group: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  ungroup: "M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5M9 9h6v6H9z",
  smaller: "M5 12h14",
  larger: "M5 12h14M12 5v14",
  paste: "M8 4H5v17h14V4h-3 M9 2h6v4H9z",
  selectAll: "M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4 M8 12l3 3 5-6",
  front: "M5 4h14 M12 21V8 M6 14l6-6 6 6",
  forward: "M12 20V5 M5 12l7-7 7 7",
  backward: "M12 4v15 M19 12l-7 7-7-7",
  toBack: "M5 20h14 M12 3v13 M6 10l6 6 6-6",
};

export type WheelIconName = keyof typeof paths;

export function WheelIcon({ name }: { name: WheelIconName }) {
  return (
    <svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} strokeDasharray={name === "run" ? "4 3" : undefined} />
    </svg>
  );
}
