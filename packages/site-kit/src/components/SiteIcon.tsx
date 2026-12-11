const paths = {
  search: <><circle cx="11" cy="11" r="6" /><path d="m16 16 4 4" /></>,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  grid: <><rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><rect x="14" y="14" width="6" height="6" rx="1" /></>,
  heart: <path d="M20.8 8.6c0 3.8-8.8 9.4-8.8 9.4s-8.8-5.6-8.8-9.4a4.5 4.5 0 0 1 8.8-1 4.5 4.5 0 0 1 8.8 1Z" />,
  user: <><circle cx="12" cy="7" r="3" /><path d="M5 21v-2a7 7 0 0 1 14 0v2" /></>,
  filter: <path d="M4 6h16M7 12h10m-7 6h4" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.6l6.2-.9Z" />,
  chevron: <path d="m6 9 6 6 6-6" />,
  rss: <><path d="M5 19a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" /><path d="M5 12a7 7 0 0 1 7 7M5 5a14 14 0 0 1 14 14" /></>,
  studio: <><rect x="3" y="5" width="18" height="14" rx="1" /><path d="M12 5v14M3 9h3v6H3m18-6h-3v6h3M7 15l4-4 3 2 3-4" /></>,
};

export type SiteIconName = keyof typeof paths;

export function SiteIcon({ name, filled = false }: { name: SiteIconName; filled?: boolean }) {
  return (
    <svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
      {paths[name]}
    </svg>
  );
}
