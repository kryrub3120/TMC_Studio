import type { Lang } from "./types";

export interface NewsletterCopy {
  newsletter: string;
  write: string;
  to: string;
  group: (list: string, locale: string, ok: number) => string;
  excluded: (n: number) => string;
  lists: Record<string, string>;
  nobody: string;
  subject: string;
  body: string;
  preview: string;
  footer: string;
  test: string;
  testSent: (to: string) => string;
  send: (n: number) => string;
  confirm: string;
  sending: (left: number) => string;
  done: (sent: number, failed: number) => string;
  close: string;
  off: string;
  failed: string;
  alreadySent: string;
  groups: string;
  history: string;
  noHistory: string;
  counts: (sent: number, waiting: number, missed: number) => string;
  finish: string;
  noClicks: string;
}

export const NEWSLETTER_COPY: Record<Lang, NewsletterCopy> = {
  pl: {
    newsletter: "Newsletter",
    write: "Napisz wiadomość",
    to: "Do kogo",
    group: (list, locale, ok) => `${list}, ${locale} (${ok})`,
    excluded: (n) => `Bez zgody albo wypisani, nie dostaną: ${n}`,
    lists: { ebook_rondo_50: "E-book o rondach", ebook_throwin: "E-book o autach", ebook_defence: "E-book o obronie", newsletter_rondo: "Newsletter Rondopedii", newsletter_throwin: "Newsletter Throwinpedii" },
    nobody: "Nikt nie ma jeszcze potwierdzonej zgody.",
    subject: "Temat",
    body: "Treść",
    preview: "Tak to zobaczy trener",
    footer: "Tactics Made Clear. Wypisz się jednym kliknięciem.",
    test: "Wyślij próbną do siebie",
    testSent: (to) => `Próbna wiadomość poszła na ${to}.`,
    send: (n) => `Wyślij do ${n} osób`,
    confirm: "Na pewno? Wyślij teraz",
    sending: (left) => `Wysyłanie, zostało: ${left}. Nie zamykaj strony.`,
    done: (sent, failed) => (failed ? `Wysłane: ${sent}. Nieudane: ${failed}.` : `Wysłane: ${sent}.`),
    close: "Zamknij",
    off: "Wysyłka jest wyłączona. Trzeba włączyć strumień broadcast w Postmarku i dodać POSTMARK_BROADCAST_STREAM w Netlify (projekt TMC Studio). Próbna do siebie działa.",
    failed: "Nie udało się wysłać.",
    alreadySent: "Taka sama wiadomość do tej grupy poszła już dzisiaj.",
    groups: "Grupy",
    history: "Wysłane",
    noHistory: "Nic jeszcze nie wysłano.",
    counts: (sent, waiting, missed) => `wysłane ${sent}, czeka ${waiting}, pominięte lub nieudane ${missed}`,
    finish: "Dokończ wysyłkę",
    noClicks: "Dostarczenia i kliknięć jeszcze nie mierzymy. Widać je w Postmarku.",
  },
  en: {
    newsletter: "Newsletter",
    write: "Write a message",
    to: "To",
    group: (list, locale, ok) => `${list}, ${locale} (${ok})`,
    excluded: (n) => `No consent or unsubscribed, left out: ${n}`,
    lists: { ebook_rondo_50: "Rondo e-book", ebook_throwin: "Throw-in e-book", ebook_defence: "Defending e-book", newsletter_rondo: "Rondopedia newsletter", newsletter_throwin: "Throwinpedia newsletter" },
    nobody: "Nobody has confirmed consent yet.",
    subject: "Subject",
    body: "Message",
    preview: "What the coach will see",
    footer: "Tactics Made Clear. Unsubscribe in one click.",
    test: "Send a test to myself",
    testSent: (to) => `The test went to ${to}.`,
    send: (n) => `Send to ${n} people`,
    confirm: "Sure? Send now",
    sending: (left) => `Sending, ${left} left. Keep the page open.`,
    done: (sent, failed) => (failed ? `Sent: ${sent}. Failed: ${failed}.` : `Sent: ${sent}.`),
    close: "Close",
    off: "Sending is off. Turn on a broadcast stream in Postmark and add POSTMARK_BROADCAST_STREAM in Netlify (TMC Studio project). The test to yourself works.",
    failed: "Could not send.",
    alreadySent: "The same message already went to this group today.",
    groups: "Groups",
    history: "Sent",
    noHistory: "Nothing sent yet.",
    counts: (sent, waiting, missed) => `${sent} sent, ${waiting} waiting, ${missed} skipped or failed`,
    finish: "Finish sending",
    noClicks: "Delivery and clicks are not measured yet. Postmark shows them.",
  },
  es: {
    newsletter: "Newsletter",
    write: "Escribir un mensaje",
    to: "Para",
    group: (list, locale, ok) => `${list}, ${locale} (${ok})`,
    excluded: (n) => `Sin consentimiento o dados de baja, quedan fuera: ${n}`,
    lists: { ebook_rondo_50: "E-book de rondos", ebook_throwin: "E-book de saques de banda", ebook_defence: "E-book de defensa", newsletter_rondo: "Newsletter de Rondopedia", newsletter_throwin: "Newsletter de Throwinpedia" },
    nobody: "Nadie ha confirmado todavía su consentimiento.",
    subject: "Asunto",
    body: "Texto",
    preview: "Así lo verá el entrenador",
    footer: "Tactics Made Clear. Date de baja con un clic.",
    test: "Enviarme una prueba",
    testSent: (to) => `La prueba se envió a ${to}.`,
    send: (n) => `Enviar a ${n} personas`,
    confirm: "¿Seguro? Enviar ahora",
    sending: (left) => `Enviando, quedan ${left}. No cierres la página.`,
    done: (sent, failed) => (failed ? `Enviados: ${sent}. Fallidos: ${failed}.` : `Enviados: ${sent}.`),
    close: "Cerrar",
    off: "El envío está desactivado. Activa un flujo broadcast en Postmark y añade POSTMARK_BROADCAST_STREAM en Netlify (proyecto TMC Studio). La prueba funciona.",
    failed: "No se pudo enviar.",
    alreadySent: "El mismo mensaje ya se envió hoy a este grupo.",
    groups: "Grupos",
    history: "Enviados",
    noHistory: "Aún no se ha enviado nada.",
    counts: (sent, waiting, missed) => `${sent} enviados, ${waiting} en espera, ${missed} omitidos o fallidos`,
    finish: "Terminar el envío",
    noClicks: "Aún no medimos entregas ni clics. Se ven en Postmark.",
  },
};
