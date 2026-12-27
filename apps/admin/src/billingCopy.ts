import type { Lang } from "./types";

export interface BillingCopy {
  title: string;
  hint: string;
  email: string;
  find: string;
  notFound: string;
  subscriptions: string;
  noSubscriptions: string;
  until: (date: string) => string;
  endsAt: (date: string) => string;
  cancel: string;
  resume: string;
  confirmCancel: string;
  invoices: string;
  noInvoices: string;
  left: (amount: string) => string;
  refund: string;
  amount: string;
  access: string;
  keep: string;
  end: string;
  confirmRefund: (amount: string, end: boolean) => string;
  refunded: string;
  accessFailed: string;
  stale: string;
  ksef: string;
  codes: string;
  noCodes: string;
  newCode: string;
  code: string;
  percent: string;
  duration: string;
  durations: { once: string; repeating: string; forever: string };
  months: string;
  product: string;
  products: Record<string, string>;
  limit: string;
  expires: string;
  firstOnly: string;
  create: string;
  used: (used: number, limit: number | null) => string;
  off: string;
  switchOff: string;
  notConfigured: string;
  secondStep: string;
  invalid: string;
  failed: string;
}

const products = { all: "", pro: "TMC Studio Pro", team: "TMC Studio Team", rondo_premium: "Rondopedia Premium", throwin_premium: "Throwinpedia Premium", defence_premium: "Defensopedia Premium", pass: "Pass" };

