import type { Lang } from "./types";
import type { PostStatus } from "./socialData";

export interface SocialCopy {
  add: string;
  week: string;
  previousWeek: string;
  nextWeek: string;
  emptyDay: string;
  results: string;
  post: string;
  visits: string;
  accounts: string;
  firstBoard: string;
  noResults: string;
  rule: string;
  sources: string;
  lastDays: (n: number) => string;
  unknown: string;
  sourceOff: string;
  todo: string;
  nothing: string;
  askPosted: (title: string) => string;
  askPostedHint: string;
  noCaption: (title: string) => string;
  open: string;
  links: string;
  status: Record<PostStatus, string>;
  channel: string;
  other: string;
  newPost: string;
  editPost: string;
  back: string;
  title: string;
  when: string;
  whenHint: string;
  target: string;
  targets: { animation: string; home: string; board: string; custom: string };
  address: string;
  badAddress: string;
  animation: string;
  noAnimation: string;
  animationHint: string;
  openAnimation: string;
  caption: string;
  code: string;
  codeUsed: string;
  codeHint: string;
  codeTaken: string;
  postedUrl: string;
  badUrl: string;
  preview: string;
  ready: string;
  copy: string;
  copyCaption: string;
  copied: string;
  save: string;
  saving: string;
  remove: string;
  confirmRemove: string;
  discard: string;
  saveFailed: string;
  selfPublish: string;
}

