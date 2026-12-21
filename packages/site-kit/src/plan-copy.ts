import type { LibraryCode } from './libraries';
import type { SiteLanguage } from './types';

export const planCopy = {
  en: {
    newPlan: 'New training plan', title: 'Plan name', date: 'Date', group: 'Group', goal: 'Training goal', noGoal: 'Select a goal',
    timeline: 'Training sequence', addDrill: 'Add a rondo', matching: 'Match the goal', custom: 'Custom block', addCustom: 'Add custom block',
    add: 'Add', inPlan: 'In plan', noMatches: 'No matching rondos.', pickGoal: 'Choose a training goal first.',
    earlier: 'Move up', later: 'Move down', less: 'One minute less', more: 'One minute more', minutes: 'Minutes',
    save: 'Save plan', saving: 'Saving…', saved: 'Plan saved', unsaved: 'Unsaved changes', unavailable: 'Unavailable rondo',
    limit: 'Your Free account has reached the limit of 3 plans in this library.', changed: 'This plan has changed. Reload it to see the latest version.',
    count: (used: number) => `${used} of 3 plans`, unlimited: (used: number) => `${used} plans · Premium`,
    search: 'Browse the library', openCard: 'Rondo card', toPlan: 'Add to plan',
    openInStudio: 'Open in TMC Studio', delete: 'Delete plan', confirm: 'Permanently delete this plan?', close: 'Back to plans',
  },
  pl: {
    newPlan: 'Nowy plan treningu', title: 'Nazwa planu', date: 'Data', group: 'Grupa', goal: 'Cel treningu', noGoal: 'Wybierz cel',
    timeline: 'Przebieg treningu', addDrill: 'Dodaj rondo', matching: 'Pasują do celu', custom: 'Własny blok', addCustom: 'Dodaj własny blok',
    add: 'Dodaj', inPlan: 'W planie', noMatches: 'Nie ma pasujących rond.', pickGoal: 'Najpierw wybierz cel treningu.',
    earlier: 'Przesuń w górę', later: 'Przesuń w dół', less: 'Minuta mniej', more: 'Minuta więcej', minutes: 'Minuty',
    save: 'Zapisz plan', saving: 'Zapisywanie…', saved: 'Plan zapisany', unsaved: 'Niezapisane zmiany', unavailable: 'Rondo niedostępne',
    limit: 'Darmowe konto ma limit 3 planów w tej bibliotece.', changed: 'Plan się zmienił. Odśwież stronę, aby wczytać najnowszą wersję.',
    count: (used: number) => `${used} z 3 planów`, unlimited: (used: number) => `${used} planów · Premium`,
    search: 'Szukaj w całej bibliotece', openCard: 'Karta ronda', toPlan: 'Do planu',
    openInStudio: 'Otwórz w TMC Studio', delete: 'Usuń plan', confirm: 'Usunąć ten plan na stałe?', close: 'Wróć do planów',
  },
  es: {
    newPlan: 'Nuevo plan de entrenamiento', title: 'Nombre del plan', date: 'Fecha', group: 'Grupo', goal: 'Objetivo', noGoal: 'Elige un objetivo',
    timeline: 'Secuencia de entrenamiento', addDrill: 'Añadir un rondo', matching: 'Según el objetivo', custom: 'Bloque propio', addCustom: 'Añadir bloque propio',
    add: 'Añadir', inPlan: 'En el plan', noMatches: 'No hay rondos que coincidan.', pickGoal: 'Primero elige un objetivo.',
    earlier: 'Mover arriba', later: 'Mover abajo', less: 'Un minuto menos', more: 'Un minuto más', minutes: 'Minutos',
    save: 'Guardar plan', saving: 'Guardando…', saved: 'Plan guardado', unsaved: 'Cambios sin guardar', unavailable: 'Rondo no disponible',
    limit: 'La cuenta gratuita permite hasta 3 planes en esta biblioteca.', changed: 'El plan ha cambiado. Recarga para ver la última versión.',
    count: (used: number) => `${used} de 3 planes`, unlimited: (used: number) => `${used} planes · Premium`,
    search: 'Explorar la biblioteca', openCard: 'Ficha del rondo', toPlan: 'Añadir al plan',
    openInStudio: 'Abrir en TMC Studio', delete: 'Eliminar plan', confirm: '¿Eliminar este plan definitivamente?', close: 'Volver a los planes',
  },
} satisfies Record<SiteLanguage, object>;

