/** Plain rules of the Social Media screen, kept apart so they can be tested. */
export const CHANNELS = ["instagram", "tiktok", "facebook", "x", "youtube", "rondopedia", "other"] as const;
export type Channel = (typeof CHANNELS)[number];

export const CHANNEL_NAMES: Record<Exclude<Channel, "other">, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  facebook: "Facebook",
  x: "X",
  youtube: "YouTube",
  rondopedia: "Rondopedia",
};

export const NETWORKS = ["instagram", "facebook", "x", "tiktok", "youtube"] as const;
export type Network = (typeof NETWORKS)[number];
export const BRANDS = ["tmc", "rondo", "throwin", "defence"] as const;
export type Brand = (typeof BRANDS)[number];
export const BRAND_NAMES: Record<Brand, string> = { tmc: "TMC", rondo: "Rondopedia", throwin: "Throwinpedia", defence: "Defensopedia" };
/** Longest caption each network takes. Channels without a limit of their own use the database's. */
export const NETWORK_MAX: Partial<Record<Channel, number>> = { instagram: 2200, facebook: 5000, x: 280, tiktok: 2200, youtube: 5000 };
export const maxLength = (channel: Channel) => NETWORK_MAX[channel] ?? 5000;

export interface SocialAccount {
  id: string;
  network: Network;
  handle: string;
  brand: Brand;
  enabled: boolean;
  /** Connected in Buffer, so the panel can publish there itself. */
  connected: boolean;
}
export const accountName = (account: Pick<SocialAccount, "network" | "handle">) => `${CHANNEL_NAMES[account.network]} @${account.handle}`;

/** A published drill, as far as a post may use it. A Premium drill has no description here. */
export interface SocialDrill {
  id: string;
  kind: "rondo" | "throwin" | "defence";
  title: string;
  access: "free" | "premium";
  code: string;
  slug: string;
  changedAt: string;
  players: string;
  zone: string;
  goal: string | null;
  description: string;
}

export const SITE = "https://tmcstudio.app";

export interface SocialPost {
  id: string;
  code: string;
  title: string;
  channel: Channel;
  scheduledAt: string | null;
  caption: string;
  target: string;
  animationId: string | null;
  postedUrl: string | null;
  hits: number;
  signups: number;
  boards: number;
  accountId?: string | null;
  campaign?: string | null;
  draftId?: string | null;
  lang?: "pl" | "en" | "es";
  approval?: "ok" | "waiting";
}

export interface SocialOverview {
  accounts_list?: SocialAccount[];
  drills?: SocialDrill[];
  posts: SocialPost[];
  animations: { id: string; title: string }[];
  /** Whether new accounts are linked to the post they came from. */
  sourceOn: boolean;
  /** New accounts of the last 30 days, and those of them with a known channel. */
  accounts: number;
  channels: Partial<Record<Channel, number>>;
}

export type PostStatus = "published" | "waiting" | "no-caption" | "ready";

/** What still has to happen to a post. A post without a date is only a link. */
export function statusOf(post: Pick<SocialPost, "postedUrl" | "scheduledAt" | "caption">, now: Date): PostStatus {
  if (post.postedUrl) return "published";
  if (post.scheduledAt && new Date(post.scheduledAt) <= now) return "waiting";
  return post.caption.trim() ? "ready" : "no-caption";
}

const SUFFIX: Record<Channel, string> = { instagram: "ig", tiktok: "tt", facebook: "fb", x: "x", youtube: "yt", rondopedia: "rondo", other: "link" };

/** A short, readable code from the title, not used by any other post. */
export function suggestCode(title: string, channel: Channel, taken: readonly string[]): string {
  const words = title
    .toLowerCase()
    .replace(/ł/g, "l")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  const base = words.join("-").slice(0, 24).replace(/-+$/, "") || "post";
  let code = `${base}-${SUFFIX[channel]}`;
  for (let n = 2; taken.includes(code); n += 1) code = `${base}-${SUFFIX[channel]}-${n}`;
  return code;
}

export const isCode = (value: string) => /^[a-z0-9][a-z0-9-]{1,39}$/.test(value);

/** Only our own pages, as the database requires. */
export const isTarget = (value: string) =>
  value.length <= 300 &&
  (/^\/([A-Za-z0-9._~-][A-Za-z0-9._~/-]*)?$/.test(value) ||
    /^https:\/\/(www\.)?(rondopedia\.com|throwinpedia\.com|defensopedia\.com|tacticsmadeclear\.store)(\/[A-Za-z0-9._~/-]*)?$/.test(value));

/** Monday to Sunday of the week that is `offset` weeks from `now`, in local time. */
export function weekOf(now: Date, offset = 0): Date[] {
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7) + offset * 7);
  return Array.from({ length: 7 }, (_, i) => new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i));
}

export const sameDay = (iso: string | null, day: Date) => iso !== null && new Date(iso).toDateString() === day.toDateString();

/** ISO time to the value of a datetime-local field, and back. */
export function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}
export const fromLocalInput = (value: string): string | null => (value ? new Date(value).toISOString() : null);
