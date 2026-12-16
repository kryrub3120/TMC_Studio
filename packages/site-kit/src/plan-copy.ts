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
