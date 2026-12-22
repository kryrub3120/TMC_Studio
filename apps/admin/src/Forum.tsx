import { useEffect, useId, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import type { Lang } from './types';
import './forum.css';

const STORAGE_KEY = 'tmc.admin.forum.v1';
const STORAGE_VERSION = 1;
const MAX_AUTHOR = 40;
const MAX_TITLE = 120;
const MAX_BODY = 4000;
const MAX_REPLY = 4000;
const MAX_REPORT_NOTE = 300;
const MAX_SEARCH = 120;

const CATEGORY_IDS = ['rondos', 'throwins', 'defence', 'drills', 'tactics', 'questions'] as const;
type CategoryId = (typeof CATEGORY_IDS)[number];

const REASON_IDS = ['spam', 'abuse', 'offtopic', 'other'] as const;
type ReportReason = (typeof REASON_IDS)[number];

type SortMode = 'newest' | 'oldest' | 'replies';
type ForumTab = 'forum' | 'moderation';
type StatusKey = 'threadCreated' | 'replyCreated' | 'reportCreated' | 'reportResolved';
type ValidationKey =
  | 'titleRequired'
  | 'bodyRequired'
  | 'replyRequired'
  | 'authorTooLong'
  | 'reasonRequired'
  | 'noteTooLong';

type ReportTarget =
  | { kind: 'thread'; threadId: string }
  | { kind: 'reply'; threadId: string; replyId: string };

interface ForumReport {
  id: string;
  reason: ReportReason;
  note: string;
  createdAt: string;
  resolved: boolean;
}

interface ForumReply {
  id: string;
  author: string;
  body: string;
  createdAt: string;
  reports: ForumReport[];
}

interface ForumThread {
  id: string;
  title: string;
  category: CategoryId;
  author: string;
  body: string;
  createdAt: string;
  replies: ForumReply[];
  reports: ForumReport[];
}

interface ForumData {
  threads: ForumThread[];
}

interface StoredForumData {
  version: number;
  threads: ForumThread[];
}

interface PendingReport {
  report: ForumReport;
  threadId: string;
  threadTitle: string;
  targetKind: 'thread' | 'reply';
  replyId: string | null;
  replyAuthor: string | null;
  replyBody: string | null;
}

interface NewThreadInput {
  title: string;
  category: CategoryId;
  author: string;
  body: string;
}

const LOCALES: Record<Lang, string> = {
  pl: 'pl-PL',
  en: 'en-GB',
  es: 'es-ES',
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isCategoryId(value: unknown): value is CategoryId {
  return typeof value === 'string' && (CATEGORY_IDS as readonly string[]).includes(value);
}

function isReportReason(value: unknown): value is ReportReason {
  return typeof value === 'string' && (REASON_IDS as readonly string[]).includes(value);
}

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeTimestamp(value: unknown): string {
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    if (!Number.isNaN(parsed)) return new Date(parsed).toISOString();
  }
  return new Date().toISOString();
}

function normalizeId(value: unknown): string {
  return typeof value === 'string' && value.trim() !== '' ? value.trim().slice(0, 80) : createId();
}

function parseReports(value: unknown): ForumReport[] {
  if (!Array.isArray(value)) return [];
  const reports: ForumReport[] = [];
  for (const item of value) {
    if (!isRecord(item) || !isReportReason(item.reason)) continue;
    reports.push({
      id: normalizeId(item.id),
      reason: item.reason,
      note: typeof item.note === 'string' ? item.note.slice(0, MAX_REPORT_NOTE) : '',
      createdAt: normalizeTimestamp(item.createdAt),
      resolved: item.resolved === true,
    });
  }
  return reports;
}

function parseReplies(value: unknown): ForumReply[] {
  if (!Array.isArray(value)) return [];
  const replies: ForumReply[] = [];
  for (const item of value) {
    if (!isRecord(item)) continue;
    const body = typeof item.body === 'string' ? item.body.trim().slice(0, MAX_REPLY) : '';
    if (body === '') continue;
    replies.push({
      id: normalizeId(item.id),
      author: typeof item.author === 'string' ? item.author.trim().slice(0, MAX_AUTHOR) : '',
      body,
      createdAt: normalizeTimestamp(item.createdAt),
      reports: parseReports(item.reports),
    });
  }
  return replies;
}

function parseStoredData(raw: unknown): ForumData {
  if (!isRecord(raw) || raw.version !== STORAGE_VERSION || !Array.isArray(raw.threads)) {
    return { threads: [] };
  }
  const threads: ForumThread[] = [];
  for (const item of raw.threads) {
    if (!isRecord(item) || !isCategoryId(item.category)) continue;
    const title = typeof item.title === 'string' ? item.title.trim().slice(0, MAX_TITLE) : '';
    const body = typeof item.body === 'string' ? item.body.trim().slice(0, MAX_BODY) : '';
    if (title === '' || body === '') continue;
    threads.push({
      id: normalizeId(item.id),
      title,
      category: item.category,
      author: typeof item.author === 'string' ? item.author.trim().slice(0, MAX_AUTHOR) : '',
      body,
      createdAt: normalizeTimestamp(item.createdAt),
      replies: parseReplies(item.replies),
      reports: parseReports(item.reports),
    });
  }
  return { threads };
}

function loadStoredData(): ForumData {
  if (typeof window === 'undefined') return { threads: [] };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { threads: [] };
    return parseStoredData(JSON.parse(raw) as unknown);
  } catch {
    return { threads: [] };
  }
}

function hasPendingReport(reports: ForumReport[]): boolean {
  return reports.some((report) => !report.resolved);
}

