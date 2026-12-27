import type { Lang } from "./types";

export interface ClubsCopy {
  clubs: string;
  kind: string;
  team: string;
  club: string;
  squadLimit: string;
  staffLimit: string;
  squadCount: (used: number, limit: number) => string;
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
  newClub: string;
  clubName: string;
  ownerEmail: string;
  noGrant: string;
  create: string;
  addPerson: string;
  email: string;
  invite: string;
  withdraw: string;
  invited: (email: string) => string;
  waiting: string;
  waitingNote: string;
  created: string;
  sent: (email: string) => string;
  notSent: string;
  linkLabel: string;
  refused: Record<"invalid-input" | "club-without-access" | "already-member" | "already-pending" | "no-seat", string>;
}

export const CLUBS_COPY: Record<Lang, ClubsCopy> = {
  pl: {
    clubs: "Kluby",
    kind: "Rodzaj",
    team: "Team",
    club: "Klub (osobne sztaby)",
    squadLimit: "Limit drużyn",
    staffLimit: "Osób w sztabie",
    squadCount: (used, limit) => `Drużyny: ${used} z ${limit}`,
    none: "Nie ma jeszcze żadnego klubu. Załóż go tutaj albo w TMC Studio (plan Team).",
    owner: "opiekun",
    teamPlan: "Plan Team opiekuna",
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
    newClub: "Nowy klub",
    clubName: "Nazwa klubu",
    ownerEmail: "Adres opiekuna",
    noGrant: "Bez nadawania",
    create: "Załóż klub",
    addPerson: "Dodaj osobę",
    email: "Adres e-mail",
    invite: "Zaproś",
    withdraw: "Cofnij zaproszenie",
    invited: (email) => `${email} (zaproszenie czeka)`,
    waiting: "Kluby czekające na opiekuna",
    waitingNote: "Klub powstanie, gdy opiekun przyjmie zaproszenie.",
    created: "Klub założony. Opiekun ma już konto, więc widzi go od razu.",
    sent: (email) => `Zaproszenie wysłane na ${email}.`,
    notSent: "Zaproszenie zapisane, ale e-mail nie wyszedł. Prześlij link samodzielnie.",
    linkLabel: "Link z zaproszeniem",
    refused: {
      "invalid-input": "Sprawdź adres i pozostałe pola.",
      "club-without-access": "Klub nie ma dostępu. Najpierw go nadaj.",
      "already-member": "Ta osoba już jest w klubie.",
      "already-pending": "Zaproszenie na ten adres już czeka.",
      "no-seat": "Brak wolnych miejsc. Zwiększ limit.",
    },
  },
  en: {
    clubs: "Clubs",
    kind: "Kind",
    team: "Team",
    club: "Club (separate staffs)",
    squadLimit: "Squad limit",
    staffLimit: "Staff per squad",
    squadCount: (used, limit) => `Squads: ${used} of ${limit}`,
    none: "No clubs yet. Create one here, or a person on the Team plan creates it in TMC Studio.",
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
    newClub: "New club",
    clubName: "Club name",
    ownerEmail: "Owner's e-mail",
    noGrant: "No granted access",
    create: "Create club",
    addPerson: "Add a person",
    email: "E-mail address",
    invite: "Invite",
    withdraw: "Withdraw invitation",
    invited: (email) => `${email} (invitation waiting)`,
    waiting: "Clubs waiting for their owner",
    waitingNote: "The club is created when the owner accepts the invitation.",
    created: "Club created. The owner has an account, so they see it at once.",
    sent: (email) => `Invitation sent to ${email}.`,
    notSent: "The invitation is saved, but the e-mail did not go out. Send the link yourself.",
    linkLabel: "Invitation link",
    refused: {
      "invalid-input": "Check the address and the other fields.",
      "club-without-access": "The club has no access. Grant it first.",
      "already-member": "This person is already in the club.",
      "already-pending": "An invitation to this address is already waiting.",
      "no-seat": "No free seat. Raise the limit.",
    },
  },
  es: {
    clubs: "Clubes",
    kind: "Tipo",
    team: "Team",
    club: "Club (cuerpos técnicos separados)",
    squadLimit: "Límite de equipos",
    staffLimit: "Personas por cuerpo técnico",
    squadCount: (used, limit) => `Equipos: ${used} de ${limit}`,
    none: "Todavía no hay clubes. Créalo aquí o en TMC Studio con el plan Team.",
    owner: "responsable",
    teamPlan: "Plan Team del responsable",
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
    newClub: "Nuevo club",
    clubName: "Nombre del club",
    ownerEmail: "Correo del responsable",
    noGrant: "Sin acceso concedido",
    create: "Crear club",
    addPerson: "Añadir persona",
    email: "Correo electrónico",
    invite: "Invitar",
    withdraw: "Anular invitación",
    invited: (email) => `${email} (invitación pendiente)`,
    waiting: "Clubes a la espera de su responsable",
    waitingNote: "El club se crea cuando el responsable acepta la invitación.",
    created: "Club creado. El responsable ya tiene cuenta y lo ve al momento.",
    sent: (email) => `Invitación enviada a ${email}.`,
    notSent: "La invitación está guardada, pero el correo no salió. Envía tú el enlace.",
    linkLabel: "Enlace de invitación",
    refused: {
      "invalid-input": "Revisa la dirección y los demás campos.",
      "club-without-access": "El club no tiene acceso. Concédelo primero.",
      "already-member": "Esta persona ya está en el club.",
      "already-pending": "Ya hay una invitación pendiente para esta dirección.",
      "no-seat": "No quedan plazas. Sube el límite.",
    },
  },
};
