import type { TeamRole } from "./roles";
import type { Lang } from "./types";

export interface TeamCopy {
  team: string;
  edit: string;
  saveRoles: string;
  roles: Record<TeamRole, { name: string; does: string }>;
  invite: string;
  email: string;
  what: string;
  send: string;
  sending: string;
  cancel: string;
  sent: (email: string) => string;
  notSent: string;
  linkLabel: string;
  copyLink: string;
  copied: string;
  badEmail: string;
  inviteFailed: string;
  members: string;
  noMembers: string;
  pending: string;
  since: (date: string) => string;
  until: (date: string) => string;
  remove: string;
  confirmRemove: (name: string) => string;
  cancelInvite: string;
  failed: string;
  sees: string;
  preview: string;
  previewing: (role: string) => string;
  back: string;
  onlyYou: string;
  invitationInvalid: string;
  nothingYet: string;
}

export const TEAM_COPY: Record<Lang, TeamCopy> = {
  pl: {
    team: "Zespół",
    edit: "Zmień role",
    saveRoles: "Zapisz role",
    roles: {
      viewer: { name: "Podgląd", does: "Widzi pulpit, użytkowników, kluby, statystyki, newsletter i usługi. Niczego nie zmienia, nie widzi kwot." },
      support: { name: "Obsługa", does: "Nadaje Pro i prowadzi kluby, bez kwot." },
      content: { name: "Treści", does: "Tworzy i poprawia ćwiczenia. Publikujesz Ty." },
      social: { name: "Social media", does: "Przygotowuje i planuje wpisy. Bez Twojej zgody nic nie jest zatwierdzone." },
      newsletter: { name: "Newsletter", does: "Pisze i wysyła newsletter. Nie widzi adresów." },
    },
    invite: "Daj komuś dostęp",
    email: "E-mail",
    what: "Co ma robić",
    send: "Wyślij zaproszenie",
    sending: "Wysyłanie…",
    cancel: "Anuluj",
    sent: (email) => `Zaproszenie wysłane na ${email}. Działa 7 dni i tylko raz.`,
    notSent: "E-mail nie wyszedł. Skopiuj link i wyślij go samodzielnie.",
    linkLabel: "Link z zaproszenia",
    copyLink: "Kopiuj link",
    copied: "Skopiowane",
    badEmail: "Sprawdź adres. Siebie zaprosić nie można.",
    inviteFailed: "Nie udało się wysłać zaproszenia.",
    members: "W zespole",
    noMembers: "Na razie tylko Ty.",
    pending: "Czekające zaproszenia",
    since: (date) => `od ${date}`,
    until: (date) => `ważne do ${date}`,
    remove: "Zabierz dostęp",
    confirmRemove: (name) => `Zabrać dostęp: ${name}? Działa od razu.`,
    cancelInvite: "Cofnij zaproszenie",
    failed: "Nie udało się zapisać zmiany.",
    sees: "Co widzi każda rola",
    preview: "Zobacz panel",
    previewing: (role) => `Tak widzi panel rola: ${role}`,
    back: "Wróć do swojego widoku",
    onlyYou: "Przychód, zespół i nadawanie ról widzisz tylko Ty.",
    invitationInvalid: "Ten link zaproszenia nie działa: jest zużyty, nieważny albo dla innego adresu.",
    nothingYet: "Ten dział pojawi się później.",
  },
  en: {
    team: "Team",
    edit: "Change roles",
    saveRoles: "Save roles",
    roles: {
      viewer: { name: "Viewer", does: "Sees the dashboard, users, clubs, statistics, newsletter and services. Changes nothing, sees no amounts." },
      support: { name: "Support", does: "Grants Pro and looks after clubs, without amounts." },
      content: { name: "Content", does: "Creates and edits drills. You publish." },
      social: { name: "Social media", does: "Prepares and plans posts. Nothing is approved without you." },
      newsletter: { name: "Newsletter", does: "Writes and sends the newsletter. Sees no addresses." },
    },
    invite: "Give someone access",
    email: "Email",
    what: "What they do",
    send: "Send invitation",
    sending: "Sending…",
    cancel: "Cancel",
    sent: (email) => `Invitation sent to ${email}. It works for 7 days, once.`,
    notSent: "The email did not go out. Copy the link and send it yourself.",
    linkLabel: "Invitation link",
    copyLink: "Copy link",
    copied: "Copied",
    badEmail: "Check the address. You cannot invite yourself.",
    inviteFailed: "Could not send the invitation.",
    members: "In the team",
    noMembers: "Only you so far.",
    pending: "Waiting invitations",
    since: (date) => `since ${date}`,
    until: (date) => `valid until ${date}`,
    remove: "Remove access",
    confirmRemove: (name) => `Remove access for ${name}? It takes effect at once.`,
    cancelInvite: "Cancel invitation",
    failed: "Could not save the change.",
    sees: "What each role sees",
    preview: "See the panel",
    previewing: (role) => `This is the panel for the role: ${role}`,
    back: "Back to your view",
    onlyYou: "Only you see revenue, the team and role changes.",
    invitationInvalid: "This invitation link does not work: it is used, expired or meant for another address.",
    nothingYet: "This section arrives later.",
  },
  es: {
    team: "Equipo",
    edit: "Cambiar roles",
    saveRoles: "Guardar roles",
    roles: {
      viewer: { name: "Lectura", does: "Ve el resumen, usuarios, clubes, estadísticas, newsletter y servicios. No cambia nada ni ve importes." },
      support: { name: "Soporte", does: "Concede Pro y gestiona los clubes, sin importes." },
      content: { name: "Contenidos", does: "Crea y edita ejercicios. Tú publicas." },
      social: { name: "Redes sociales", does: "Prepara y planifica publicaciones. Nada se aprueba sin ti." },
      newsletter: { name: "Newsletter", does: "Escribe y envía el newsletter. No ve las direcciones." },
    },
    invite: "Dar acceso a alguien",
    email: "Correo",
    what: "Qué va a hacer",
    send: "Enviar invitación",
    sending: "Enviando…",
    cancel: "Cancelar",
    sent: (email) => `Invitación enviada a ${email}. Vale 7 días y una sola vez.`,
    notSent: "El correo no salió. Copia el enlace y envíalo tú.",
    linkLabel: "Enlace de invitación",
    copyLink: "Copiar enlace",
    copied: "Copiado",
    badEmail: "Revisa la dirección. No puedes invitarte a ti.",
    inviteFailed: "No se pudo enviar la invitación.",
    members: "En el equipo",
    noMembers: "De momento solo tú.",
    pending: "Invitaciones pendientes",
    since: (date) => `desde ${date}`,
    until: (date) => `válida hasta ${date}`,
    remove: "Quitar acceso",
    confirmRemove: (name) => `¿Quitar el acceso a ${name}? Se aplica al momento.`,
    cancelInvite: "Anular invitación",
    failed: "No se pudo guardar el cambio.",
    sees: "Qué ve cada rol",
    preview: "Ver el panel",
    previewing: (role) => `Así ve el panel el rol: ${role}`,
    back: "Volver a tu vista",
    onlyYou: "Solo tú ves los ingresos, el equipo y los roles.",
    invitationInvalid: "Este enlace de invitación no funciona: está usado, caducado o es para otra dirección.",
    nothingYet: "Esta sección llegará más adelante.",
  },
};