export const SOCIAL_COPY: Record<Lang, SocialCopy> = {
  pl: {
    add: "Nowa publikacja",
    week: "Plan tygodnia",
    previousWeek: "Poprzedni tydzień",
    nextWeek: "Następny tydzień",
    emptyDay: "Nic",
    results: "Która publikacja dała konta",
    post: "Publikacja",
    visits: "Wejścia",
    accounts: "Nowe konta",
    firstBoard: "Pierwsza tablica",
    noResults: "Nie ma jeszcze publikacji.",
    rule: "Konto liczy się do klikniętego linku z ostatnich 7 dni.",
    sources: "Skąd przyszły nowe konta",
    lastDays: (n) => `Ostatnie 30 dni, nowe konta: ${n}`,
    unknown: "Nie wiadomo",
    sourceOff: "Liczenie, z którego linku przyszło konto, jest wyłączone. Wejścia z linków liczą się już teraz.",
    todo: "Do zrobienia",
    nothing: "Nic nie czeka.",
    askPosted: (title) => `Czy „${title}” już wisi?`,
    askPostedHint: "Termin minął. Wklej adres publikacji.",
    noCaption: (title) => `„${title}” nie ma opisu`,
    open: "Otwórz",
    links: "Linki bez terminu",
    status: { published: "Opublikowane", waiting: "Wklej adres", "no-caption": "Brak opisu", ready: "Gotowe" },
    channel: "Kanał",
    other: "Inne",
    newPost: "Nowa publikacja",
    editPost: "Publikacja",
    back: "← Social Media",
    title: "Nazwa",
    when: "Termin",
    whenHint: "Bez terminu to sam link, na przykład na stronę Rondopedii.",
    target: "Dokąd prowadzi link",
    targets: { animation: "Ta animacja w TMC Studio", home: "Strona główna TMC Studio", board: "Nowa tablica", custom: "Inny adres z naszych stron" },
    address: "Adres",
    badAddress: "Tylko tmcstudio.app (np. /board) albo nasze strony, bez znaków ? i #.",
    animation: "Animacja",
    noAnimation: "Bez animacji",
    animationHint: "Na liście są animacje z linkiem utworzonym na Twoim koncie (w Studio: Udostępnij). Film zapisujesz w Studio.",
    openAnimation: "Otwórz animację",
    caption: "Opis",
    code: "Końcówka linku",
    codeUsed: "Ktoś już wszedł z tego linku, więc końcówka zostaje.",
    codeHint: "Małe litery, cyfry i myślnik.",
    codeTaken: "Taka końcówka już jest.",
    postedUrl: "Adres opublikowanego posta",
    badUrl: "Adres musi zaczynać się od https://",
    preview: "Podgląd",
    ready: "Gotowe do wrzucenia",
    copy: "Kopiuj link",
    copyCaption: "Kopiuj opis",
    copied: "Skopiowane",
    save: "Zapisz",
    saving: "Zapisywanie…",
    remove: "Usuń",
    confirmRemove: "Na pewno usuń",
    discard: "Zmiany nie są zapisane. Wyjść mimo to?",
    saveFailed: "Nie udało się zapisać. Spróbuj ponownie.",
    selfPublish: "Publikujesz sam, w Instagramie albo w planerze. Link w bio ustaw na tmcstudio.app/ig: stanie tam każda animacja po swoim terminie.",
  },
  en: {
    add: "New post",
    week: "This week’s plan",
    previousWeek: "Previous week",
    nextWeek: "Next week",
    emptyDay: "Nothing",
    results: "Which post brought accounts",
    post: "Post",
    visits: "Visits",
    accounts: "New accounts",
    firstBoard: "First board",
    noResults: "No posts yet.",
    rule: "An account counts for the link clicked in the last 7 days.",
    sources: "Where new accounts came from",
    lastDays: (n) => `Last 30 days, new accounts: ${n}`,
    unknown: "Unknown",
    sourceOff: "Linking accounts to links is switched off. Visits from links are counted already.",
    todo: "To do",
    nothing: "Nothing is waiting.",
    askPosted: (title) => `Is “${title}” already up?`,
    askPostedHint: "Its time has passed. Paste the address of the post.",
    noCaption: (title) => `“${title}” has no caption`,
    open: "Open",
    links: "Links without a date",
    status: { published: "Published", waiting: "Paste address", "no-caption": "No caption", ready: "Ready" },
    channel: "Channel",
    other: "Other",
    newPost: "New post",
    editPost: "Post",
    back: "← Social Media",
    title: "Name",
    when: "Date and time",
    whenHint: "Without a date it is only a link, for example for a Rondopedia page.",
    target: "Where the link leads",
    targets: { animation: "This animation in TMC Studio", home: "TMC Studio home page", board: "New board", custom: "Another address of our sites" },
    address: "Address",
    badAddress: "Only tmcstudio.app (for example /board) or our sites, without ? and #.",
    animation: "Animation",
    noAnimation: "No animation",
    animationHint: "The list holds animations with a link made on your account (in Studio: Share). Export the video in Studio.",
    openAnimation: "Open animation",
    caption: "Caption",
    code: "End of the link",
    codeUsed: "Somebody has used this link, so its end stays.",
    codeHint: "Lowercase letters, digits and hyphens.",
    codeTaken: "This end is taken.",
    postedUrl: "Address of the published post",
    badUrl: "The address must start with https://",
    preview: "Preview",
    ready: "Ready to post",
    copy: "Copy link",
    copyCaption: "Copy caption",
    copied: "Copied",
    save: "Save",
    saving: "Saving…",
    remove: "Delete",
    confirmRemove: "Really delete",
    discard: "Your changes are not saved. Leave anyway?",
    saveFailed: "Could not save. Try again.",
    selfPublish: "You publish yourself, in Instagram or a planner. Set the bio link to tmcstudio.app/ig: every animation appears there after its time.",
  },
  es: {
    add: "Nueva publicación",
    week: "Plan de la semana",
    previousWeek: "Semana anterior",
    nextWeek: "Semana siguiente",
    emptyDay: "Nada",
    results: "Qué publicación trajo cuentas",
    post: "Publicación",
    visits: "Visitas",
    accounts: "Cuentas nuevas",
    firstBoard: "Primera pizarra",
    noResults: "Todavía no hay publicaciones.",
    rule: "La cuenta se atribuye al enlace pulsado en los últimos 7 días.",
    sources: "De dónde llegaron las cuentas nuevas",
    lastDays: (n) => `Últimos 30 días, cuentas nuevas: ${n}`,
    unknown: "Desconocido",
    sourceOff: "La atribución de cuentas a enlaces está desactivada. Las visitas de los enlaces ya se cuentan.",
    todo: "Pendiente",
    nothing: "Nada pendiente.",
    askPosted: (title) => `¿Ya está publicado «${title}»?`,
    askPostedHint: "Ha pasado su hora. Pega la dirección de la publicación.",
    noCaption: (title) => `«${title}» no tiene texto`,
    open: "Abrir",
    links: "Enlaces sin fecha",
    status: { published: "Publicado", waiting: "Pega la dirección", "no-caption": "Sin texto", ready: "Listo" },
    channel: "Canal",
    other: "Otro",
    newPost: "Nueva publicación",
    editPost: "Publicación",
    back: "← Social Media",
    title: "Nombre",
    when: "Fecha y hora",
    whenHint: "Sin fecha es solo un enlace, por ejemplo para una página de Rondopedia.",
    target: "A dónde lleva el enlace",
    targets: { animation: "Esta animación en TMC Studio", home: "Página principal de TMC Studio", board: "Pizarra nueva", custom: "Otra dirección de nuestros sitios" },
    address: "Dirección",
    badAddress: "Solo tmcstudio.app (por ejemplo /board) o nuestros sitios, sin ? ni #.",
    animation: "Animación",
    noAnimation: "Sin animación",
    animationHint: "En la lista están las animaciones con enlace creado en tu cuenta (en Studio: Compartir). El vídeo se exporta en Studio.",
    openAnimation: "Abrir animación",
    caption: "Texto",
    code: "Final del enlace",
    codeUsed: "Alguien ya ha usado este enlace, así que el final no cambia.",
    codeHint: "Minúsculas, cifras y guiones.",
    codeTaken: "Ese final ya existe.",
    postedUrl: "Dirección de la publicación",
    badUrl: "La dirección debe empezar por https://",
    preview: "Vista previa",
    ready: "Listo para publicar",
    copy: "Copiar enlace",
    copyCaption: "Copiar texto",
    copied: "Copiado",
    save: "Guardar",
    saving: "Guardando…",
    remove: "Eliminar",
    confirmRemove: "Eliminar de verdad",
    discard: "Los cambios no están guardados. ¿Salir de todos modos?",
    saveFailed: "No se pudo guardar. Inténtalo de nuevo.",
    selfPublish: "Publicas tú, en Instagram o en un planificador. Pon en la bio tmcstudio.app/ig: cada animación aparece allí después de su hora.",
  },
};
