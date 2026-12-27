import type { Lang } from "./types";

export interface OpsCopy {
  payments: string;
  services: string;
  openStripe: string;
  readAt: (time: string) => string;
  stale: (time: string) => string;
  notConfigured: string;
  noAnswer: string;
  mrr: string;
  mrrHint: string;
  received: string;
  receivedHint: string;
  trials: string;
  trialsHint: (n: number) => string;
  failedPayments: string;
  cancellations: string;
  last30: string;
  events: string;
  filters: { all: string; paid: string; failed: string; out: string };
  noEvents: string;
  person: string;
  what: string;
  plan: string;
  amount: string;
  types: { paid: string; failed: string; refund: string; cancel: string };
  nextAttempt: (date: string) => string;
  accessUntil: (date: string) => string;
  unknownPerson: string;
  plans: Record<string, string>;
  readOnly: string;
  checkNow: string;
  checking: string;
  checkFailed: string;
  checkedAt: (time: string) => string;
  neverChecked: string;
  what2: string;
  state: string;
  history: string;
  uptime: string;
  states: { ok: string; warn: string; down: string; unknown: string };
  names: Record<string, string>;
  outdated: (n: number) => string;
  httpStatus: (status: number) => string;
  undelivered: (n: number) => string;
  mail: (sent: number, bounced: number) => string;
  chart: (percent: string) => string;
  noChart: string;
  manual: string;
  manualNotes: string[];
  todoFailed: (n: number) => string;
  todoFailedHint: string;
  todoService: (name: string) => string;
}

