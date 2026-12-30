/** Ready texts of a post made from a published drill. Templates only: nothing is translated by guessing. */
import { CHOICES, choiceLabel } from "./fields";
import type { Channel, SocialDrill } from "./socialData";
import { DRILL_URLS, type Draft, type Lang } from "./types";

const WORDS: Record<Lang, { bio: string; tags: string; more: string; players: (n: string) => string }> = {
  pl: { bio: "Pełny opis: link w bio.", tags: "#trening #pilkanozna #trener", more: "Diagram i wskazówki:", players: (n) => `Zawodnicy: ${n}` },
  en: { bio: "Full description: link in bio.", tags: "#soccer #football #coaching", more: "Diagram and coaching points:", players: (n) => `Players: ${n}` },
  es: { bio: "Descripción completa: enlace en la bio.", tags: "#futbol #entrenador #entrenamiento", more: "Diagrama y claves:", players: (n) => `Jugadores: ${n}` },
};

export const drillPage = (drill: Pick<SocialDrill, "kind" | "slug">) => `${DRILL_URLS[drill.kind]}${drill.slug}/`;

function label(drill: SocialDrill, field: "goal" | "zone", lang: Lang): string {
  const choice = CHOICES[drill.kind].find((item) => item.field === field);
  // A rondo's zone is typed text (for example its size), not a dictionary code.
  if (!choice) return (drill[field] ?? "").trim();
  return choiceLabel(choice, { [field]: drill[field] } as unknown as Draft, lang);
}

/**
 * A Premium drill gives its title and goal only. `link` is the short link that will be counted.
 */
export function caption(drill: SocialDrill, channel: Channel, lang: Lang, link: string): string {
  const words = WORDS[lang];
  const premium = drill.access === "premium";
  const goal = label(drill, "goal", lang);
  const facts = premium ? "" : [drill.players && words.players(drill.players), label(drill, "zone", lang)].filter(Boolean).join(", ");
  // The description is written in Polish, so only the Polish text takes its first sentence.
  const lead = !premium && lang === "pl" ? (/^[\s\S]*?[.!?](\s|$)/.exec(drill.description)?.[0] ?? drill.description).trim() : "";
  const lines = (...parts: string[]) => parts.filter(Boolean).join("\n\n");
  if (channel === "x") return lines(drill.title, `${goal ? `${goal}\n` : ""}${link}`);
  if (channel === "tiktok") return [drill.title, goal, words.tags].filter(Boolean).join(" · ");
  if (channel === "instagram") return lines(drill.title, [goal, facts].filter(Boolean).join("\n"), lead, words.bio, words.tags);
  return lines(drill.title, [goal, facts].filter(Boolean).join("\n"), lead, `${words.more}\n${link}`);
}
