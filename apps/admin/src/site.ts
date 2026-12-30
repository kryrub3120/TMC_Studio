import type { Draft, Lang } from './types';

export const LANGS: readonly Lang[] = ['pl', 'en', 'es'];

export const LANG_NAMES: Record<Lang, string> = {
  pl: 'Polski',
  en: 'English',
  es: 'Español',
};

export interface ShellCopy {
  appName: string;
  tagline: string;
  devBadge: string;
  prodBadge: string;
  languageLabel: string;
  tabsLabel: string;
  tabs: { edit: string; forum: string };
  devNotice: string;
  prodTitle: string;
  prodBody: string;
  list: {
    heading: string;
    searchLabel: string;
    searchPlaceholder: string;
    newButton: string;
    duplicateButton: string;
    deleteButton: string;
    deleteBlocked: string;
    deleteConfirm: (title: string) => string;
    empty: string;
    emptyHint: string;
    noResults: string;
    untitled: string;
    copySuffix: string;
    revisionPrefix: string;
    kinds: Record<Draft['kind'], string>;
    access: { free: string; premium: string };
  };
  editor: { heading: string };
  preview: { heading: string };
  emptyState: { title: string; body: string; action: string };
  autosave: { idle: string; pending: string; saved: string; errorPrefix: string; retry: string };
  errors: { load: string; create: string; duplicate: string };
}

export const COPY: Record<Lang, ShellCopy> = {
  pl: {
    appName: 'TMC Admin',
    tagline: 'Lokalny warsztat treści',
    devBadge: 'DEV',
    prodBadge: 'Produkcja',
    languageLabel: 'Język interfejsu',
    tabsLabel: 'Widoki',
    tabs: { edit: 'Edycja', forum: 'Forum' },
    devNotice:
      'Tryb deweloperski: szkice zapisują się wyłącznie lokalnie w tej przeglądarce. Brak połączenia z produkcją i chmurą.',
    prodTitle: 'Lokalny edytor jest wyłączony w wersji produkcyjnej',
    prodBody:
      'TMC Admin działa tylko lokalnie (tryb deweloperski). Ta witryna produkcyjna jest domyślnie zamknięta i nie udostępnia szkiców ani edycji.',
    list: {
      heading: 'Szkice',
      searchLabel: 'Szukaj szkiców',
      searchPlaceholder: 'Tytuł, opis, liczba graczy, strefa…',
      newButton: 'Nowy szkic',
      duplicateButton: 'Duplikuj',
      deleteButton: 'Usuń szkic',
      deleteBlocked: 'To ćwiczenie jest na stronie. Najpierw zdejmij je ze strony.',
      deleteConfirm: (title) => `Usunąć szkic „${title}”? Tego nie można cofnąć.`,
      empty: 'Brak szkiców',
      emptyHint: 'Utwórz pierwszy szkic, aby zacząć pracę.',
      noResults: 'Brak wyników',
      untitled: 'Bez tytułu',
      copySuffix: ' (kopia)',
      revisionPrefix: 'rew.',
      kinds: { rondo: 'Rondo', throwin: 'Wrzut z autu', defence: 'Defensopedia' },
      access: { free: 'Darmowe', premium: 'Premium' },
    },
    editor: { heading: 'Edycja' },
    preview: { heading: 'Podgląd' },
    emptyState: {
      title: 'Wybierz szkic lub utwórz nowy',
      body: 'Szkice z listy po lewej otworzysz w edytorze. Nowy szkic zaczyna się od wersji 0.',
      action: 'Nowy szkic',
    },
    autosave: {
      idle: 'Zapisano lokalnie',
      pending: 'Zapisywanie…',
      saved: 'Zapisano lokalnie',
      errorPrefix: 'Błąd zapisu: ',
      retry: 'Ponów zapis',
    },
    errors: {
      load: 'Nie udało się wczytać szkiców: ',
      create: 'Nie udało się utworzyć szkicu: ',
      duplicate: 'Nie udało się zduplikować szkicu: ',
    },
  },
  en: {
    appName: 'TMC Admin',
    tagline: 'Local content workshop',
    devBadge: 'DEV',
    prodBadge: 'Production',
    languageLabel: 'Interface language',
    tabsLabel: 'Views',
    tabs: { edit: 'Edit', forum: 'Forum' },
    devNotice:
      'Development mode: drafts are stored only locally in this browser. No production or cloud connection.',
    prodTitle: 'The local editor is disabled in production builds',
    prodBody:
      'TMC Admin runs only locally (development mode). This production site is closed by default and exposes no drafts or editing.',
    list: {
      heading: 'Drafts',
      searchLabel: 'Search drafts',
      searchPlaceholder: 'Title, description, players, zone…',
      newButton: 'New draft',
      duplicateButton: 'Duplicate',
      deleteButton: 'Delete draft',
      deleteBlocked: 'This drill is on the site. Take it off the site first.',
      deleteConfirm: (title) => `Delete the draft “${title}”? This cannot be undone.`,
      empty: 'No drafts',
      emptyHint: 'Create your first draft to get started.',
      noResults: 'No results',
      untitled: 'Untitled',
      copySuffix: ' (copy)',
      revisionPrefix: 'rev.',
      kinds: { rondo: 'Rondo', throwin: 'Throw-in', defence: 'Defensopedia' },
      access: { free: 'Free', premium: 'Premium' },
    },
    editor: { heading: 'Edit' },
    preview: { heading: 'Preview' },
    emptyState: {
      title: 'Select a draft or create a new one',
      body: 'Pick a draft from the list on the left to open it in the editor. A new draft starts at revision 0.',
      action: 'New draft',
    },
    autosave: {
      idle: 'Saved locally',
      pending: 'Saving…',
      saved: 'Saved locally',
      errorPrefix: 'Save error: ',
      retry: 'Retry save',
    },
    errors: {
      load: 'Could not load drafts: ',
      create: 'Could not create the draft: ',
      duplicate: 'Could not duplicate the draft: ',
    },
  },
  es: {
    appName: 'TMC Admin',
    tagline: 'Taller local de contenido',
    devBadge: 'DEV',
    prodBadge: 'Producción',
    languageLabel: 'Idioma de la interfaz',
    tabsLabel: 'Vistas',
    tabs: { edit: 'Edición', forum: 'Foro' },
    devNotice:
      'Modo de desarrollo: los borradores se guardan solo localmente en este navegador. Sin producción ni conexión a la nube.',
    prodTitle: 'El editor local está desactivado en la versión de producción',
    prodBody:
      'TMC Admin funciona solo en local (modo de desarrollo). Este sitio de producción está cerrado por defecto y no expone borradores ni edición.',
    list: {
      heading: 'Borradores',
      searchLabel: 'Buscar borradores',
      searchPlaceholder: 'Título, descripción, jugadores, zona…',
      newButton: 'Nuevo borrador',
      duplicateButton: 'Duplicar',
      deleteButton: 'Eliminar borrador',
      deleteBlocked: 'Este ejercicio está en el sitio. Retíralo primero.',
      deleteConfirm: (title) => `¿Eliminar el borrador «${title}»? No se puede deshacer.`,
      empty: 'No hay borradores',
      emptyHint: 'Crea tu primer borrador para empezar.',
      noResults: 'Sin resultados',
      untitled: 'Sin título',
      copySuffix: ' (copia)',
      revisionPrefix: 'rev.',
      kinds: { rondo: 'Rondo', throwin: 'Saque de banda', defence: 'Defensopedia' },
      access: { free: 'Gratis', premium: 'Premium' },
    },
    editor: { heading: 'Edición' },
    preview: { heading: 'Vista previa' },
    emptyState: {
      title: 'Elige un borrador o crea uno nuevo',
      body: 'Abre un borrador de la lista de la izquierda en el editor. Un borrador nuevo empieza en la revisión 0.',
      action: 'Nuevo borrador',
    },
    autosave: {
      idle: 'Guardado localmente',
      pending: 'Guardando…',
      saved: 'Guardado localmente',
      errorPrefix: 'Error al guardar: ',
      retry: 'Reintentar guardado',
    },
    errors: {
      load: 'No se pudieron cargar los borradores: ',
      create: 'No se pudo crear el borrador: ',
      duplicate: 'No se pudo duplicar el borrador: ',
    },
  },
};