export const OPS_COPY: Record<Lang, OpsCopy> = {
  pl: {
    payments: "Płatności",
    services: "Usługi",
    openStripe: "Otwórz Stripe",
    readAt: (time) => `Prosto ze Stripe, odczyt ${time}`,
    stale: (time) => `Stripe nie odpowiada. Liczby z ${time}.`,
    notConfigured: "Brakuje klucza Stripe tylko do odczytu. Dodaje się go w Netlify (projekt TMC Studio) jako STRIPE_ADMIN_READONLY_KEY.",
    noAnswer: "Stripe nie odpowiada i nie ma wcześniejszego odczytu.",
    mrr: "Przychód miesięczny",
    mrrHint: "aktywne plany, roczne przez 12, bez prób i rabatów",
    received: "Wpłynęło w tym miesiącu",
    receivedHint: "razem z planami rocznymi, po zwrotach",
    trials: "Okres próbny",
    trialsHint: (n) => `kończy się w 7 dni: ${n}`,
    failedPayments: "Nieudane płatności",
    cancellations: "Rezygnacje",
    last30: "w 30 dni",
    events: "Ostatnie zdarzenia",
    filters: { all: "Wszystkie", paid: "Wpłaty", failed: "Nieudane", out: "Zwroty i rezygnacje" },
    noEvents: "Brak zdarzeń w ostatnich 30 dniach.",
    person: "Osoba",
    what: "Co się stało",
    plan: "Plan",
    amount: "Kwota",
    types: { paid: "Zapłacone", failed: "Płatność nie przeszła", refund: "Zwrot", cancel: "Rezygnacja" },
    nextAttempt: (date) => `następna próba ${date}`,
    accessUntil: (date) => `dostęp do ${date}`,
    unknownPerson: "Bez konta",
    plans: { pro: "Pro", team: "Zespół", pass: "Pass", rondo_premium: "Rondopedia Premium", throwin_premium: "Throwinpedia Premium", defence_premium: "Defensopedia Premium" },
    readOnly: "Zwrot i anulowanie robisz niżej. Zmiany kart i spory z bankiem zostają w Stripe.",
    checkNow: "Sprawdź teraz",
    checking: "Sprawdzam…",
    checkFailed: "Nie udało się uruchomić sprawdzenia.",
    checkedAt: (time) => `Sprawdzone ${time}`,
    neverChecked: "Jeszcze nic nie sprawdzono. Pierwsze sprawdzenie robi się samo co 5 minut po wdrożeniu.",
    what2: "Co",
    state: "Stan",
    history: "Ostatnie 30 dni",
    uptime: "Działało",
    states: { ok: "Działa", warn: "Uwaga", down: "Nie działa", unknown: "Nie sprawdzamy" },
    names: { "site:tmc": "TMC Studio", "site:rondo": "Rondopedia", "site:throwin": "Throwinpedia", "site:defence": "Defensopedia", "site:store": "Sklep", supabase: "Baza i logowanie", stripe: "Zdarzenia ze Stripe", postmark: "E-maile" },
    outdated: (n) => `Publikacje niewidoczne na stronie: ${n}`,
    httpStatus: (status) => `Odpowiedź ${status}`,
    undelivered: (n) => `Niedostarczone zdarzenia: ${n}`,
    mail: (sent, bounced) => `7 dni: wysłane ${sent}, odbite ${bounced}`,
    chart: (percent) => `Ostatnie 30 dni, działało ${percent}`,
    noChart: "Bez wykresu",
    manual: "Czego panel sam nie sprawdza",
    manualNotes: ["Kopie zapasowe: na planie Supabase Free nie ma automatycznych.", "Błędy w aplikacji: Sentry.", "Alarm mailem, gdy padnie sam panel: zewnętrzne monitorowanie (Sentry uptime)."],
    todoFailed: (n) => `Nieudane płatności: ${n}`,
    todoFailedHint: "Stripe ponawia próby",
    todoService: (name) => `Usługa wymaga uwagi: ${name}`,
  },
  en: {
    payments: "Payments",
    services: "Services",
    openStripe: "Open Stripe",
    readAt: (time) => `Straight from Stripe, read ${time}`,
    stale: (time) => `Stripe is not answering. Numbers from ${time}.`,
    notConfigured: "The read-only Stripe key is missing. It is added in Netlify (TMC Studio project) as STRIPE_ADMIN_READONLY_KEY.",
    noAnswer: "Stripe is not answering and there is no earlier read.",
    mrr: "Monthly revenue",
    mrrHint: "active plans, yearly divided by 12, without trials and discounts",
    received: "Received this month",
    receivedHint: "yearly plans included, after refunds",
    trials: "Trials",
    trialsHint: (n) => `ending within 7 days: ${n}`,
    failedPayments: "Failed payments",
    cancellations: "Cancellations",
    last30: "in 30 days",
    events: "Latest events",
    filters: { all: "All", paid: "Payments", failed: "Failed", out: "Refunds and cancellations" },
    noEvents: "No events in the last 30 days.",
    person: "Person",
    what: "What happened",
    plan: "Plan",
    amount: "Amount",
    types: { paid: "Paid", failed: "Payment failed", refund: "Refund", cancel: "Cancellation" },
    nextAttempt: (date) => `next attempt ${date}`,
    accessUntil: (date) => `access until ${date}`,
    unknownPerson: "No account",
    plans: { pro: "Pro", team: "Team", pass: "Pass", rondo_premium: "Rondopedia Premium", throwin_premium: "Throwinpedia Premium", defence_premium: "Defensopedia Premium" },
    readOnly: "Refunds and cancellation are below. Card changes and bank disputes stay in Stripe.",
    checkNow: "Check now",
    checking: "Checking…",
    checkFailed: "Could not run the check.",
    checkedAt: (time) => `Checked ${time}`,
    neverChecked: "Nothing checked yet. The first check runs by itself every 5 minutes after deployment.",
    what2: "What",
    state: "State",
    history: "Last 30 days",
    uptime: "Uptime",
    states: { ok: "Working", warn: "Attention", down: "Down", unknown: "Not checked" },
    names: { "site:tmc": "TMC Studio", "site:rondo": "Rondopedia", "site:throwin": "Throwinpedia", "site:defence": "Defensopedia", "site:store": "Store", supabase: "Database and sign-in", stripe: "Stripe events", postmark: "Email" },
    outdated: (n) => `Publications missing on the site: ${n}`,
    httpStatus: (status) => `Response ${status}`,
    undelivered: (n) => `Undelivered events: ${n}`,
    mail: (sent, bounced) => `7 days: ${sent} sent, ${bounced} bounced`,
    chart: (percent) => `Last 30 days, ${percent} uptime`,
    noChart: "No chart",
    manual: "What the panel does not check",
    manualNotes: ["Backups: the Supabase Free plan has no automatic ones.", "Application errors: Sentry.", "An email alarm when the panel itself is down: an external monitor (Sentry uptime)."],
    todoFailed: (n) => `Failed payments: ${n}`,
    todoFailedHint: "Stripe retries them",
    todoService: (name) => `Service needs attention: ${name}`,
  },
  es: {
    payments: "Pagos",
    services: "Servicios",
    openStripe: "Abrir Stripe",
    readAt: (time) => `Directo de Stripe, leído ${time}`,
    stale: (time) => `Stripe no responde. Cifras de ${time}.`,
    notConfigured: "Falta la clave de Stripe de solo lectura. Se añade en Netlify (proyecto TMC Studio) como STRIPE_ADMIN_READONLY_KEY.",
    noAnswer: "Stripe no responde y no hay una lectura anterior.",
    mrr: "Ingresos mensuales",
    mrrHint: "planes activos, anuales entre 12, sin pruebas ni descuentos",
    received: "Cobrado este mes",
    receivedHint: "con los planes anuales, tras reembolsos",
    trials: "Periodo de prueba",
    trialsHint: (n) => `terminan en 7 días: ${n}`,
    failedPayments: "Pagos fallidos",
    cancellations: "Bajas",
    last30: "en 30 días",
    events: "Últimos movimientos",
    filters: { all: "Todos", paid: "Cobros", failed: "Fallidos", out: "Reembolsos y bajas" },
    noEvents: "Sin movimientos en los últimos 30 días.",
    person: "Persona",
    what: "Qué pasó",
    plan: "Plan",
    amount: "Importe",
    types: { paid: "Pagado", failed: "El pago falló", refund: "Reembolso", cancel: "Baja" },
    nextAttempt: (date) => `próximo intento ${date}`,
    accessUntil: (date) => `acceso hasta ${date}`,
    unknownPerson: "Sin cuenta",
    plans: { pro: "Pro", team: "Equipo", pass: "Pass", rondo_premium: "Rondopedia Premium", throwin_premium: "Throwinpedia Premium", defence_premium: "Defensopedia Premium" },
    readOnly: "Los reembolsos y las cancelaciones están abajo. Las tarjetas y las disputas siguen en Stripe.",
    checkNow: "Comprobar ahora",
    checking: "Comprobando…",
    checkFailed: "No se pudo ejecutar la comprobación.",
    checkedAt: (time) => `Comprobado ${time}`,
    neverChecked: "Aún no se ha comprobado nada. La primera comprobación se hace sola cada 5 minutos tras el despliegue.",
    what2: "Qué",
    state: "Estado",
    history: "Últimos 30 días",
    uptime: "Disponibilidad",
    states: { ok: "Funciona", warn: "Atención", down: "Caído", unknown: "Sin comprobar" },
    names: { "site:tmc": "TMC Studio", "site:rondo": "Rondopedia", "site:throwin": "Throwinpedia", "site:defence": "Defensopedia", "site:store": "Tienda", supabase: "Base de datos y acceso", stripe: "Eventos de Stripe", postmark: "Correos" },
    outdated: (n) => `Publicaciones que no se ven en el sitio: ${n}`,
    httpStatus: (status) => `Respuesta ${status}`,
    undelivered: (n) => `Eventos sin entregar: ${n}`,
    mail: (sent, bounced) => `7 días: ${sent} enviados, ${bounced} rebotados`,
    chart: (percent) => `Últimos 30 días, disponibilidad ${percent}`,
    noChart: "Sin gráfico",
    manual: "Lo que el panel no comprueba",
    manualNotes: ["Copias de seguridad: el plan Free de Supabase no las hace.", "Errores de la aplicación: Sentry.", "Alarma por correo si cae el propio panel: un monitor externo (Sentry uptime)."],
    todoFailed: (n) => `Pagos fallidos: ${n}`,
    todoFailedHint: "Stripe vuelve a intentarlo",
    todoService: (name) => `Un servicio necesita atención: ${name}`,
  },
};
