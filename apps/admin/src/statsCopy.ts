import type { Lang } from "./types";

export interface StatsCopy {
  title: string;
  notConnected: string;
  never: string;
  missing: { google: string; ga: string; stripe: string; denied: (site: string) => string; failed: (what: string) => string };
  visitors: string;
  visitorsHint: string;
  accounts: string;
  subscriptions: string;
  clicks: string;
  impressions: string;
  position: string;
  views: string;
  site: string;
  sites: string;
  search: string;
  queries: string;
  pages: string;
  phrase: string;
  page: string;
  daily: string;
  none: string;
  updated: (date: string) => string;
}

export const STATS_COPY: Record<Lang, StatsCopy> = {
  pl: {
    title: "Statystyki i SEO",
    notConnected: "Niepodłączone",
    never: "Statystyki pobierają się raz na dobę, w nocy. Pierwszego pobrania jeszcze nie było.",
    missing: {
      google: "Google nie jest podłączone. W sejfie Supabase (Vault) brakuje klucza konta usługi (panel_google_service_account_key).",
      ga: "Google Analytics nie jest podłączone. W Netlify brakuje GA4_PROPERTY_ID albo klucza Google.",
      stripe: "Sprzedaż nie jest liczona: brakuje klucza Stripe do odczytu (STRIPE_ADMIN_READONLY_KEY).",
      denied: (site) => `${site}: konto usługi nie ma tu dostępu. Dodaj je w Google (Search Console albo Analytics).`,
      failed: (what) => `${what}: ostatnie pobranie się nie udało. Liczby mogą być starsze.`,
    },
    visitors: "Odwiedzający",
    visitorsHint: "Tylko osoby, które zgodziły się na statystyki, więc ruch jest większy.",
    accounts: "Nowe konta",
    subscriptions: "Nowe subskrypcje",
    clicks: "Kliknięcia z Google",
    impressions: "Wyświetlenia w Google",
    position: "Średnia pozycja",
    views: "Odsłony",
    site: "Strona",
    sites: "Ruch na stronach",
    search: "Wyszukiwarka Google",
    queries: "Frazy",
    pages: "Podstrony z Google",
    phrase: "Fraza",
    page: "Podstrona",
    daily: "Kliknięcia z Google dzień po dniu",
    none: "Brak danych za ten okres.",
    updated: (date) => `Pobrane ${date}. Dane z Google są opóźnione o 2–3 dni.`,
  },
  en: {
    title: "Statistics and SEO",
    notConnected: "Not connected",
    never: "Statistics are copied once a night. The first run has not happened yet.",
    missing: {
      google: "Google is not connected. The service account key (panel_google_service_account_key) is missing in the Supabase Vault.",
      ga: "Google Analytics is not connected. GA4_PROPERTY_ID or the Google key is missing in Netlify.",
      stripe: "Sales are not counted: the read-only Stripe key (STRIPE_ADMIN_READONLY_KEY) is missing.",
      denied: (site) => `${site}: the service account has no access. Add it in Google (Search Console or Analytics).`,
      failed: (what) => `${what}: the last copy failed. The numbers may be older.`,
    },
    visitors: "Visitors",
    visitorsHint: "Only people who accepted statistics, so real traffic is higher.",
    accounts: "New accounts",
    subscriptions: "New subscriptions",
    clicks: "Clicks from Google",
    impressions: "Views in Google",
    position: "Average position",
    views: "Page views",
    site: "Site",
    sites: "Traffic by site",
    search: "Google search",
    queries: "Search phrases",
    pages: "Pages found in Google",
    phrase: "Phrase",
    page: "Page",
    daily: "Clicks from Google by day",
    none: "No data for this period.",
    updated: (date) => `Copied ${date}. Google’s data is 2–3 days late.`,
  },
  es: {
    title: "Estadísticas y SEO",
    notConnected: "Sin conectar",
    never: "Las estadísticas se copian una vez por noche. Aún no ha habido ninguna copia.",
    missing: {
      google: "Google no está conectado. Falta en el Vault de Supabase la clave de la cuenta de servicio (panel_google_service_account_key).",
      ga: "Google Analytics no está conectado. Falta en Netlify GA4_PROPERTY_ID o la clave de Google.",
      stripe: "Las ventas no se cuentan: falta la clave de lectura de Stripe (STRIPE_ADMIN_READONLY_KEY).",
      denied: (site) => `${site}: la cuenta de servicio no tiene acceso. Añádela en Google (Search Console o Analytics).`,
      failed: (what) => `${what}: la última copia falló. Las cifras pueden ser antiguas.`,
    },
    visitors: "Visitantes",
    visitorsHint: "Solo quienes aceptaron las estadísticas, así que el tráfico real es mayor.",
    accounts: "Cuentas nuevas",
    subscriptions: "Suscripciones nuevas",
    clicks: "Clics desde Google",
    impressions: "Impresiones en Google",
    position: "Posición media",
    views: "Páginas vistas",
    site: "Sitio",
    sites: "Tráfico por sitio",
    search: "Búsqueda de Google",
    queries: "Frases",
    pages: "Páginas encontradas en Google",
    phrase: "Frase",
    page: "Página",
    daily: "Clics desde Google por día",
    none: "Sin datos en este periodo.",
    updated: (date) => `Copiado el ${date}. Los datos de Google llegan con 2–3 días de retraso.`,
  },
};
