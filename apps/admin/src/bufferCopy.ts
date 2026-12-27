import type { Lang } from "./types";

export interface BufferCopy {
  sync: string; synced: (n: number, found: string) => string;
  picture: string; pictureHint: string; send: string; confirmNow: string; unsaved: string; queued: string; sent: string; unknown: string;
  check: string; release: string; confirmRelease: string; metrics: string; noData: string; names: { reach: string; impressions: string };
  errors: Record<string, string>;
}

export const BUFFER_COPY: Record<Lang, BufferCopy> = {
  pl: {
    sync: "Połącz konta z Bufferem", synced: (n, found) => `Połączone konta: ${n}. W Bufferze są: ${found || "żadne"}.`,
    picture: "Adres obrazka (https)", pictureHint: "Publiczny link do pliku .jpg albo .png. Instagram go wymaga.", send: "Wyślij do Buffera",
    confirmNow: "Ten wpis nie ma przyszłej daty, więc zostanie opublikowany od razu. Wysłać?", unsaved: "Najpierw zapisz zmiany.",
    queued: "Czeka w Bufferze. Żeby zmienić tekst lub datę, usuń wpis w Bufferze, a potem kliknij „Usunąłem w Bufferze”.", sent: "Opublikowany przez Buffera.",
    unknown: "Buffer nie odpowiedział. Kliknij „Sprawdź w Bufferze”, żeby nic nie poszło dwa razy.",
    check: "Sprawdź w Bufferze", release: "Usunąłem w Bufferze", confirmRelease: "Czy ten wpis jest już usunięty w Bufferze?", metrics: "Zasięg", noData: "brak danych",
    names: { reach: "Zasięg", impressions: "Wyświetlenia" },
    errors: {
      "not-configured": "Brakuje klucza panel_buffer_api_key w sejfie Supabase (Vault).", "not-connected": "To konto nie jest połączone z Bufferem (zakładka Kanały).",
      "needs-picture": "Instagram wymaga obrazka.", "already-sent": "Ten wpis już jest w Bufferze.", refused: "Buffer odmówił. Nic nie poszło (np. pełna kolejka albo zły adres obrazka).",
      "unknown-result": "Buffer nie odpowiedział. Sprawdź stan, zanim cokolwiek zrobisz.", "still-there": "Ten wpis nadal jest w Bufferze.",
      conflict: "Tego wpisu nie da się teraz wysłać (czeka na zatwierdzenie albo jest już opublikowany).", "invalid-input": "Sprawdź tekst, jego długość i adres obrazka.",
      failed: "Nie udało się. Spróbuj ponownie.",
    },
  },
  en: {
    sync: "Connect accounts to Buffer", synced: (n, found) => `Connected accounts: ${n}. Buffer has: ${found || "none"}.`,
    picture: "Picture address (https)", pictureHint: "A public link to a .jpg or .png file. Instagram needs one.", send: "Send to Buffer",
    confirmNow: "This post has no future date, so it will be published right away. Send?", unsaved: "Save your changes first.",
    queued: "Waiting in Buffer. To change the text or date, delete it in Buffer, then click “Deleted in Buffer”.", sent: "Published by Buffer.",
    unknown: "Buffer did not answer. Click “Check in Buffer” so that nothing goes out twice.",
    check: "Check in Buffer", release: "Deleted in Buffer", confirmRelease: "Is this post already deleted in Buffer?", metrics: "Reach", noData: "no data",
    names: { reach: "Reach", impressions: "Impressions" },
    errors: {
      "not-configured": "panel_buffer_api_key is missing in the Supabase Vault.", "not-connected": "This account is not connected to Buffer (Channels tab).",
      "needs-picture": "Instagram needs a picture.", "already-sent": "This post is already in Buffer.", refused: "Buffer refused. Nothing went out (for example a full queue or a bad picture address).",
      "unknown-result": "Buffer did not answer. Check the state before doing anything.", "still-there": "This post is still in Buffer.",
      conflict: "This post cannot be sent now (it waits for approval or is already published).", "invalid-input": "Check the text, its length and the picture address.",
      failed: "That did not work. Try again.",
    },
  },
  es: {
    sync: "Conectar las cuentas con Buffer", synced: (n, found) => `Cuentas conectadas: ${n}. En Buffer hay: ${found || "ninguna"}.`,
    picture: "Dirección de la imagen (https)", pictureHint: "Enlace público a un archivo .jpg o .png. Instagram lo exige.", send: "Enviar a Buffer",
    confirmNow: "Esta publicación no tiene fecha futura, así que saldrá ahora mismo. ¿Enviar?", unsaved: "Guarda primero los cambios.",
    queued: "En cola en Buffer. Para cambiar el texto o la fecha, bórrala en Buffer y pulsa «La borré en Buffer».", sent: "Publicada por Buffer.",
    unknown: "Buffer no respondió. Pulsa «Comprobar en Buffer» para que nada salga dos veces.",
    check: "Comprobar en Buffer", release: "La borré en Buffer", confirmRelease: "¿Ya está borrada en Buffer?", metrics: "Alcance", noData: "sin datos",
    names: { reach: "Alcance", impressions: "Impresiones" },
    errors: {
      "not-configured": "Falta panel_buffer_api_key en el Vault de Supabase.", "not-connected": "Esta cuenta no está conectada con Buffer (pestaña Canales).",
      "needs-picture": "Instagram exige una imagen.", "already-sent": "Esta publicación ya está en Buffer.", refused: "Buffer la rechazó. No salió nada (por ejemplo, cola llena o mala dirección de imagen).",
      "unknown-result": "Buffer no respondió. Comprueba el estado antes de hacer nada.", "still-there": "La publicación sigue en Buffer.",
      conflict: "Ahora no se puede enviar (espera aprobación o ya está publicada).", "invalid-input": "Revisa el texto, su longitud y la dirección de la imagen.",
      failed: "No ha funcionado. Inténtalo de nuevo.",
    },
  },
};

export const bufferProblem = (copy: BufferCopy, error: unknown) => copy.errors[(error as { code?: string }).code ?? ""] ?? copy.errors.failed!;
