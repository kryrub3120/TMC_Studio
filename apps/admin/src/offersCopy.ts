import type { Lang } from "./types";

export interface OffersCopy {
  newOffer: string; edit: (club: string) => string; template: string; templates: Record<"klub" | "team" | "szkol", string>;
  notYet: string; offerLang: string; club: string; contact: string; email: string; price: string; currency: string; vat: string;
  vats: { br: string; ne: string }; from: string; until: string; intro: string; points: string; teams: string; coaches: string;
  preview: string; save: string; send: string; confirmSend: (email: string) => string; saved: string; sent: string;
  list: string; none: string; status: Record<"draft" | "sending" | "sent" | "unknown", string>; open: string; download: string;
  remove: string; confirmRemove: string; again: string; wasSent: string; notSent: string; unknownHint: string;
  signature: string; signatureHint: string; signatureSave: string; name: (lang: string) => string; line: string; phone: string; signatureEmail: string;
  mail: string;
  errors: Record<string, string>;
}

export const OFFERS_COPY: Record<Lang, OffersCopy> = {
  pl: {
    newOffer: "Nowa oferta", edit: (club) => `Szkic: ${club}`, template: "Wzór", templates: { klub: "Klub", team: "Sztab (Team)", szkol: "Szkolenie" },
    notYet: "Oferty „Klub” nie można jeszcze wysłać: opisuje funkcje klubowe, których nie ma na stronie. Podgląd i szkic działają.",
    offerLang: "Język oferty", club: "Klub", contact: "Do kogo (imię)", email: "E-mail", price: "Cena", currency: "Waluta", vat: "VAT",
    vats: { br: "brutto, z VAT", ne: "netto, plus VAT" }, from: "Data", until: "Ważna do", intro: "Wstęp", points: "Co dostają", teams: "Drużyny", coaches: "Trenerzy",
    preview: "Podgląd PDF", save: "Zapisz szkic", send: "Wyślij", confirmSend: (email) => `Wysłać ofertę na ${email}? Wysłanej nie da się zmienić.`,
    saved: "Szkic zapisany.", sent: "Oferta wysłana.",
    list: "Oferty", none: "Nie ma jeszcze ofert.", status: { draft: "szkic", sending: "w trakcie", sent: "wysłana", unknown: "nie wiadomo, czy wyszła" },
    open: "Otwórz", download: "Pobierz PDF", remove: "Usuń", confirmRemove: "Usunąć szkic?", again: "Nowa na tej podstawie",
    wasSent: "Wyszła", notSent: "Nie wyszła", unknownHint: "Poczta nie odpowiedziała. Sprawdź w Postmarku (Activity), czy mail wyszedł, i zaznacz poniżej. Do tego czasu nie da się wysłać drugi raz.",
    signature: "Podpis", signatureSave: "Zapisz podpis", signatureHint: "Zmiana dotyczy nowych ofert. Wysłane zostają z dawnym podpisem.", name: (lang) => `Imię i tytuł (${lang})`, line: "Pod nazwiskiem", phone: "Telefon", signatureEmail: "E-mail w podpisie",
    mail: "Treść maila",
    errors: {
      "not-configured": "Brakuje klucza POSTMARK_SERVER_TOKEN w Netlify.", "not-yet": "Tego wzoru nie można jeszcze wysłać.", expired: "Data ważności już minęła.",
      "unknown-result": "Poczta nie odpowiedziała. Sprawdź stan na liście, zanim cokolwiek zrobisz.", refused: "Poczta odrzuciła wiadomość. Nic nie wyszło.",
      "already-sent": "Ta oferta już wyszła.", conflict: "Ta oferta zmieniła się w międzyczasie. Odśwież listę.", "invalid-input": "Sprawdź pola: klub, jeden adres e-mail, cenę, daty, wstęp i co najmniej jeden punkt.",
      failed: "Nie udało się. Spróbuj ponownie.",
    },
  },
  en: {
    newOffer: "New offer", edit: (club) => `Draft: ${club}`, template: "Template", templates: { klub: "Club", team: "Coaching staff (Team)", szkol: "Workshop" },
    notYet: "A “Club” offer cannot be sent yet: it describes club features that are not live. Preview and draft work.",
    offerLang: "Offer language", club: "Club", contact: "Contact (first name)", email: "E-mail", price: "Price", currency: "Currency", vat: "VAT",
    vats: { br: "VAT included", ne: "plus VAT" }, from: "Date", until: "Valid until", intro: "Introduction", points: "What they get", teams: "Teams", coaches: "Coaches",
    preview: "Preview PDF", save: "Save draft", send: "Send", confirmSend: (email) => `Send the offer to ${email}? A sent offer cannot be changed.`,
    saved: "Draft saved.", sent: "Offer sent.",
    list: "Offers", none: "No offers yet.", status: { draft: "draft", sending: "sending", sent: "sent", unknown: "not known if it went out" },
    open: "Open", download: "Download PDF", remove: "Delete", confirmRemove: "Delete the draft?", again: "New from this one",
    wasSent: "It went out", notSent: "It did not", unknownHint: "The e-mail service did not answer. Check in Postmark (Activity) whether the message left, and mark it below. Until then it cannot be sent again.",
    signature: "Signature", signatureSave: "Save signature", signatureHint: "Applies to new offers. Sent ones keep the signature they had.", name: (lang) => `Name and title (${lang})`, line: "Under the name", phone: "Phone", signatureEmail: "E-mail in the signature",
    mail: "E-mail text",
    errors: {
      "not-configured": "POSTMARK_SERVER_TOKEN is missing in Netlify.", "not-yet": "This template cannot be sent yet.", expired: "The validity date has passed.",
      "unknown-result": "The e-mail service did not answer. Check the status in the list before doing anything.", refused: "The e-mail service refused the message. Nothing was sent.",
      "already-sent": "This offer has already been sent.", conflict: "This offer changed in the meantime. Refresh the list.", "invalid-input": "Check the fields: club, one e-mail address, price, dates, introduction and at least one point.",
      failed: "That did not work. Try again.",
    },
  },
  es: {
    newOffer: "Nueva oferta", edit: (club) => `Borrador: ${club}`, template: "Modelo", templates: { klub: "Club", team: "Cuerpo técnico (Team)", szkol: "Taller" },
    notYet: "La oferta «Club» aún no se puede enviar: describe funciones de club que no están publicadas. La vista previa y el borrador funcionan.",
    offerLang: "Idioma de la oferta", club: "Club", contact: "Contacto (nombre)", email: "Correo", price: "Precio", currency: "Moneda", vat: "IVA",
    vats: { br: "IVA incluido", ne: "más IVA" }, from: "Fecha", until: "Válida hasta", intro: "Introducción", points: "Qué incluye", teams: "Equipos", coaches: "Entrenadores",
    preview: "Vista previa del PDF", save: "Guardar borrador", send: "Enviar", confirmSend: (email) => `¿Enviar la oferta a ${email}? Una oferta enviada no se puede cambiar.`,
    saved: "Borrador guardado.", sent: "Oferta enviada.",
    list: "Ofertas", none: "Todavía no hay ofertas.", status: { draft: "borrador", sending: "enviando", sent: "enviada", unknown: "no se sabe si salió" },
    open: "Abrir", download: "Descargar PDF", remove: "Borrar", confirmRemove: "¿Borrar el borrador?", again: "Nueva a partir de esta",
    wasSent: "Salió", notSent: "No salió", unknownHint: "El servicio de correo no respondió. Comprueba en Postmark (Activity) si el mensaje salió y márcalo abajo. Hasta entonces no se puede volver a enviar.",
    signature: "Firma", signatureSave: "Guardar firma", signatureHint: "Vale para las ofertas nuevas. Las enviadas conservan su firma.", name: (lang) => `Nombre y título (${lang})`, line: "Debajo del nombre", phone: "Teléfono", signatureEmail: "Correo en la firma",
    mail: "Texto del correo",
    errors: {
      "not-configured": "Falta POSTMARK_SERVER_TOKEN en Netlify.", "not-yet": "Este modelo aún no se puede enviar.", expired: "La fecha de validez ya pasó.",
      "unknown-result": "El servicio de correo no respondió. Comprueba el estado en la lista antes de hacer nada.", refused: "El servicio de correo rechazó el mensaje. No se envió nada.",
      "already-sent": "Esta oferta ya se envió.", conflict: "La oferta cambió mientras tanto. Actualiza la lista.", "invalid-input": "Revisa los campos: club, un solo correo, precio, fechas, introducción y al menos un punto.",
      failed: "No ha funcionado. Inténtalo de nuevo.",
    },
  },
};