const LANG_STORAGE_KEY = 'tmc-admin:lang';

export function isLang(value: unknown): value is Lang {
  return value === 'pl' || value === 'en' || value === 'es';
}

export function readStoredLang(): Lang {
  try {
    const stored = typeof localStorage !== 'undefined' ? localStorage.getItem(LANG_STORAGE_KEY) : null;
    return isLang(stored) ? stored : 'pl';
  } catch {
    return 'pl';
  }
}

export function storeLang(lang: Lang): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Language persistence is optional (private mode, blocked storage).
  }
}

export function newDraftId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `draft-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createEmptyDraft(id: string, kind: Draft['kind'] = 'rondo'): Draft {
  return {
    id,
    kind,
    ...(kind === 'defence' ? { phase: '', unit: '', goal: '', age: '', level: '' } : {}),
    revision: 0,
    title: '',
    description: '',
    players: '',
    zone: '',
    steps: [],
    coaching: [],
    mistakes: [],
    easier: [],
    harder: [],
    variants: [],
    access: 'free',
    projectId: null,
    board: null,
  };
}

export function newDraft(kind: Draft['kind'] = 'rondo'): Draft {
  return createEmptyDraft(newDraftId(), kind);
}

export function duplicateDraft(source: Draft, id: string, copySuffix: string, untitled: string): Draft {
  const baseTitle = source.title.trim() ? source.title : untitled;
  let board: Draft['board'] = source.board;
  if (source.board) {
    try {
      board = typeof structuredClone === 'function' ? structuredClone(source.board) : JSON.parse(JSON.stringify(source.board));
    } catch {
      board = source.board;
    }
  }
  return {
    ...source,
    id,
    revision: 0,
    title: `${baseTitle}${copySuffix}`,
    projectId: null,
    board,
    steps: [...source.steps],
    coaching: [...source.coaching],
    mistakes: [...source.mistakes],
    easier: [...source.easier],
    harder: [...source.harder],
    variants: [...source.variants],
  };
}

export function filterDrafts(drafts: Draft[], query: string): Draft[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return drafts;
  return drafts.filter((draft) =>
    [draft.title, draft.description, draft.players, draft.zone].some((value) => value.toLowerCase().includes(needle)),
  );
}

/** Content identity of a draft, ignoring the storage revision counter. */
export function draftFingerprint(draft: Draft): string {
  return JSON.stringify({ ...draft, revision: 0 });
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return typeof error === 'string' ? error : String(error);
}
