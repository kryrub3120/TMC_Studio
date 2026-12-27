import type { Section } from "./Overview";

/** Team roles. The main admin is "owner"; `null` is a drill editor added before the team screen. */
export const TEAM_ROLES = ["viewer", "support", "content", "social", "newsletter"] as const;
export type TeamRole = (typeof TEAM_ROLES)[number];
export type Role = "owner" | TeamRole | null;

/** What each role sees. The server checks every read and change on its own. */
const SECTIONS_BY_ROLE: Record<"owner" | TeamRole, Section[]> = {
  owner: ["dashboard", "users", "clubs", "payments", "offers", "stats", "social", "newsletter", "drills", "team", "services"],
  viewer: ["dashboard", "users", "clubs", "stats", "newsletter", "services"],
  support: ["dashboard", "users", "clubs"],
  content: ["drills"],
  social: ["social"],
  newsletter: ["newsletter"],
};

/** One role, or all the roles of a person: they then see the sections of each. */
export function sectionsFor(role: Role | readonly TeamRole[]): Section[] {
  if (typeof role === "string") return SECTIONS_BY_ROLE[role];
  if (!role?.length) return ["drills"];
  const seen = new Set(role.flatMap((item) => SECTIONS_BY_ROLE[item]));
  return SECTIONS_BY_ROLE.owner.filter((section) => seen.has(section));
}