export const BILLING_COPY: Record<Lang, BillingCopy> = {
  pl: {
    title: "Zwroty i anulowanie",
    hint: "Znajdź osobę po e-mailu, którym płaci.",
    email: "E-mail płatnika",
    find: "Szukaj",
    notFound: "Stripe nie zna tego adresu.",
    subscriptions: "Subskrypcje",
    noSubscriptions: "Brak trwających subskrypcji.",
    until: (date) => `odnawia się ${date}`,
    endsAt: (date) => `kończy się ${date}`,
    cancel: "Anuluj na koniec okresu",
    resume: "Przywróć",
    confirmCancel: "Anulować? Dostęp zostaje do końca opłaconego okresu.",
    invoices: "Opłacone rachunki",
    noInvoices: "Brak opłaconych rachunków.",
    left: (amount) => `do zwrotu: ${amount}`,
    refund: "Zwróć",
    amount: "Kwota zwrotu",
    access: "Co z dostępem",
    keep: "Zostaje",
    end: "Zakończ od razu",
    confirmRefund: (amount, end) => `Zwrócić ${amount}? ${end ? "Dostęp skończy się od razu." : "Dostęp zostaje."} Zwrotu nie da się cofnąć w panelu.`,
    refunded: "Zwrot zrobiony.",
    accessFailed: "Pieniądze wróciły, ale dostępu nie udało się zakończyć. Zrób to w Stripe.",
    stale: "Tej kwoty nie da się już zwrócić. Lista została odświeżona.",
    ksef: "Polska firma: korektę w KSeF zrób osobno, Stripe jej nie wysyła.",
    codes: "Kody rabatowe",
    noCodes: "Nie ma kodów.",
    newCode: "Nowy kod",
    code: "Kod (wielkie litery, cyfry, myślnik)",
    percent: "Zniżka w procentach",
    duration: "Jak długo działa zniżka",
    durations: { once: "Pierwsza płatność", repeating: "Przez kilka miesięcy", forever: "Zawsze" },
    months: "Liczba miesięcy",
    product: "Na co",
    products: { ...products, all: "Wszystko" },
    limit: "Ile razy można użyć (puste: bez limitu)",
    expires: "Ważny do (puste: bez daty)",
    firstOnly: "Tylko przy pierwszym zakupie",
    create: "Utwórz kod",
    used: (used, limit) => `użyty ${used}${limit ? ` z ${limit}` : ""} razy`,
    off: "Wyłączony",
    switchOff: "Wyłącz",
    notConfigured: "Niepodłączone. Dodaj w sejfie Supabase (Vault) ograniczony klucz Stripe o nazwie panel_stripe_admin_write_key (kupony, kody, noty kredytowe, zwroty, subskrypcje).",
    secondStep: "Włącz kod z telefonu (Bezpieczeństwo) i zaloguj się z nim. Bez tego panel nie rusza pieniędzy.",
    invalid: "Sprawdź wpisane dane.",
    failed: "Nie udało się. Sprawdź w Stripe, co zostało zrobione.",
  },
  en: {
    title: "Refunds and cancellation",
    hint: "Find the person by the email they pay with.",
    email: "Payer’s email",
    find: "Search",
    notFound: "Stripe does not know this address.",
    subscriptions: "Subscriptions",
    noSubscriptions: "No running subscriptions.",
    until: (date) => `renews ${date}`,
    endsAt: (date) => `ends ${date}`,
    cancel: "Cancel at period end",
    resume: "Resume",
    confirmCancel: "Cancel? Access stays until the end of the paid period.",
    invoices: "Paid invoices",
    noInvoices: "No paid invoices.",
    left: (amount) => `can be refunded: ${amount}`,
    refund: "Refund",
    amount: "Amount to refund",
    access: "What about access",
    keep: "Keep",
    end: "End now",
    confirmRefund: (amount, end) => `Refund ${amount}? ${end ? "Access ends at once." : "Access stays."} The panel cannot undo a refund.`,
    refunded: "Refunded.",
    accessFailed: "The money went back, but access could not be ended. Do it in Stripe.",
    stale: "That amount can no longer be refunded. The list was refreshed.",
    ksef: "Polish company: correct the invoice in KSeF yourself, Stripe does not send it.",
    codes: "Discount codes",
    noCodes: "No codes.",
    newCode: "New code",
    code: "Code (capital letters, digits, hyphen)",
    percent: "Discount in percent",
    duration: "How long the discount lasts",
    durations: { once: "First payment", repeating: "Several months", forever: "Always" },
    months: "Number of months",
    product: "For",
    products: { ...products, all: "Everything" },
    limit: "Uses allowed (empty: no limit)",
    expires: "Valid until (empty: no date)",
    firstOnly: "First purchase only",
    create: "Create code",
    used: (used, limit) => `used ${used}${limit ? ` of ${limit}` : ""} times`,
    off: "Off",
    switchOff: "Switch off",
    notConfigured: "Not connected. Add a restricted Stripe key to the Supabase Vault as panel_stripe_admin_write_key (coupons, codes, credit notes, refunds, subscriptions).",
    secondStep: "Turn on the phone code (Security) and sign in with it. Without it the panel does not touch money.",
    invalid: "Check what you typed.",
    failed: "That did not work. Check in Stripe what was done.",
  },
  es: {
    title: "Reembolsos y cancelación",
    hint: "Busca a la persona por el correo con el que paga.",
    email: "Correo del pagador",
    find: "Buscar",
    notFound: "Stripe no conoce esta dirección.",
    subscriptions: "Suscripciones",
    noSubscriptions: "No hay suscripciones activas.",
    until: (date) => `se renueva el ${date}`,
    endsAt: (date) => `termina el ${date}`,
    cancel: "Cancelar al final del periodo",
    resume: "Reanudar",
    confirmCancel: "¿Cancelar? El acceso dura hasta el final del periodo pagado.",
    invoices: "Facturas pagadas",
    noInvoices: "No hay facturas pagadas.",
    left: (amount) => `reembolsable: ${amount}`,
    refund: "Reembolsar",
    amount: "Importe a devolver",
    access: "Qué pasa con el acceso",
    keep: "Se mantiene",
    end: "Terminar ya",
    confirmRefund: (amount, end) => `¿Devolver ${amount}? ${end ? "El acceso termina al momento." : "El acceso se mantiene."} El panel no puede deshacer un reembolso.`,
    refunded: "Reembolso hecho.",
    accessFailed: "El dinero volvió, pero no se pudo quitar el acceso. Hazlo en Stripe.",
    stale: "Ese importe ya no se puede devolver. La lista se ha actualizado.",
    ksef: "Empresa polaca: haz la corrección en KSeF aparte, Stripe no la envía.",
    codes: "Códigos de descuento",
    noCodes: "No hay códigos.",
    newCode: "Nuevo código",
    code: "Código (mayúsculas, cifras, guion)",
    percent: "Descuento en porcentaje",
    duration: "Cuánto dura el descuento",
    durations: { once: "Primer pago", repeating: "Varios meses", forever: "Siempre" },
    months: "Número de meses",
    product: "Para",
    products: { ...products, all: "Todo" },
    limit: "Usos permitidos (vacío: sin límite)",
    expires: "Válido hasta (vacío: sin fecha)",
    firstOnly: "Solo en la primera compra",
    create: "Crear código",
    used: (used, limit) => `usado ${used}${limit ? ` de ${limit}` : ""} veces`,
    off: "Desactivado",
    switchOff: "Desactivar",
    notConfigured: "Sin conectar. Añade en el Vault de Supabase una clave restringida de Stripe con el nombre panel_stripe_admin_write_key (cupones, códigos, notas de crédito, reembolsos, suscripciones).",
    secondStep: "Activa el código del teléfono (Seguridad) e inicia sesión con él. Sin eso el panel no toca el dinero.",
    invalid: "Revisa lo que escribiste.",
    failed: "No se pudo completar. Comprueba en Stripe qué se hizo.",
  },
};