function formatDate(iso: string, lang: Lang): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  try {
    return new Intl.DateTimeFormat(LOCALES[lang], {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

function foldText(value: string, lang: Lang): string {
  return value
    .toLocaleLowerCase(LOCALES[lang])
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

interface Messages {
  eyebrow: string;
  title: string;
  lead: string;
  localOnlyTitle: string;
  localOnlyText: string;
  storageError: string;
  tabsLabel: string;
  tabs: { forum: string; moderation: string };
  moderationWithPending: (count: number) => string;
  categories: Record<CategoryId, string>;
  allCategories: string;
  filtersTitle: string;
  searchLabel: string;
  searchPlaceholder: string;
  categoryFilterLabel: string;
  sortLabel: string;
  sort: Record<SortMode, string>;
  onlyUnanswered: string;
  clearFilters: string;
  newThreadButton: string;
  newThreadTitle: string;
  closeForm: string;
  closeFormIcon: string;
  anonymous: string;
  form: {
    authorLabel: string;
    authorPlaceholder: string;
    authorHint: string;
    categoryLabel: string;
    titleLabel: string;
    titlePlaceholder: string;
    bodyLabel: string;
    bodyPlaceholder: string;
    submit: string;
    cancel: string;
  };
  validation: Record<ValidationKey, string>;
  list: {
    heading: string;
    resultInfo: (shown: number, total: number) => string;
    emptyTitle: string;
    emptyText: string;
    emptyFilteredTitle: string;
    emptyFilteredText: string;
    byPrefix: string;
    repliesLabel: string;
    reportedBadge: string;
  };
  thread: {
    back: string;
    notFound: string;
    report: string;
    reported: string;
    reportTitle: string;
    replyHeading: string;
    noReplies: string;
    replyFormTitle: string;
    replyBodyLabel: string;
    replyBodyPlaceholder: string;
    replySubmit: string;
  };
  report: {
    reasonLabel: string;
    reasonPlaceholder: string;
    reasons: Record<ReportReason, string>;
    noteLabel: string;
    notePlaceholder: string;
    submit: string;
    cancel: string;
    targetThread: string;
    targetReply: string;
  };
  moderation: {
    heading: string;
    lead: string;
    emptyTitle: string;
    emptyText: string;
    targetThread: string;
    targetReply: string;
    threadPrefix: string;
    replyPrefix: string;
    reasonPrefix: string;
    notePrefix: string;
    datePrefix: string;
    showThread: string;
    resolve: string;
  };
  status: Record<StatusKey, string>;
  footer: { dataLabel: string; dataValue: string };
}


const MESSAGES: Record<Lang, Messages> = {
  pl: {
    eyebrow: 'TMC Admin',
    title: 'Forum taktyczne',
    lead: 'Mały lokalny prototyp forum taktycznego: kategorie, nowe tematy, odpowiedzi, filtrowanie i zgłaszanie do moderacji.',
    localOnlyTitle: 'Pamięć tej przeglądarki',
    localOnlyText:
      'Dane forum zapisują się tylko lokalnie w tej przeglądarce (localStorage). Nic nie trafia na serwer, a wyczyszczenie danych witryny usuwa wpisy.',
    storageError:
      'Nie udało się zapisać danych w tej przeglądarce. Sprawdź ustawienia pamięci lokalnej.',
    tabsLabel: 'Widoki forum',
    tabs: { forum: 'Forum', moderation: 'Moderacja' },
    moderationWithPending: (count) => `Moderacja — oczekujące zgłoszenia: ${count}`,
    categories: {
      rondos: 'Ronda',
      throwins: 'Auty',
      defence: 'Obrona',
      drills: 'Ćwiczenia',
      tactics: 'Taktyka',
      questions: 'Pytania do trenerów',
    },
    allCategories: 'Wszystkie',
    filtersTitle: 'Filtry',
    searchLabel: 'Szukaj',
    searchPlaceholder: 'Tytuł, treść lub autor…',
    categoryFilterLabel: 'Kategoria',
    sortLabel: 'Sortowanie',
    sort: { newest: 'Najnowsze', oldest: 'Najstarsze', replies: 'Najwięcej odpowiedzi' },
    onlyUnanswered: 'Tylko bez odpowiedzi',
    clearFilters: 'Wyczyść filtry',
    newThreadButton: 'Nowy temat',
    newThreadTitle: 'Utwórz nowy temat',
    closeForm: 'Zamknij formularz',
    closeFormIcon: 'Zamknij formularz nowego tematu',
    anonymous: 'Anonim',
    form: {
      authorLabel: 'Nick (opcjonalnie)',
      authorPlaceholder: 'np. Trener',
      authorHint: 'Puste pole oznacza wpis jako anonimowy.',
      categoryLabel: 'Kategoria',
      titleLabel: 'Tytuł',
      titlePlaceholder: 'Krótki tytuł tematu',
      bodyLabel: 'Treść',
      bodyPlaceholder: 'Opisz pomysł, pytanie albo ćwiczenie…',
      submit: 'Opublikuj temat',
      cancel: 'Anuluj',
    },
    validation: {
      titleRequired: 'Podaj tytuł tematu.',
      bodyRequired: 'Podaj treść tematu.',
      replyRequired: 'Podaj treść odpowiedzi.',
      authorTooLong: 'Nick jest za długi (maks. 40 znaków).',
      reasonRequired: 'Wybierz powód zgłoszenia.',
      noteTooLong: 'Uwagi są za długie (maks. 300 znaków).',
    },
    list: {
      heading: 'Tematy',
      resultInfo: (shown, total) => `Widoczne: ${shown} z ${total}`,
      emptyTitle: 'Brak tematów',
      emptyText: 'Dodaj pierwszy temat i zacznij rozmowę o taktyce.',
      emptyFilteredTitle: 'Brak wyników',
      emptyFilteredText: 'Żaden temat nie pasuje do wybranych filtrów.',
      byPrefix: 'Autor: ',
      repliesLabel: 'Odpowiedzi: ',
      reportedBadge: 'Zgłoszenie oczekuje',
    },
    thread: {
      back: '← Wróć do listy tematów',
      notFound: 'Nie znaleziono tematu.',
      report: 'Zgłoś',
      reported: 'Zgłoszenie oczekuje',
      reportTitle: 'Zgłoś do moderacji',
      replyHeading: 'Odpowiedzi',
      noReplies: 'Brak odpowiedzi. Dodaj pierwszą.',
      replyFormTitle: 'Dodaj odpowiedź',
      replyBodyLabel: 'Treść odpowiedzi',
      replyBodyPlaceholder: 'Napisz odpowiedź…',
      replySubmit: 'Dodaj odpowiedź',
    },
    report: {
      reasonLabel: 'Powód',
      reasonPlaceholder: 'Wybierz powód',
      reasons: {
        spam: 'Spam',
        abuse: 'Obraźliwy język lub nękanie',
        offtopic: 'Nie na temat',
        other: 'Inny powód',
      },
      noteLabel: 'Uwagi (opcjonalnie)',
      notePlaceholder: 'Dodaj kontekst dla moderatora…',
      submit: 'Wyślij zgłoszenie',
      cancel: 'Anuluj',
      targetThread: 'Zgłoszenie tematu',
      targetReply: 'Zgłoszenie odpowiedzi',
    },
    moderation: {
      heading: 'Kolejka moderacji',
      lead: 'Oczekujące zgłoszenia zapisane w tej przeglądarce. Oznacz je jako rozpatrzone po weryfikacji.',
      emptyTitle: 'Brak oczekujących zgłoszeń',
      emptyText: 'Gdy ktoś zgłosi temat albo odpowiedź, pojawi się tutaj.',
      targetThread: 'Temat',
      targetReply: 'Odpowiedź',
      threadPrefix: 'Temat: ',
      replyPrefix: 'Odpowiedź: ',
      reasonPrefix: 'Powód: ',
      notePrefix: 'Uwagi: ',
      datePrefix: 'Data zgłoszenia: ',
      showThread: 'Pokaż temat',
      resolve: 'Oznacz jako rozpatrzone',
    },
    status: {
      threadCreated: 'Temat opublikowany lokalnie.',
      replyCreated: 'Odpowiedź dodana lokalnie.',
      reportCreated: 'Zgłoszenie zapisane w lokalnej kolejce moderacji.',
      reportResolved: 'Zgłoszenie oznaczone jako rozpatrzone.',
    },
    footer: { dataLabel: 'Dane lokalne', dataValue: 'localStorage · tmc.admin.forum.v1' },
  },


  en: {
    eyebrow: 'TMC Admin',
    title: 'Tactical forum',
    lead: 'A small local football tactics forum prototype: categories, new threads, replies, filtering and reporting to moderation.',
    localOnlyTitle: 'Stored in this browser only',
    localOnlyText:
      'Forum data is saved only in this browser (localStorage). Nothing is sent to a server, and clearing site data removes all posts.',
    storageError:
      'Could not save data in this browser. Check your local storage settings.',
    tabsLabel: 'Forum views',
    tabs: { forum: 'Forum', moderation: 'Moderation' },
    moderationWithPending: (count) => `Moderation — pending reports: ${count}`,
    categories: {
      rondos: 'Rondos',
      throwins: 'Throw-ins',
      defence: 'Defence',
      drills: 'Drills',
      tactics: 'Tactics',
      questions: 'Coaching questions',
    },
    allCategories: 'All',
    filtersTitle: 'Filters',
    searchLabel: 'Search',
    searchPlaceholder: 'Title, body or author…',
    categoryFilterLabel: 'Category',
    sortLabel: 'Sort',
    sort: { newest: 'Newest', oldest: 'Oldest', replies: 'Most replies' },
    onlyUnanswered: 'Unanswered only',
    clearFilters: 'Clear filters',
    newThreadButton: 'New thread',
    newThreadTitle: 'Create a new thread',
    closeForm: 'Close form',
    closeFormIcon: 'Close new thread form',
    anonymous: 'Anonymous',
    form: {
      authorLabel: 'Nickname (optional)',
      authorPlaceholder: 'e.g. Coach',
      authorHint: 'Leave empty to post as anonymous.',
      categoryLabel: 'Category',
      titleLabel: 'Title',
      titlePlaceholder: 'Short thread title',
      bodyLabel: 'Body',
      bodyPlaceholder: 'Describe an idea, question or drill…',
      submit: 'Publish thread',
      cancel: 'Cancel',
    },
    validation: {
      titleRequired: 'Enter a thread title.',
      bodyRequired: 'Enter the thread body.',
      replyRequired: 'Enter the reply body.',
      authorTooLong: 'Nickname is too long (max 40 characters).',
      reasonRequired: 'Select a report reason.',
      noteTooLong: 'Note is too long (max 300 characters).',
    },
    list: {
      heading: 'Threads',
      resultInfo: (shown, total) => `Showing ${shown} of ${total}`,
      emptyTitle: 'No threads yet',
      emptyText: 'Create the first thread and start a tactics discussion.',
      emptyFilteredTitle: 'No matches',
      emptyFilteredText: 'No thread matches the selected filters.',
      byPrefix: 'By: ',
      repliesLabel: 'Replies: ',
      reportedBadge: 'Report pending',
    },
    thread: {
      back: '← Back to thread list',
      notFound: 'Thread not found.',
      report: 'Report',
      reported: 'Report pending',
      reportTitle: 'Report to moderation',
      replyHeading: 'Replies',
      noReplies: 'No replies yet. Add the first one.',
      replyFormTitle: 'Add a reply',
      replyBodyLabel: 'Reply body',
      replyBodyPlaceholder: 'Write your reply…',
      replySubmit: 'Post reply',
    },
    report: {
      reasonLabel: 'Reason',
      reasonPlaceholder: 'Select a reason',
      reasons: {
        spam: 'Spam',
        abuse: 'Abusive language or harassment',
        offtopic: 'Off-topic',
        other: 'Other',
      },
      noteLabel: 'Note (optional)',
      notePlaceholder: 'Add context for the moderator…',
      submit: 'Send report',
      cancel: 'Cancel',
      targetThread: 'Thread report',
      targetReply: 'Reply report',
    },
    moderation: {
      heading: 'Moderation queue',
      lead: 'Pending reports stored in this browser. Mark them reviewed once checked.',
      emptyTitle: 'No pending reports',
      emptyText: 'Reports about threads or replies will appear here.',
      targetThread: 'Thread',
      targetReply: 'Reply',
      threadPrefix: 'Thread: ',
      replyPrefix: 'Reply: ',
      reasonPrefix: 'Reason: ',
      notePrefix: 'Note: ',
      datePrefix: 'Reported: ',
      showThread: 'View thread',
      resolve: 'Mark as reviewed',
    },
    status: {
      threadCreated: 'Thread published locally.',
      replyCreated: 'Reply added locally.',
      reportCreated: 'Report saved in the local moderation queue.',
      reportResolved: 'Report marked as reviewed.',
    },
    footer: { dataLabel: 'Local data', dataValue: 'localStorage · tmc.admin.forum.v1' },
  },


  es: {
    eyebrow: 'TMC Admin',
    title: 'Foro táctico',
    lead: 'Pequeño prototipo local de foro táctico: categorías, temas nuevos, respuestas, filtros e informes a moderación.',
    localOnlyTitle: 'Solo en este navegador',
    localOnlyText:
      'Los datos del foro se guardan solo en este navegador (localStorage). No se envían a ningún servidor y, al borrar los datos del sitio, se eliminan las publicaciones.',
    storageError:
      'No se pudieron guardar los datos en este navegador. Revisa la configuración de almacenamiento local.',
    tabsLabel: 'Vistas del foro',
    tabs: { forum: 'Foro', moderation: 'Moderación' },
    moderationWithPending: (count) => `Moderación — informes pendientes: ${count}`,
    categories: {
      rondos: 'Rondos',
      throwins: 'Saques de banda',
      defence: 'Defensa',
      drills: 'Ejercicios',
      tactics: 'Táctica',
      questions: 'Preguntas de entrenamiento',
    },
    allCategories: 'Todas',
    filtersTitle: 'Filtros',
    searchLabel: 'Buscar',
    searchPlaceholder: 'Título, texto o autor…',
    categoryFilterLabel: 'Categoría',
    sortLabel: 'Ordenar',
    sort: { newest: 'Más recientes', oldest: 'Más antiguos', replies: 'Más respuestas' },
    onlyUnanswered: 'Solo sin respuestas',
    clearFilters: 'Limpiar filtros',
    newThreadButton: 'Nuevo tema',
    newThreadTitle: 'Crear un tema nuevo',
    closeForm: 'Cerrar formulario',
    closeFormIcon: 'Cerrar formulario de tema nuevo',
    anonymous: 'Anónimo',
    form: {
      authorLabel: 'Apodo (opcional)',
      authorPlaceholder: 'p. ej. Entrenador',
      authorHint: 'Si lo dejas vacío, se publicará como anónimo.',
      categoryLabel: 'Categoría',
      titleLabel: 'Título',
      titlePlaceholder: 'Título breve del tema',
      bodyLabel: 'Contenido',
      bodyPlaceholder: 'Describe una idea, pregunta o ejercicio…',
      submit: 'Publicar tema',
      cancel: 'Cancelar',
    },
    validation: {
      titleRequired: 'Escribe un título para el tema.',
      bodyRequired: 'Escribe el contenido del tema.',
      replyRequired: 'Escribe el contenido de la respuesta.',
      authorTooLong: 'El apodo es demasiado largo (máx. 40 caracteres).',
      reasonRequired: 'Elige un motivo para el informe.',
      noteTooLong: 'La nota es demasiado larga (máx. 300 caracteres).',
    },
    list: {
      heading: 'Temas',
      resultInfo: (shown, total) => `Mostrando ${shown} de ${total}`,
      emptyTitle: 'Todavía no hay temas',
      emptyText: 'Crea el primer tema y empieza la conversación táctica.',
      emptyFilteredTitle: 'Sin resultados',
      emptyFilteredText: 'Ningún tema coincide con los filtros seleccionados.',
      byPrefix: 'Autor: ',
      repliesLabel: 'Respuestas: ',
      reportedBadge: 'Informe pendiente',
    },
    thread: {
      back: '← Volver a la lista de temas',
      notFound: 'No se encontró el tema.',
      report: 'Informar',
      reported: 'Informe pendiente',
      reportTitle: 'Informar a moderación',
      replyHeading: 'Respuestas',
      noReplies: 'Aún no hay respuestas. Añade la primera.',
      replyFormTitle: 'Añadir una respuesta',
      replyBodyLabel: 'Contenido de la respuesta',
      replyBodyPlaceholder: 'Escribe tu respuesta…',
      replySubmit: 'Añadir respuesta',
    },
    report: {
      reasonLabel: 'Motivo',
      reasonPlaceholder: 'Elige un motivo',
      reasons: {
        spam: 'Spam',
        abuse: 'Lenguaje ofensivo o acoso',
        offtopic: 'Fuera de tema',
        other: 'Otro motivo',
      },
      noteLabel: 'Comentario (opcional)',
      notePlaceholder: 'Añade contexto para el moderador…',
      submit: 'Enviar informe',
      cancel: 'Cancelar',
      targetThread: 'Informe del tema',
      targetReply: 'Informe de la respuesta',
    },
    moderation: {
      heading: 'Cola de moderación',
      lead: 'Informes pendientes guardados en este navegador. Márcalos como revisados cuando los compruebes.',
      emptyTitle: 'No hay informes pendientes',
      emptyText: 'Cuando alguien informe de un tema o una respuesta, aparecerá aquí.',
      targetThread: 'Tema',
      targetReply: 'Respuesta',
      threadPrefix: 'Tema: ',
      replyPrefix: 'Respuesta: ',
      reasonPrefix: 'Motivo: ',
      notePrefix: 'Comentario: ',
      datePrefix: 'Fecha del informe: ',
      showThread: 'Ver tema',
      resolve: 'Marcar como revisado',
    },
    status: {
      threadCreated: 'Tema publicado localmente.',
      replyCreated: 'Respuesta añadida localmente.',
      reportCreated: 'Informe guardado en la cola local de moderación.',
      reportResolved: 'Informe marcado como revisado.',
    },
    footer: { dataLabel: 'Datos locales', dataValue: 'localStorage · tmc.admin.forum.v1' },
  },
};


function displayAuthor(author: string, t: Messages): string {
  return author.trim() !== '' ? author : t.anonymous;
}

interface ThreadErrors {
  author?: ValidationKey;
  title?: ValidationKey;
  body?: ValidationKey;
}

function ThreadComposer({
  t,
  onCancel,
  onCreate,
}: {
  t: Messages;
  onCancel: () => void;
  onCreate: (input: NewThreadInput) => void;
}) {
  const id = useId();
  const [author, setAuthor] = useState('');
  const [category, setCategory] = useState<CategoryId>('rondos');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [errors, setErrors] = useState<ThreadErrors>({});

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: ThreadErrors = {};
    if (title.trim() === '') nextErrors.title = 'titleRequired';
    if (body.trim() === '') nextErrors.body = 'bodyRequired';
    if (author.trim().length > MAX_AUTHOR) nextErrors.author = 'authorTooLong';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    onCreate({ title: title.trim(), category, author: author.trim(), body: body.trim() });
  }

  return (
    <form
      className="tmc-forum__card tmc-forum__form"
      onSubmit={handleSubmit}
      noValidate
      aria-labelledby={`${id}-heading`}
    >
      <div className="tmc-forum__form-head">
        <h3 id={`${id}-heading`}>{t.newThreadTitle}</h3>
        <button
          type="button"
          className="tmc-forum__icon-button"
          onClick={onCancel}
          aria-label={t.closeFormIcon}
        >
          ×
        </button>
      </div>

      <div className="tmc-forum__form-grid">
        <div className="tmc-forum__field">
          <label htmlFor={`${id}-author`}>{t.form.authorLabel}</label>
          <input
            id={`${id}-author`}
            className="tmc-forum__input"
            type="text"
            value={author}
            onChange={(event) => setAuthor(event.target.value)}
            maxLength={MAX_AUTHOR}
            placeholder={t.form.authorPlaceholder}
            autoComplete="off"
            aria-invalid={errors.author ? 'true' : undefined}
            aria-describedby={`${id}-author-hint`}
          />
          <p id={`${id}-author-hint`} className="tmc-forum__hint">
            {t.form.authorHint}
          </p>
          {errors.author && <p className="tmc-forum__error">{t.validation[errors.author]}</p>}
        </div>

        <div className="tmc-forum__field">
          <label htmlFor={`${id}-category`}>{t.form.categoryLabel}</label>
          <select
            id={`${id}-category`}
            className="tmc-forum__select"
            value={category}
            onChange={(event) => {
              if (isCategoryId(event.target.value)) setCategory(event.target.value);
            }}
          >
            {CATEGORY_IDS.map((categoryId) => (
              <option key={categoryId} value={categoryId}>
                {t.categories[categoryId]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="tmc-forum__field">
        <label htmlFor={`${id}-title`}>{t.form.titleLabel}</label>
        <input
          id={`${id}-title`}
          className="tmc-forum__input"
          type="text"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={MAX_TITLE}
          placeholder={t.form.titlePlaceholder}
          autoFocus
          aria-invalid={errors.title ? 'true' : undefined}
          aria-describedby={errors.title ? `${id}-title-error` : undefined}
        />
        {errors.title && (
          <p id={`${id}-title-error`} className="tmc-forum__error">
            {t.validation[errors.title]}
          </p>
        )}
      </div>

      <div className="tmc-forum__field">
        <label htmlFor={`${id}-body`}>{t.form.bodyLabel}</label>
        <textarea
          id={`${id}-body`}
          className="tmc-forum__textarea"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          rows={5}
          maxLength={MAX_BODY}
          placeholder={t.form.bodyPlaceholder}
          aria-invalid={errors.body ? 'true' : undefined}
          aria-describedby={errors.body ? `${id}-body-error` : undefined}
        />
        {errors.body && (
          <p id={`${id}-body-error`} className="tmc-forum__error">
            {t.validation[errors.body]}
          </p>
        )}
      </div>

      <div className="tmc-forum__form-actions">
        <button type="submit" className="tmc-forum__button tmc-forum__button--primary">
          {t.form.submit}
        </button>
        <button type="button" className="tmc-forum__button tmc-forum__button--ghost" onClick={onCancel}>
          {t.form.cancel}
        </button>
      </div>
    </form>
  );
}


interface ReplyErrors {
  author?: ValidationKey;
  body?: ValidationKey;
}

function ReplyComposer({
  t,
  onReply,
}: {
  t: Messages;
  onReply: (author: string, body: string) => void;
}) {
  const id = useId();
  const [author, setAuthor] = useState('');
  const [body, setBody] = useState('');
  const [errors, setErrors] = useState<ReplyErrors>({});

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: ReplyErrors = {};
    if (author.trim().length > MAX_AUTHOR) nextErrors.author = 'authorTooLong';
    if (body.trim() === '') nextErrors.body = 'replyRequired';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    onReply(author.trim(), body.trim());
    setBody('');
  }

  return (
    <form
      className="tmc-forum__card tmc-forum__form"
      onSubmit={handleSubmit}
      noValidate
      aria-labelledby={`${id}-heading`}
    >
      <h3 id={`${id}-heading`}>{t.thread.replyFormTitle}</h3>

      <div className="tmc-forum__field">
        <label htmlFor={`${id}-author`}>{t.form.authorLabel}</label>
        <input
          id={`${id}-author`}
          className="tmc-forum__input"
          type="text"
          value={author}
          onChange={(event) => setAuthor(event.target.value)}
          maxLength={MAX_AUTHOR}
          placeholder={t.form.authorPlaceholder}
          autoComplete="off"
          aria-invalid={errors.author ? 'true' : undefined}
          aria-describedby={`${id}-author-hint`}
        />
        <p id={`${id}-author-hint`} className="tmc-forum__hint">
          {t.form.authorHint}
        </p>
        {errors.author && <p className="tmc-forum__error">{t.validation[errors.author]}</p>}
      </div>

      <div className="tmc-forum__field">
        <label htmlFor={`${id}-body`}>{t.thread.replyBodyLabel}</label>
        <textarea
          id={`${id}-body`}
          className="tmc-forum__textarea"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          rows={4}
          maxLength={MAX_REPLY}
          placeholder={t.thread.replyBodyPlaceholder}
          aria-invalid={errors.body ? 'true' : undefined}
          aria-describedby={errors.body ? `${id}-body-error` : undefined}
        />
        {errors.body && (
          <p id={`${id}-body-error`} className="tmc-forum__error">
            {t.validation[errors.body]}
          </p>
        )}
      </div>

      <div className="tmc-forum__form-actions">
        <button type="submit" className="tmc-forum__button tmc-forum__button--primary">
          {t.thread.replySubmit}
        </button>
      </div>
    </form>
  );
}


interface ReportErrors {
  reason?: ValidationKey;
  note?: ValidationKey;
}

function ReportForm({
  t,
  targetKind,
  onCancel,
  onSubmit,
}: {
  t: Messages;
  targetKind: 'thread' | 'reply';
  onCancel: () => void;
  onSubmit: (reason: ReportReason, note: string) => void;
}) {
  const id = useId();
  const [reason, setReason] = useState<ReportReason | ''>('');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<ReportErrors>({});

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedNote = note.trim();
    const nextErrors: ReportErrors = {};
    if (reason === '') nextErrors.reason = 'reasonRequired';
    if (trimmedNote.length > MAX_REPORT_NOTE) nextErrors.note = 'noteTooLong';
    setErrors(nextErrors);
    if (reason === '' || Object.keys(nextErrors).length > 0) return;
    onSubmit(reason, trimmedNote);
  }

  return (
    <form
      className="tmc-forum__report-form"
      onSubmit={handleSubmit}
      noValidate
      aria-labelledby={`${id}-heading`}
    >
      <p id={`${id}-heading`} className="tmc-forum__report-title">
        {t.thread.reportTitle}
      </p>
      <p className="tmc-forum__report-target">
        {targetKind === 'thread' ? t.report.targetThread : t.report.targetReply}
      </p>

      <div className="tmc-forum__field">
        <label htmlFor={`${id}-reason`}>{t.report.reasonLabel}</label>
        <select
          id={`${id}-reason`}
          className="tmc-forum__select"
          value={reason}
          onChange={(event) => {
            const value = event.target.value;
            setReason(isReportReason(value) ? value : '');
          }}
          aria-invalid={errors.reason ? 'true' : undefined}
          aria-describedby={errors.reason ? `${id}-reason-error` : undefined}
        >
          <option value="">{t.report.reasonPlaceholder}</option>
          {REASON_IDS.map((reasonId) => (
            <option key={reasonId} value={reasonId}>
              {t.report.reasons[reasonId]}
            </option>
          ))}
        </select>
        {errors.reason && (
          <p id={`${id}-reason-error`} className="tmc-forum__error">
            {t.validation[errors.reason]}
          </p>
        )}
      </div>

      <div className="tmc-forum__field">
        <label htmlFor={`${id}-note`}>{t.report.noteLabel}</label>
        <textarea
          id={`${id}-note`}
          className="tmc-forum__textarea tmc-forum__textarea--short"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          rows={2}
          maxLength={MAX_REPORT_NOTE}
          placeholder={t.report.notePlaceholder}
          aria-invalid={errors.note ? 'true' : undefined}
          aria-describedby={errors.note ? `${id}-note-error` : undefined}
        />
        {errors.note && (
          <p id={`${id}-note-error`} className="tmc-forum__error">
            {t.validation[errors.note]}
          </p>
        )}
      </div>

      <div className="tmc-forum__form-actions">
        <button type="submit" className="tmc-forum__button tmc-forum__button--primary">
          {t.report.submit}
        </button>
        <button type="button" className="tmc-forum__button tmc-forum__button--ghost" onClick={onCancel}>
          {t.report.cancel}
        </button>
      </div>
    </form>
  );
}


function isSortMode(value: string): value is SortMode {
  return value === 'newest' || value === 'oldest' || value === 'replies';
}

function excerpt(text: string, maxLength: number): string {
  const singleLine = text.replace(/\s+/g, ' ').trim();
  if (singleLine.length <= maxLength) return singleLine;
  return `${singleLine.slice(0, maxLength).trimEnd()}…`;
}

export function Forum({ lang }: { lang: Lang }) {
  const t = MESSAGES[lang];
  const baseId = useId();
  const [data, setData] = useState<ForumData>(() => loadStoredData());
  const [storageError, setStorageError] = useState(false);
  const [tab, setTab] = useState<ForumTab>('forum');
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryId | 'all'>('all');
  const [sortMode, setSortMode] = useState<SortMode>('newest');
  const [onlyUnanswered, setOnlyUnanswered] = useState(false);
  const [statusKey, setStatusKey] = useState<StatusKey | null>(null);
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const stored: StoredForumData = { version: STORAGE_VERSION, threads: data.threads };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, [data]);

  const pendingReports = useMemo<PendingReport[]>(() => {
    const items: PendingReport[] = [];
    for (const thread of data.threads) {
      for (const report of thread.reports) {
        if (!report.resolved) {
          items.push({
            report,
            threadId: thread.id,
            threadTitle: thread.title,
            targetKind: 'thread',
            replyId: null,
            replyAuthor: null,
            replyBody: null,
          });
        }
      }
      for (const reply of thread.replies) {
        for (const report of reply.reports) {
          if (!report.resolved) {
            items.push({
              report,
              threadId: thread.id,
              threadTitle: thread.title,
              targetKind: 'reply',
              replyId: reply.id,
              replyAuthor: reply.author,
              replyBody: reply.body,
            });
          }
        }
      }
    }
    return items.sort((a, b) => Date.parse(b.report.createdAt) - Date.parse(a.report.createdAt));
  }, [data.threads]);

  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryId, number> = {
      rondos: 0,
      throwins: 0,
      defence: 0,
      drills: 0,
      tactics: 0,
      questions: 0,
    };
    for (const thread of data.threads) {
      counts[thread.category] += 1;
    }
    return counts;
  }, [data.threads]);

  const visibleThreads = useMemo(() => {
    const query = foldText(search.trim(), lang);
    const filtered = data.threads.filter((thread) => {
      if (categoryFilter !== 'all' && thread.category !== categoryFilter) return false;
      if (onlyUnanswered && thread.replies.length > 0) return false;
      if (query === '') return true;
      const haystack = foldText(`${thread.title} ${thread.body} ${thread.author}`, lang);
      return haystack.includes(query);
    });
    return filtered.sort((a, b) => {
      if (sortMode === 'replies') {
        const repliesDiff = b.replies.length - a.replies.length;
        if (repliesDiff !== 0) return repliesDiff;
        return Date.parse(b.createdAt) - Date.parse(a.createdAt);
      }
      const timeDiff = Date.parse(a.createdAt) - Date.parse(b.createdAt);
      return sortMode === 'oldest' ? timeDiff : -timeDiff;
    });
  }, [data.threads, search, categoryFilter, onlyUnanswered, sortMode, lang]);

  const selectedThread =
    selectedThreadId === null
      ? null
      : data.threads.find((thread) => thread.id === selectedThreadId) ?? null;
  const filtersActive = search.trim() !== '' || categoryFilter !== 'all' || onlyUnanswered;

  function switchTab(next: ForumTab) {
    setTab(next);
    setSelectedThreadId(null);
    setComposerOpen(false);
    setReportTarget(null);
    setStatusKey(null);
  }

  function clearFilters() {
    setSearch('');
    setCategoryFilter('all');
    setOnlyUnanswered(false);
  }

  function openThread(threadId: string) {
    setTab('forum');
    setSelectedThreadId(threadId);
    setComposerOpen(false);
    setReportTarget(null);
    setStatusKey(null);
  }

  function backToList() {
    setSelectedThreadId(null);
    setReportTarget(null);
    setStatusKey(null);
  }

  function createThread(input: NewThreadInput) {
    const thread: ForumThread = {
      id: createId(),
      title: input.title.slice(0, MAX_TITLE),
      category: input.category,
      author: input.author.slice(0, MAX_AUTHOR),
      body: input.body.slice(0, MAX_BODY),
      createdAt: new Date().toISOString(),
      replies: [],
      reports: [],
    };
    setData((previous) => ({ threads: [thread, ...previous.threads] }));
    setComposerOpen(false);
    setSearch('');
    setCategoryFilter('all');
    setOnlyUnanswered(false);
    setSortMode('newest');
    setTab('forum');
    setSelectedThreadId(thread.id);
    setReportTarget(null);
    setStatusKey('threadCreated');
  }

  function addReply(threadId: string, author: string, body: string) {
    const reply: ForumReply = {
      id: createId(),
      author: author.slice(0, MAX_AUTHOR),
      body: body.slice(0, MAX_REPLY),
      createdAt: new Date().toISOString(),
      reports: [],
    };
    setData((previous) => ({
      threads: previous.threads.map((thread) =>
        thread.id === threadId ? { ...thread, replies: [...thread.replies, reply] } : thread,
      ),
    }));
    setStatusKey('replyCreated');
  }


  function submitReport(target: ReportTarget, reason: ReportReason, note: string) {
    const report: ForumReport = {
      id: createId(),
      reason,
      note: note.slice(0, MAX_REPORT_NOTE),
      createdAt: new Date().toISOString(),
      resolved: false,
    };
    setData((previous) => ({
      threads: previous.threads.map((thread) => {
        if (thread.id !== target.threadId) return thread;
        if (target.kind === 'thread') {
          return { ...thread, reports: [...thread.reports, report] };
        }
        return {
          ...thread,
          replies: thread.replies.map((reply) =>
            reply.id === target.replyId ? { ...reply, reports: [...reply.reports, report] } : reply,
          ),
        };
      }),
    }));
    setReportTarget(null);
    setStatusKey('reportCreated');
  }

  function resolveReport(item: PendingReport) {
    setData((previous) => ({
      threads: previous.threads.map((thread) => {
        if (thread.id !== item.threadId) return thread;
        if (item.targetKind === 'thread') {
          return {
            ...thread,
            reports: thread.reports.map((report) =>
              report.id === item.report.id ? { ...report, resolved: true } : report,
            ),
          };
        }
        return {
          ...thread,
          replies: thread.replies.map((reply) =>
            reply.id === item.replyId
              ? {
                  ...reply,
                  reports: reply.reports.map((report) =>
                    report.id === item.report.id ? { ...report, resolved: true } : report,
                  ),
                }
              : reply,
          ),
        };
      }),
    }));
    setStatusKey('reportResolved');
  }

  return (
    <section className="tmc-forum" aria-labelledby={`${baseId}-title`} lang={lang}>
      <div className="tmc-forum__shell">
        <header className="tmc-forum__header">
          <p className="tmc-forum__eyebrow">{t.eyebrow}</p>
          <h1 id={`${baseId}-title`} className="tmc-forum__title">
            {t.title}
          </h1>
          <p className="tmc-forum__lead">{t.lead}</p>
        </header>

        <aside className="tmc-forum__notice" role="note">
          <span className="tmc-forum__notice-mark" aria-hidden="true">
            i
          </span>
          <div>
            <p className="tmc-forum__notice-title">{t.localOnlyTitle}</p>
            <p className="tmc-forum__notice-text">{t.localOnlyText}</p>
          </div>
        </aside>

        {storageError && (
          <p className="tmc-forum__alert" role="alert">
            {t.storageError}
          </p>
        )}

        <nav className="tmc-forum__tabs" aria-label={t.tabsLabel}>
          <button
            type="button"
            className={`tmc-forum__tab${tab === 'forum' ? ' tmc-forum__tab--active' : ''}`}
            aria-current={tab === 'forum' ? 'page' : undefined}
            onClick={() => switchTab('forum')}
          >
            {t.tabs.forum}
          </button>
          <button
            type="button"
            className={`tmc-forum__tab${tab === 'moderation' ? ' tmc-forum__tab--active' : ''}`}
            aria-current={tab === 'moderation' ? 'page' : undefined}
            aria-label={
              pendingReports.length > 0 ? t.moderationWithPending(pendingReports.length) : undefined
            }
            onClick={() => switchTab('moderation')}
          >
            {t.tabs.moderation}
            {pendingReports.length > 0 && (
              <span className="tmc-forum__count" aria-hidden="true">
                {pendingReports.length}
              </span>
            )}
          </button>
        </nav>

        <div className="tmc-forum__status" role="status" aria-live="polite">
          {statusKey !== null ? t.status[statusKey] : ''}
        </div>

        <div className="tmc-forum__main">
          {tab === 'moderation' ? (
            <ModerationView
              t={t}
              lang={lang}
              items={pendingReports}
              onShowThread={openThread}
              onResolve={resolveReport}
            />
          ) : selectedThreadId !== null ? (
            <ThreadView
              thread={selectedThread}
              t={t}
              lang={lang}
              reportTarget={reportTarget}
              onBack={backToList}
              onOpenReport={setReportTarget}
              onCancelReport={() => setReportTarget(null)}
              onSubmitReport={submitReport}
              onReply={addReply}
            />
          ) : (
            <section className="tmc-forum__list" aria-labelledby={`${baseId}-threads`}>

              <div className="tmc-forum__section-head">
                <div>
                  <h2 id={`${baseId}-threads`} className="tmc-forum__heading">
                    {t.list.heading}
                  </h2>
                  {data.threads.length > 0 && (
                    <p className="tmc-forum__section-meta">
                      {t.list.resultInfo(visibleThreads.length, data.threads.length)}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  className="tmc-forum__button tmc-forum__button--primary"
                  onClick={() => setComposerOpen((open) => !open)}
                  aria-expanded={composerOpen}
                  aria-controls={composerOpen ? `${baseId}-composer` : undefined}
                >
                  {composerOpen ? t.closeForm : t.newThreadButton}
                </button>
              </div>

              {composerOpen && (
                <div id={`${baseId}-composer`}>
                  <ThreadComposer
                    t={t}
                    onCancel={() => setComposerOpen(false)}
                    onCreate={createThread}
                  />
                </div>
              )}

              <section className="tmc-forum__card tmc-forum__filters" aria-label={t.filtersTitle}>
                <div className="tmc-forum__filters-grid">
                  <div className="tmc-forum__field">
                    <label htmlFor={`${baseId}-search`}>{t.searchLabel}</label>
                    <input
                      id={`${baseId}-search`}
                      className="tmc-forum__input"
                      type="search"
                      value={search}
                      onChange={(event) => setSearch(event.target.value.slice(0, MAX_SEARCH))}
                      maxLength={MAX_SEARCH}
                      placeholder={t.searchPlaceholder}
                    />
                  </div>

                  <div className="tmc-forum__field">
                    <label htmlFor={`${baseId}-sort`}>{t.sortLabel}</label>
                    <select
                      id={`${baseId}-sort`}
                      className="tmc-forum__select"
                      value={sortMode}
                      onChange={(event) => {
                        const value = event.target.value;
                        if (isSortMode(value)) setSortMode(value);
                      }}
                    >
                      <option value="newest">{t.sort.newest}</option>
                      <option value="oldest">{t.sort.oldest}</option>
                      <option value="replies">{t.sort.replies}</option>
                    </select>
                  </div>

                  <label className="tmc-forum__checkbox">
                    <input
                      type="checkbox"
                      checked={onlyUnanswered}
                      onChange={(event) => setOnlyUnanswered(event.target.checked)}
                    />
                    <span>{t.onlyUnanswered}</span>
                  </label>

                  {filtersActive && (
                    <button
                      type="button"
                      className="tmc-forum__button tmc-forum__button--ghost"
                      onClick={clearFilters}
                    >
                      {t.clearFilters}
                    </button>
                  )}
                </div>


                <div className="tmc-forum__chips" role="group" aria-label={t.categoryFilterLabel}>
                  <button
                    type="button"
                    className={`tmc-forum__chip${categoryFilter === 'all' ? ' tmc-forum__chip--active' : ''}`}
                    aria-pressed={categoryFilter === 'all'}
                    onClick={() => setCategoryFilter('all')}
                  >
                    {t.allCategories}
                    <span className="tmc-forum__chip-count">{data.threads.length}</span>
                  </button>
                  {CATEGORY_IDS.map((categoryId) => (
                    <button
                      key={categoryId}
                      type="button"
                      className={`tmc-forum__chip${categoryFilter === categoryId ? ' tmc-forum__chip--active' : ''}`}
                      aria-pressed={categoryFilter === categoryId}
                      onClick={() => setCategoryFilter(categoryId)}
                    >
                      {t.categories[categoryId]}
                      <span className="tmc-forum__chip-count">{categoryCounts[categoryId]}</span>
                    </button>
                  ))}
                </div>
              </section>

              {data.threads.length === 0 ? (
                <div className="tmc-forum__empty">
                  <h3>{t.list.emptyTitle}</h3>
                  <p>{t.list.emptyText}</p>
                </div>
              ) : visibleThreads.length === 0 ? (
                <div className="tmc-forum__empty">
                  <h3>{t.list.emptyFilteredTitle}</h3>
                  <p>{t.list.emptyFilteredText}</p>
                </div>
              ) : (
                <ul className="tmc-forum__thread-list">
                  {visibleThreads.map((thread) => (
                    <li key={thread.id} className="tmc-forum__thread-card">
                      <div className="tmc-forum__thread-badges">
                        <span className="tmc-forum__badge tmc-forum__badge--category">
                          {t.categories[thread.category]}
                        </span>
                        {hasPendingReport(thread.reports) && (
                          <span className="tmc-forum__badge tmc-forum__badge--warning">
                            {t.list.reportedBadge}
                          </span>
                        )}
                      </div>
                      <h3 className="tmc-forum__thread-title">
                        <button
                          type="button"
                          className="tmc-forum__thread-link"
                          onClick={() => openThread(thread.id)}
                        >
                          {thread.title}
                        </button>
                      </h3>
                      <p className="tmc-forum__excerpt">{excerpt(thread.body, 190)}</p>
                      <div className="tmc-forum__meta">
                        <span>
                          {t.list.byPrefix}
                          {displayAuthor(thread.author, t)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <time dateTime={thread.createdAt}>{formatDate(thread.createdAt, lang)}</time>
                        <span aria-hidden="true">·</span>
                        <span>
                          {t.list.repliesLabel}
                          {thread.replies.length}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>

        <footer className="tmc-forum__footer">
          <span>{t.footer.dataLabel}:</span>{' '}
          <code className="tmc-forum__code">{t.footer.dataValue}</code>
        </footer>
      </div>
    </section>
  );
}


interface ThreadViewProps {
  thread: ForumThread | null;
  t: Messages;
  lang: Lang;
  reportTarget: ReportTarget | null;
  onBack: () => void;
  onOpenReport: (target: ReportTarget) => void;
  onCancelReport: () => void;
  onSubmitReport: (target: ReportTarget, reason: ReportReason, note: string) => void;
  onReply: (threadId: string, author: string, body: string) => void;
}

function ThreadView({
  thread,
  t,
  lang,
  reportTarget,
  onBack,
  onOpenReport,
  onCancelReport,
  onSubmitReport,
  onReply,
}: ThreadViewProps) {
  const repliesHeadingId = useId();

  return (
    <section className="tmc-forum__detail" aria-label={thread !== null ? thread.title : t.thread.notFound}>
      <button type="button" className="tmc-forum__back" onClick={onBack}>
        {t.thread.back}
      </button>

      {thread === null ? (
        <div className="tmc-forum__empty">
          <h2>{t.thread.notFound}</h2>
        </div>
      ) : (
        <>
          <article className="tmc-forum__card tmc-forum__post">
            <div className="tmc-forum__post-head">
              <span className="tmc-forum__badge tmc-forum__badge--category">
                {t.categories[thread.category]}
              </span>
              {hasPendingReport(thread.reports) ? (
                <span className="tmc-forum__badge tmc-forum__badge--warning">
                  {t.thread.reported}
                </span>
              ) : (
                <button
                  type="button"
                  className="tmc-forum__button tmc-forum__button--ghost tmc-forum__button--small"
                  onClick={() => onOpenReport({ kind: 'thread', threadId: thread.id })}
                >
                  {t.thread.report}
                </button>
              )}
            </div>

            <h2 className="tmc-forum__post-title">{thread.title}</h2>
            <div className="tmc-forum__meta">
              <span>
                {t.list.byPrefix}
                {displayAuthor(thread.author, t)}
              </span>
              <span aria-hidden="true">·</span>
              <time dateTime={thread.createdAt}>{formatDate(thread.createdAt, lang)}</time>
            </div>
            <p className="tmc-forum__body">{thread.body}</p>

            {reportTarget?.kind === 'thread' && reportTarget.threadId === thread.id && (
              <ReportForm
                t={t}
                targetKind="thread"
                onCancel={onCancelReport}
                onSubmit={(reason, note) =>
                  onSubmitReport({ kind: 'thread', threadId: thread.id }, reason, note)
                }
              />
            )}
          </article>

          <section className="tmc-forum__replies" aria-labelledby={repliesHeadingId}>
            <div className="tmc-forum__section-head">
              <h2 id={repliesHeadingId} className="tmc-forum__heading">
                {t.thread.replyHeading}{' '}
                <span className="tmc-forum__heading-count">{thread.replies.length}</span>
              </h2>
            </div>

            {thread.replies.length === 0 ? (
              <p className="tmc-forum__empty-text">{t.thread.noReplies}</p>
            ) : (
              <ol className="tmc-forum__reply-list">
                {thread.replies.map((reply) => (
                  <li key={reply.id} className="tmc-forum__card tmc-forum__reply">
                    <div className="tmc-forum__reply-head">
                      <div className="tmc-forum__reply-meta">
                        <strong>{displayAuthor(reply.author, t)}</strong>
                        <time dateTime={reply.createdAt}>{formatDate(reply.createdAt, lang)}</time>
                      </div>
                      {hasPendingReport(reply.reports) ? (
                        <span className="tmc-forum__badge tmc-forum__badge--warning">
                          {t.thread.reported}
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="tmc-forum__button tmc-forum__button--ghost tmc-forum__button--small"
                          onClick={() =>
                            onOpenReport({ kind: 'reply', threadId: thread.id, replyId: reply.id })
                          }
                        >
                          {t.thread.report}
                        </button>
                      )}
                    </div>
                    <p className="tmc-forum__body">{reply.body}</p>
                    {reportTarget?.kind === 'reply' &&
                      reportTarget.threadId === thread.id &&
                      reportTarget.replyId === reply.id && (
                        <ReportForm
                          t={t}
                          targetKind="reply"
                          onCancel={onCancelReport}
                          onSubmit={(reason, note) =>
                            onSubmitReport(
                              { kind: 'reply', threadId: thread.id, replyId: reply.id },
                              reason,
                              note,
                            )
                          }
                        />
                      )}
                  </li>
                ))}
              </ol>
            )}
          </section>

          <ReplyComposer t={t} onReply={(author, body) => onReply(thread.id, author, body)} />
        </>
      )}
    </section>
  );
}


interface ModerationViewProps {
  t: Messages;
  lang: Lang;
  items: PendingReport[];
  onShowThread: (threadId: string) => void;
  onResolve: (item: PendingReport) => void;
}

function ModerationView({ t, lang, items, onShowThread, onResolve }: ModerationViewProps) {
  const headingId = useId();

  return (
    <section className="tmc-forum__moderation" aria-labelledby={headingId}>
      <div className="tmc-forum__section-head">
        <div>
          <h2 id={headingId} className="tmc-forum__heading">
            {t.moderation.heading}
          </h2>
          <p className="tmc-forum__section-lead">{t.moderation.lead}</p>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="tmc-forum__empty">
          <h3>{t.moderation.emptyTitle}</h3>
          <p>{t.moderation.emptyText}</p>
        </div>
      ) : (
        <ul className="tmc-forum__report-list">
          {items.map((item) => (
            <li key={item.report.id} className="tmc-forum__card tmc-forum__report-card">
              <div className="tmc-forum__thread-badges">
                <span className="tmc-forum__badge tmc-forum__badge--category">
                  {item.targetKind === 'thread' ? t.moderation.targetThread : t.moderation.targetReply}
                </span>
                <span className="tmc-forum__badge tmc-forum__badge--warning">
                  {t.report.reasons[item.report.reason]}
                </span>
              </div>

              <h3 className="tmc-forum__report-thread">
                {t.moderation.threadPrefix}
                {item.threadTitle}
              </h3>

              {item.targetKind === 'reply' && item.replyBody !== null && (
                <div className="tmc-forum__report-quote">
                  <p className="tmc-forum__report-quote-author">
                    {t.moderation.replyPrefix}
                    {displayAuthor(item.replyAuthor ?? '', t)}
                  </p>
                  <p className="tmc-forum__report-quote-body">{excerpt(item.replyBody, 220)}</p>
                </div>
              )}

              <div className="tmc-forum__report-facts">
                <p className="tmc-forum__report-line">
                  <strong>{t.moderation.reasonPrefix}</strong>
                  {t.report.reasons[item.report.reason]}
                </p>
                {item.report.note.trim() !== '' && (
                  <p className="tmc-forum__report-line">
                    <strong>{t.moderation.notePrefix}</strong>
                    {item.report.note}
                  </p>
                )}
                <p className="tmc-forum__report-line">
                  <strong>{t.moderation.datePrefix}</strong>
                  {formatDate(item.report.createdAt, lang)}
                </p>
              </div>

              <div className="tmc-forum__form-actions">
                <button
                  type="button"
                  className="tmc-forum__button tmc-forum__button--ghost tmc-forum__button--small"
                  onClick={() => onShowThread(item.threadId)}
                >
                  {t.moderation.showThread}
                </button>
                <button
                  type="button"
                  className="tmc-forum__button tmc-forum__button--primary tmc-forum__button--small"
                  onClick={() => onResolve(item)}
                >
                  {t.moderation.resolve}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
