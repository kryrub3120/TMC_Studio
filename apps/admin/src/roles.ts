import type { Section } from "./Overview";

/** Team roles. The main admin is "owner"; `null` is a drill editor added before the team screen. */
export const TEAM_ROLES = ["viewer", "support", "content", "newsletter"] as const;
export type TeamRole = (typeof TEAM_ROLES)[number];
export type Role = "owner" | TeamRole | null;

/** What each role sees. The server checks every read and change on its own. */
const SECTIONS_BY_ROLE: Record<"owner" | TeamRole, Section[]> = {
  owner: ["dashboard", "users", "clubs", "payments", "social", "newsletter", "drills", "team", "services"],
  viewer: ["dashboard", "users", "clubs", "newsletter", "services"],
  support: ["dashboard", "users", "clubs"],
  content: ["drills"],
  newsletter: ["newsletter"],
};

export function sectionsFor(role: Role): Section[] {
  return role ? SECTIONS_BY_ROLE[role] : ["drills"];
}
