import type { Lang } from "./types";

export interface OverviewCopy {
  navLabel: string;
  sections: { dashboard: string; users: string; payments: string; offers: string; drills: string; team: string; services: string; stats: string; clubs: string; newsletter: string; social: string };
  loading: string;
  failed: string;
  retry: string;
  period: string;
  days: (n: number) => string;
  todo: string;
  toReview: (n: number) => string;
  toReviewHint: string;
  toApprove: (n: number) => string;
  toApproveHint: string;
  nothing: string;
  outdated: (title: string) => string;
  outdatedHint: (code: string) => string;
  noCode: string;
  noCodeHint: string;
  oneDevice: string;
  oneDeviceHint: string;
  open: string;
  turnOn: string;
  numbers: string;
  accounts: string;
  inPeriod: (n: number) => string;
  active: string;
  activeHint: (days: number) => string;
  activeSince: (date: string) => string;
  notYet: string;
  paying: string;
  payingHint: string;
  revenue: string;
  journey: string;
  journeyHint: string;
  steps: [string, string, string, string];
  idle: (n: number) => string;
  showIdle: string;
  newAccounts: string;
  week: (from: string, to: string, n: number) => string;
  changes: string;
  noChanges: string;
  actions: Record<string, string>;
  search: string;
  show: string;
  filters: { all: string; free: string; paid: string; idle: string };
  found: (n: number) => string;
  person: string;
  plan: string;
  joined: string;
  seen: string;
  boards: string;
  plans: Record<string, string>;
  never: string;
  previous: string;
  next: string;
  page: (n: number, of: number) => string;
  card: string;
  close: string;
  signIn: string;
  club: string;
  noClub: string;
  clubOwner: string;
  providers: Record<string, string>;
  lastSignIn: string;
  private: string;
  link: { title: string; hint: string; address: string; reason: string; off: string; confirm: string; done: string; missing: string; wrong: string };
}

