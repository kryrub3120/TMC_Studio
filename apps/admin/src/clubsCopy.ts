import type { Lang } from "./types";

export interface ClubsCopy {
  clubs: string;
  none: string;
  owner: string;
  teamPlan: string;
  granted: (date: string) => string;
  noAccess: string;
  seats: (used: number, limit: number) => string;
  seatLimit: string;
  save: string;
  remove: string;
  confirmRemove: (name: string) => string;
  pending: (n: number) => string;
  giveAccess: string;
  givePro: string;
  days: (n: number) => string;
  year: string;
  reason: string;
  grant: string;
  takeBack: string;
  confirmTakeBack: string;
  grantedPro: (date: string, reason: string) => string;
  until: (date: string) => string;
  expiring: (name: string) => string;
  failed: string;
  note: string;
}

export const CLUBS_COPY: Record<Lang, ClubsCopy> = {
  pl: {
    clubs: "Kluby",
    none: "Nie ma jeszcze żadnego klubu. Klub zakłada w TMC Studio osoba z planem Zespół.",
    owner: "opiekun",
    teamPlan: "Plan Zespół opiekuna",
    granted: (date) => `Dostęp nadany do ${date}`,
    noAccess: "Bez dostępu",
    seats: (used, limit) => `Miejsca: ${used} z ${limit}`,
    seatLimit: "Liczba miejsc",
    save: "Zapisz",
    remove: "Usuń z klubu",
    confirmRemove: (name) => `Usunąć z klubu: ${name}? Tablice tej osoby zostają.`,
    pending: (n) => `Czekające zaproszenia: ${n}`,
    giveAccess: "Nadaj klubowi dostęp",
    givePro: "Nadaj Pro ręcznie",
    days: (n) => `${n} dni`,
    year: "Rok",
    reason: "Powód (trafia do dziennika)",
    grant: "Nadaj",
    takeBack: "Zabierz nadany dostęp",
    confirmTakeBack: "Zabrać nadany dostęp? Działa od razu.",
    grantedPro: (date, reason) => `Pro nadane ręcznie do ${date}. Powód: ${reason}`,
    until: (date) => `do ${date}`,
    expiring: (name) => `${name} traci dostęp w ciągu 7 dni`,
    failed: "Nie udało się zapisać zmiany.",
    note: "Ręczne Pro nie zmienia płatności w Stripe i samo wygasa.",
  },
  en: {
    clubs: "Clubs",
    none: "No clubs yet. A person on the Team plan creates one in TMC Studio.",
    owner: "owner",
    teamPlan: "Owner's Team plan",
    granted: (date) => `Access granted until ${date}`,
    noAccess: "No access",
    seats: (used, limit) => `Seats: ${used} of ${limit}`,
    seatLimit: "Number of seats",
    save: "Save",
    remove: "Remove from club",
    confirmRemove: (name) => `Remove ${name} from the club? Their boards stay.`,
    pending: (n) => `Waiting invitations: ${n}`,
    giveAccess: "Give the club access",
    givePro: "Grant Pro by hand",
    days: (n) => `${n} days`,
    year: "A year",
    reason: "Reason (kept in the log)",
    grant: "Grant",
    takeBack: "Remove granted access",
    confirmTakeBack: "Remove the granted access? It takes effect at once.",
    grantedPro: (date, reason) => `Pro granted by hand until ${date}. Reason: ${reason}`,
    until: (date) => `until ${date}`,
    expiring: (name) => `${name} loses access within 7 days`,
    failed: "Could not save the change.",
    note: "Manual Pro does not change anything in Stripe and ends by itself.",
  },
  es: {
    clubs: "Clubes",
    none: "Todavía no hay clubes. Los crea en TMC Studio quien tiene el plan Equipo.",
    owner: "responsable",
    teamPlan: "Plan Equipo del responsable",
    granted: (date) => `Acceso concedido hasta ${date}`,
    noAccess: "Sin acceso",
    seats: (used, limit) => `Plazas: ${used} de ${limit}`,
    seatLimit: "Número de plazas",
    save: "Guardar",
    remove: "Quitar del club",
    confirmRemove: (name) => `¿Quitar a ${name} del club? Sus pizarras se conservan.`,
    pending: (n) => `Invitaciones pendientes: ${n}`,
    giveAccess: "Dar acceso al club",
    givePro: "Conceder Pro a mano",
    days: (n) => `${n} días`,
    year: "Un año",
    reason: "Motivo (queda en el registro)",
    grant: "Conceder",
    takeBack: "Quitar el acceso concedido",
    confirmTakeBack: "¿Quitar el acceso concedido? Se aplica al momento.",
    grantedPro: (date, reason) => `Pro concedido a mano hasta ${date}. Motivo: ${reason}`,
    until: (date) => `hasta ${date}`,
    expiring: (name) => `${name} pierde el acceso en 7 días`,
    failed: "No se pudo guardar el cambio.",
    note: "El Pro manual no cambia nada en Stripe y caduca solo.",
  },
};