// The base words name rondos; Defensopedia plans hold drills.
const defencePlanCopy = {
  en: { addDrill: 'Add a drill', noMatches: 'No matching drills.', unavailable: 'Unavailable drill', openCard: 'Drill card' },
  pl: { addDrill: 'Dodaj ćwiczenie', noMatches: 'Nie ma pasujących ćwiczeń.', unavailable: 'Ćwiczenie niedostępne', openCard: 'Karta ćwiczenia' },
  es: { addDrill: 'Añadir un ejercicio', noMatches: 'No hay ejercicios que coincidan.', unavailable: 'Ejercicio no disponible', openCard: 'Ficha del ejercicio' },
} satisfies Record<SiteLanguage, Partial<(typeof planCopy)[SiteLanguage]>>;

export function planCopyFor(library: LibraryCode, language: SiteLanguage) {
  return library === 'defence' ? { ...planCopy[language], ...defencePlanCopy[language] } : planCopy[language];
}

export const matchCopy = {
  pl: { replace: 'Zastąpić schemat w tej strefie?', title: 'Plan autów na mecz', opponent: 'Rywal', notes: 'Jak rywal broni przy aucie?', zones: 'Po jednym schemacie na strefę', conflict: 'Ten sygnał występuje w kilku strefach.', sheet: 'Ściąga sygnałów dla drużyny', practice: 'Przećwicz w tygodniu', choose: 'Wybierz schemat', empty: 'Wybierz schematy, aby zobaczyć ćwiczenia.', several: 'Wiele stref', hint: 'Wskazówka dla drużyny' },
  en: { replace: 'Replace the routine in this zone?', title: 'Match throw-in plan', opponent: 'Opponent', notes: 'How do they defend throw-ins?', zones: 'One routine per zone', conflict: 'This signal is used in multiple zones.', sheet: 'Team signal sheet', practice: 'Practise this week', choose: 'Choose a routine', empty: 'Choose routines to see practice ideas.', several: 'Several zones', hint: 'Team cue' },
  es: { replace: '¿Sustituir la jugada de esta zona?', title: 'Plan de saques de banda', opponent: 'Rival', notes: '¿Cómo defiende los saques de banda?', zones: 'Una jugada por zona', conflict: 'Esta señal se usa en varias zonas.', sheet: 'Señales del equipo', practice: 'Entrena esta semana', choose: 'Elige una jugada', empty: 'Elige jugadas para ver los ejercicios.', several: 'Varias zonas', hint: 'Indicación para el equipo' },
};

export const guestPlanCopy = {
  pl: {
    rondo: { title: 'Plan treningu', intro: 'Ułóż ronda w kolejności i ustaw czas każdego ćwiczenia.', print: 'Wydrukuj przebieg treningu na A4.' },
    throwin: { title: 'Plan na mecz', intro: 'Wybierz po jednym schemacie autu na każdą strefę boiska i ustal sygnały dla drużyny.', print: 'Wydrukuj ściągę z sygnałami na A4.' },
    defence: { title: 'Plan treningu', intro: 'Ułóż ćwiczenia obronne w kolejności i ustaw czas każdego z nich.', print: 'Wydrukuj przebieg treningu na A4.' },
    save: 'Zapisz do 3 planów na darmowym koncie.',
    export: 'Wyeksportuj plan do TMC Studio.',
    signUp: 'Załóż darmowe konto',
  },
  en: {
    rondo: { title: 'Training plan', intro: 'Put your rondos in order and set the time for each drill.', print: 'Print your training schedule on A4 paper.' },
    throwin: { title: 'Match plan', intro: 'Pick one throw-in routine for each zone of the pitch and agree on signals with your team.', print: 'Print an A4 signal sheet for your team.' },
    defence: { title: 'Training plan', intro: 'Put your defending drills in order and set the time for each one.', print: 'Print your training schedule on A4 paper.' },
    save: 'Save up to 3 plans with a free account.',
    export: 'Export your plan to TMC Studio.',
    signUp: 'Create a free account',
  },
  es: {
    rondo: { title: 'Plan de entrenamiento', intro: 'Ordena los rondos y define la duración de cada ejercicio.', print: 'Imprime la sesión en una hoja A4.' },
    throwin: { title: 'Plan de partido', intro: 'Elige una jugada de saque de banda por zona del campo y acuerda las señales con tu equipo.', print: 'Imprime las señales del equipo en una hoja A4.' },
    defence: { title: 'Plan de entrenamiento', intro: 'Ordena los ejercicios defensivos y define la duración de cada uno.', print: 'Imprime la sesión en una hoja A4.' },
    save: 'Guarda hasta 3 planes con una cuenta gratuita.',
    export: 'Exporta tu plan a TMC Studio.',
    signUp: 'Crear una cuenta gratis',
  },
} satisfies Record<SiteLanguage, object>;