export const OVERVIEW_COPY: Record<Lang, OverviewCopy> = {
  pl: {
    navLabel: "Działy panelu",
    sections: { dashboard: "Pulpit", users: "Użytkownicy", payments: "Płatności", offers: "Oferty", drills: "Ćwiczenia", team: "Zespół", services: "Usługi", clubs: "Kluby", newsletter: "Newsletter", social: "Social Media", stats: "Statystyki" },
    loading: "Wczytywanie…",
    failed: "Nie udało się wczytać danych.",
    retry: "Spróbuj ponownie",
    period: "Okres",
    days: (n) => `${n} dni`,
    todo: "Do załatwienia",
    toReview: (n) => `Ćwiczenia do sprawdzenia: ${n}`,
    toReviewHint: "Przysłane przez zespół.",
    toApprove: (n) => `Wpisy do zatwierdzenia: ${n}`,
    toApproveHint: "Bez Twojej zgody nie wyjdą.",
    nothing: "Nic nie czeka.",
    outdated: (title) => `Na stronie jest starsza wersja: ${title}`,
    outdatedHint: (code) => `${code}, zmiany po publikacji`,
    noCode: "Włącz kod z telefonu",
    noCodeHint: "Panel chroni dziś tylko samo logowanie.",
    oneDevice: "Dodaj drugie urządzenie z kodem",
    oneDeviceHint: "Po utracie telefonu nie wejdziesz do panelu.",
    open: "Otwórz",
    turnOn: "Włącz",
    numbers: "Liczby",
    accounts: "Wszystkie konta",
    inPeriod: (n) => `+${n} w tym okresie`,
    active: "Aktywni",
    activeHint: (days) => `otworzyli TMC Studio w ciągu ${days} dni`,
    activeSince: (date) => `mierzymy od ${date}`,
    notYet: "Jeszcze nie mierzymy",
    paying: "Płacący",
    payingHint: "konta z planem Pro lub Team, także nadanym ręcznie",
    revenue: "Przychód miesięczny",
    journey: "Droga trenera",
    journeyHint: "Nowe konta z tego okresu",
    steps: ["Nowe konto", "Pierwsza tablica", "Animacja", "Płacący"],
    idle: (n) => `Nowe konta bez żadnej tablicy: ${n}.`,
    showIdle: "Pokaż konta bez tablic",
    newAccounts: "Nowe konta, 12 tygodni",
    week: (from, to, n) => `${from} do ${to}: ${n}`,
    changes: "Ostatnie zmiany w panelu",
    noChanges: "Brak zmian.",
    actions: { money_code_done: "Nowy kod rabatowy", money_code_end_done: "Wyłączony kod", money_refund_done: "Zwrot pieniędzy", money_cancel_done: "Anulowana subskrypcja", money_resume_done: "Przywrócona subskrypcja", team_roles_changed: "Zmienione role", drill_sent_to_review: "Wysłane do sprawdzenia", drill_returned: "Odesłane do poprawy", social_post_approved: "Zatwierdzony wpis", social_account_saved: "Zapisane konto społecznościowe", mfa_added: "Dodane urządzenie z kodem", mfa_removed: "Usunięte urządzenie z kodem", drill_published: "Opublikowane", drill_hidden: "Zdjęte ze strony", drill_draft_deleted: "Usunięty szkic", team_invited: "Zaproszenie do zespołu", team_joined: "Nowa osoba w zespole", team_removed: "Zabrany dostęp", team_invitation_cancelled: "Cofnięte zaproszenie", pro_granted: "Nadane Pro", grant_ended: "Zabrany nadany dostęp", club_access: "Dostęp dla klubu", club_seats: "Zmiana liczby miejsc", club_member_removed: "Usunięta osoba z klubu", club_created: "Założony klub", club_invited: "Klub czeka na opiekuna", club_member_invited: "Zaproszenie do klubu", club_invitation_revoked: "Cofnięte zaproszenie do klubu", newsletter_sent: "Wysłany newsletter", shared_link_removed: "Wyłączony link do animacji" },
    search: "Szukaj po nazwisku, e-mailu albo klubie",
    show: "Pokaż",
    filters: { all: "Wszyscy", free: "Darmowe", paid: "Płacący", idle: "Bez tablic" },
    found: (n) => `Osoby: ${n}`,
    person: "Osoba",
    plan: "Plan",
    joined: "Dołączył(a)",
    seen: "Ostatnio",
    boards: "Tablice",
    plans: { free: "Darmowe", pro: "Pro", team: "Team" },
    never: "brak danych",
    previous: "Poprzednie",
    next: "Następne",
    page: (n, of) => `Strona ${n} z ${of}`,
    card: "Karta użytkownika",
    close: "Zamknij",
    signIn: "Logowanie",
    club: "Klub",
    noClub: "brak",
    clubOwner: "opiekun",
    providers: { google: "Google", email: "E-mail" },
    lastSignIn: "Ostatnie logowanie",
    private: "Widzisz tylko liczbę tablic. Ich treść i dane zawodników zostają prywatne.",
    link: { title: "Link do animacji", hint: "Wyłącz zgłoszony link. Strona i obraz znikają od razu.", address: "Adres linku", reason: "Powód", off: "Wyłącz link", confirm: "Wyłączyć ten link? Nie da się go przywrócić.", done: "Link wyłączony.", missing: "Nie ma takiego działającego linku.", wrong: "To nie jest adres linku do animacji." },
  },
  en: {
    navLabel: "Panel sections",
    sections: { dashboard: "Dashboard", users: "Users", payments: "Payments", offers: "Offers", drills: "Drills", team: "Team", services: "Services", clubs: "Clubs", newsletter: "Newsletter", social: "Social Media", stats: "Statistics" },
    loading: "Loading…",
    failed: "Could not load the data.",
    retry: "Try again",
    period: "Period",
    days: (n) => `${n} days`,
    todo: "To do",
    toReview: (n) => `Drills to review: ${n}`,
    toReviewHint: "Sent by the team.",
    toApprove: (n) => `Posts to approve: ${n}`,
    toApproveHint: "They do not go out without you.",
    nothing: "Nothing is waiting.",
    outdated: (title) => `The site shows an older version: ${title}`,
    outdatedHint: (code) => `${code}, changed after publishing`,
    noCode: "Turn on the phone code",
    noCodeHint: "Today only the sign-in protects the panel.",
    oneDevice: "Add a second code device",
    oneDeviceHint: "Losing your phone would lock you out.",
    open: "Open",
    turnOn: "Turn on",
    numbers: "Numbers",
    accounts: "All accounts",
    inPeriod: (n) => `+${n} in this period`,
    active: "Active",
    activeHint: (days) => `opened TMC Studio in the last ${days} days`,
    activeSince: (date) => `measured since ${date}`,
    notYet: "Not measured yet",
    paying: "Paying",
    payingHint: "accounts on Pro or Team, granted ones included",
    revenue: "Monthly revenue",
    journey: "Coach journey",
    journeyHint: "Accounts created in this period",
    steps: ["New account", "First board", "Animation", "Paying"],
    idle: (n) => `New accounts without a board: ${n}.`,
    showIdle: "Show accounts without boards",
    newAccounts: "New accounts, 12 weeks",
    week: (from, to, n) => `${from} to ${to}: ${n}`,
    changes: "Latest panel changes",
    noChanges: "No changes.",
    actions: { money_code_done: "New discount code", money_code_end_done: "Code switched off", money_refund_done: "Refund", money_cancel_done: "Subscription cancelled", money_resume_done: "Subscription resumed", team_roles_changed: "Roles changed", drill_sent_to_review: "Sent for review", drill_returned: "Sent back", social_post_approved: "Post approved", social_account_saved: "Social account saved", mfa_added: "Code device added", mfa_removed: "Code device removed", drill_published: "Published", drill_hidden: "Taken off the site", drill_draft_deleted: "Draft deleted", team_invited: "Invitation sent", team_joined: "Joined the team", team_removed: "Access removed", team_invitation_cancelled: "Invitation cancelled", pro_granted: "Pro granted", grant_ended: "Granted access removed", club_access: "Club access", club_seats: "Seats changed", club_member_removed: "Removed from a club", club_created: "Club created", club_invited: "Club waiting for its owner", club_member_invited: "Invited to a club", club_invitation_revoked: "Club invitation withdrawn", newsletter_sent: "Newsletter sent", shared_link_removed: "Animation link turned off" },
    search: "Search by name, email or club",
    show: "Show",
    filters: { all: "Everyone", free: "Free", paid: "Paying", idle: "No boards" },
    found: (n) => `People: ${n}`,
    person: "Person",
    plan: "Plan",
    joined: "Joined",
    seen: "Last seen",
    boards: "Boards",
    plans: { free: "Free", pro: "Pro", team: "Team" },
    never: "no data",
    previous: "Previous",
    next: "Next",
    page: (n, of) => `Page ${n} of ${of}`,
    card: "User card",
    close: "Close",
    signIn: "Sign-in",
    club: "Club",
    noClub: "none",
    clubOwner: "owner",
    providers: { google: "Google", email: "Email" },
    lastSignIn: "Last sign-in",
    private: "You only see the number of boards. Their content and player data stay private.",
    link: { title: "Link to an animation", hint: "Turn off a reported link. The page and the picture are gone at once.", address: "Address of the link", reason: "Reason", off: "Turn link off", confirm: "Turn this link off? It cannot be brought back.", done: "The link is off.", missing: "There is no such working link.", wrong: "This is not the address of an animation link." },
  },
  es: {
    navLabel: "Secciones del panel",
    sections: { dashboard: "Resumen", users: "Usuarios", payments: "Pagos", offers: "Ofertas", drills: "Ejercicios", team: "Equipo", services: "Servicios", clubs: "Clubes", newsletter: "Newsletter", social: "Social Media", stats: "Estadísticas" },
    loading: "Cargando…",
    failed: "No se pudieron cargar los datos.",
    retry: "Reintentar",
    period: "Periodo",
    days: (n) => `${n} días`,
    todo: "Pendiente",
    toReview: (n) => `Ejercicios por revisar: ${n}`,
    toReviewHint: "Enviados por el equipo.",
    toApprove: (n) => `Publicaciones por aprobar: ${n}`,
    toApproveHint: "No salen sin tu aprobación.",
    nothing: "Nada pendiente.",
    outdated: (title) => `El sitio muestra una versión anterior: ${title}`,
    outdatedHint: (code) => `${code}, cambios tras publicar`,
    noCode: "Activa el código del teléfono",
    noCodeHint: "Hoy solo el inicio de sesión protege el panel.",
    oneDevice: "Añade un segundo dispositivo",
    oneDeviceHint: "Si pierdes el teléfono no podrás entrar.",
    open: "Abrir",
    turnOn: "Activar",
    numbers: "Cifras",
    accounts: "Todas las cuentas",
    inPeriod: (n) => `+${n} en este periodo`,
    active: "Activos",
    activeHint: (days) => `abrieron TMC Studio en ${days} días`,
    activeSince: (date) => `medimos desde ${date}`,
    notYet: "Aún no lo medimos",
    paying: "De pago",
    payingHint: "cuentas con Pro o Team, incluidos los concedidos",
    revenue: "Ingresos mensuales",
    journey: "Recorrido del entrenador",
    journeyHint: "Cuentas creadas en este periodo",
    steps: ["Cuenta nueva", "Primera pizarra", "Animación", "De pago"],
    idle: (n) => `Cuentas nuevas sin ninguna pizarra: ${n}.`,
    showIdle: "Ver cuentas sin pizarras",
    newAccounts: "Cuentas nuevas, 12 semanas",
    week: (from, to, n) => `${from} a ${to}: ${n}`,
    changes: "Últimos cambios en el panel",
    noChanges: "Sin cambios.",
    actions: { money_code_done: "Nuevo código de descuento", money_code_end_done: "Código desactivado", money_refund_done: "Reembolso", money_cancel_done: "Suscripción cancelada", money_resume_done: "Suscripción reanudada", team_roles_changed: "Roles cambiados", drill_sent_to_review: "Enviado a revisión", drill_returned: "Devuelto para corregir", social_post_approved: "Publicación aprobada", social_account_saved: "Cuenta social guardada", mfa_added: "Dispositivo con código añadido", mfa_removed: "Dispositivo con código quitado", drill_published: "Publicado", drill_hidden: "Retirado del sitio", drill_draft_deleted: "Borrador eliminado", team_invited: "Invitación enviada", team_joined: "Se unió al equipo", team_removed: "Acceso retirado", team_invitation_cancelled: "Invitación anulada", pro_granted: "Pro concedido", grant_ended: "Acceso concedido retirado", club_access: "Acceso para un club", club_seats: "Cambio de plazas", club_member_removed: "Persona retirada de un club", club_created: "Club creado", club_invited: "Club a la espera de responsable", club_member_invited: "Invitación a un club", club_invitation_revoked: "Invitación de club anulada", newsletter_sent: "Newsletter enviado", shared_link_removed: "Enlace a animación desactivado" },
    search: "Buscar por nombre, correo o club",
    show: "Mostrar",
    filters: { all: "Todos", free: "Gratis", paid: "De pago", idle: "Sin pizarras" },
    found: (n) => `Personas: ${n}`,
    person: "Persona",
    plan: "Plan",
    joined: "Alta",
    seen: "Última vez",
    boards: "Pizarras",
    plans: { free: "Gratis", pro: "Pro", team: "Team" },
    never: "sin datos",
    previous: "Anterior",
    next: "Siguiente",
    page: (n, of) => `Página ${n} de ${of}`,
    card: "Ficha de usuario",
    close: "Cerrar",
    signIn: "Acceso",
    club: "Club",
    noClub: "ninguno",
    clubOwner: "responsable",
    providers: { google: "Google", email: "Correo" },
    lastSignIn: "Último acceso",
    private: "Solo ves el número de pizarras. Su contenido y los datos de jugadores son privados.",
    link: { title: "Enlace a una animación", hint: "Desactiva un enlace denunciado. La página y la imagen desaparecen al instante.", address: "Dirección del enlace", reason: "Motivo", off: "Desactivar enlace", confirm: "¿Desactivar este enlace? No se puede recuperar.", done: "Enlace desactivado.", missing: "No existe ese enlace activo.", wrong: "No es la dirección de un enlace a una animación." },
  },
};
