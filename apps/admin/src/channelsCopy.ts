import type { Brand } from "./socialData";
import type { Lang } from "./types";

export interface ChannelsCopy {
  tabs: { plan: string; channels: string };
  fromDrill: string;
  accounts: string;
  noAccounts: string;
  add: string;
  network: string;
  handle: string;
  brand: string;
  save: string;
  on: string;
  off: string;
  switchOn: string;
  switchOff: string;
  connected: string;
  byHand: string;
  hint: string;
  failed: string;
  account: string;
  noAccount: string;
  waiting: string;
  waitingHint: string;
  approve: string;
  changedMeanwhile: string;
  count: (n: number, max: number) => string;
  composeTitle: string;
  drill: string;
  noDrills: string;
  pickAccounts: string;
  language: string;
  text: (account: string) => string;
  useEverywhere: string;
  untranslated: string;
  premium: string;
  byHandHint: string;
  savePosts: (n: number) => string;
  partly: (saved: number, all: number) => string;
  brands: Record<Brand, string>;
}

const brands: Record<Brand, string> = { tmc: "TMC", rondo: "Rondopedia", throwin: "Throwinpedia", defence: "Defensopedia" };

export const CHANNELS_COPY: Record<Lang, ChannelsCopy> = {
  pl: {
    tabs: { plan: "Plan", channels: "Kanały" },
    fromDrill: "Wpis z ćwiczenia",
    accounts: "Nasze konta",
    noAccounts: "Nie ma jeszcze kont.",
    add: "Dodaj konto",
    network: "Serwis",
    handle: "Nazwa konta (bez @)",
    brand: "Marka",
    save: "Zapisz",
    on: "Włączone",
    off: "Wyłączone",
    switchOn: "Włącz",
    switchOff: "Wyłącz",
    connected: "Połączone z Bufferem",
    byHand: "Niepołączone: wklejasz sam",
    hint: "Włączone konta można wybrać we wpisie. Panel nie przechowuje haseł. Instagram, Facebook i X połączone z Bufferem publikują się same, TikTok i YouTube wklejasz.",
    failed: "Nie udało się zapisać. Sprawdź nazwę: 2 do 40 liter, cyfr, kropek, myślników, bez powtórek.",
    account: "Konto",
    noAccount: "Bez konta",
    waiting: "Czeka na zatwierdzenie",
    waitingHint: "Zatwierdza właściciel.",
    approve: "Zatwierdź",
    changedMeanwhile: "Tekst zmienił się w międzyczasie. Otwórz wpis jeszcze raz.",
    count: (n, max) => `${n} z ${max} znaków`,
    composeTitle: "Wpis z ćwiczenia",
    drill: "Ćwiczenie ze strony",
    noDrills: "Nie ma jeszcze opublikowanych ćwiczeń. Wpis z ćwiczenia powstaje po publikacji.",
    pickAccounts: "Na które konta",
    language: "Język",
    text: (account) => `Tekst: ${account}`,
    useEverywhere: "Użyj wszędzie",
    untranslated: "Tytuł ćwiczenia jest po polsku. Przetłumacz go przed zapisem.",
    premium: "Ćwiczenie Premium: we wpisie jest tylko tytuł i cel.",
    byHandHint: "Skopiuj tekst i wrzuć sam. Film albo grafikę dodajesz w serwisie.",
    savePosts: (n) => `Zapisz wpisy: ${n}`,
    partly: (saved, all) => `Zapisane ${saved} z ${all}. Spróbuj ponownie, zapisane się nie powtórzą.`,
    brands,
  },
  en: {
    tabs: { plan: "Plan", channels: "Channels" },
    fromDrill: "Post from a drill",
    accounts: "Our accounts",
    noAccounts: "No accounts yet.",
    add: "Add account",
    network: "Network",
    handle: "Account name (without @)",
    brand: "Brand",
    save: "Save",
    on: "On",
    off: "Off",
    switchOn: "Switch on",
    switchOff: "Switch off",
    connected: "Connected to Buffer",
    byHand: "Not connected: you post by hand",
    hint: "Accounts that are on can be picked in a post. The panel keeps no passwords. Instagram, Facebook and X connected to Buffer publish by themselves; TikTok and YouTube you paste yourself.",
    failed: "Could not save. Check the name: 2 to 40 letters, digits, dots, hyphens, not used already.",
    account: "Account",
    noAccount: "No account",
    waiting: "Waiting for approval",
    waitingHint: "The owner approves it.",
    approve: "Approve",
    changedMeanwhile: "The text changed in the meantime. Open the post again.",
    count: (n, max) => `${n} of ${max} characters`,
    composeTitle: "Post from a drill",
    drill: "Drill on the site",
    noDrills: "No published drills yet. A post from a drill comes after publishing.",
    pickAccounts: "Which accounts",
    language: "Language",
    text: (account) => `Text: ${account}`,
    useEverywhere: "Use everywhere",
    untranslated: "The drill title is in Polish. Translate it before saving.",
    premium: "Premium drill: the post has the title and the goal only.",
    byHandHint: "Copy the text and post it yourself. Add the video or picture in the network.",
    savePosts: (n) => `Save posts: ${n}`,
    partly: (saved, all) => `Saved ${saved} of ${all}. Try again, saved ones are not repeated.`,
    brands,
  },
  es: {
    tabs: { plan: "Plan", channels: "Canales" },
    fromDrill: "Publicación desde un ejercicio",
    accounts: "Nuestras cuentas",
    noAccounts: "Todavía no hay cuentas.",
    add: "Añadir cuenta",
    network: "Red",
    handle: "Nombre de la cuenta (sin @)",
    brand: "Marca",
    save: "Guardar",
    on: "Activada",
    off: "Desactivada",
    switchOn: "Activar",
    switchOff: "Desactivar",
    connected: "Conectada a Buffer",
    byHand: "Sin conectar: publicas tú",
    hint: "Las cuentas activadas se pueden elegir en una publicación. El panel no guarda contraseñas. Instagram, Facebook y X conectadas a Buffer se publican solas; en TikTok y YouTube pegas tú.",
    failed: "No se pudo guardar. Revisa el nombre: de 2 a 40 letras, cifras, puntos o guiones, sin repetir.",
    account: "Cuenta",
    noAccount: "Sin cuenta",
    waiting: "Pendiente de aprobación",
    waitingHint: "La aprueba el propietario.",
    approve: "Aprobar",
    changedMeanwhile: "El texto cambió mientras tanto. Abre la publicación otra vez.",
    count: (n, max) => `${n} de ${max} caracteres`,
    composeTitle: "Publicación desde un ejercicio",
    drill: "Ejercicio en la web",
    noDrills: "Todavía no hay ejercicios publicados. La publicación desde un ejercicio llega después.",
    pickAccounts: "En qué cuentas",
    language: "Idioma",
    text: (account) => `Texto: ${account}`,
    useEverywhere: "Usar en todas",
    untranslated: "El título del ejercicio está en polaco. Tradúcelo antes de guardar.",
    premium: "Ejercicio Premium: la publicación lleva solo el título y el objetivo.",
    byHandHint: "Copia el texto y publícalo tú. El vídeo o la imagen se añaden en la red.",
    savePosts: (n) => `Guardar publicaciones: ${n}`,
    partly: (saved, all) => `Guardadas ${saved} de ${all}. Inténtalo de nuevo, las guardadas no se repiten.`,
    brands,
  },
};
