import type { SiteLanguage } from './types';

export const printCopy = {
  en: {
    card: 'A4 drill preview', plan: 'A4 plan preview', back: 'Back', color: 'Color', economy: 'Economy',
    mode: 'Print mode', pdf: 'Download PDF', print: 'Print', notes: 'Coach’s notes', page: 'Page 1 of 1',
    scan: 'Scan to open the drill', scanPlan: 'Scan to open the plan', diagram: 'Drill diagram',
    players: 'Players', area: 'Area', duration: 'Time', equipment: 'Equipment', age: 'Age',
    rules: 'Description and rules', points: 'Coaching points', mistakes: 'Common mistakes',
    progress: 'Progressions', easier: 'Easier', harder: 'Harder', steps: 'Step by step', roles: 'Roles',
    setup: 'Setup', signal: 'Signal', safety: 'Cover', variants: 'Variations', practice: 'Practice',
    premium: 'A Premium subscription is required to print this drill.',
  },
  pl: {
    card: 'Podgląd karty A4', plan: 'Podgląd planu A4', back: 'Wróć', color: 'Kolor', economy: 'Oszczędny',
    mode: 'Tryb druku', pdf: 'Pobierz PDF', print: 'Drukuj', notes: 'Notatki trenera · Data · Grupa', page: 'Strona 1 z 1',
    scan: 'Zeskanuj, żeby otworzyć ćwiczenie', scanPlan: 'Zeskanuj, żeby otworzyć plan', diagram: 'Diagram ćwiczenia',
    players: 'Zawodnicy', area: 'Pole', duration: 'Czas', equipment: 'Sprzęt', age: 'Wiek',
    rules: 'Opis i zasady', points: 'Punkty coachingowe', mistakes: 'Typowe błędy',
    progress: 'Progresja', easier: 'Łatwiej', harder: 'Trudniej', steps: 'Przebieg krok po kroku', roles: 'Role',
    setup: 'Ustawienie', signal: 'Sygnał', safety: 'Zabezpieczenie', variants: 'Warianty', practice: 'Ćwiczenie treningowe',
    premium: 'Do wydruku tego ćwiczenia potrzebna jest subskrypcja Premium.',
  },
  es: {
    card: 'Vista previa de ficha A4', plan: 'Vista previa de plan A4', back: 'Volver', color: 'Color', economy: 'Económico',
    mode: 'Modo de impresión', pdf: 'Descargar PDF', print: 'Imprimir', notes: 'Notas del entrenador', page: 'Página 1 de 1',
    scan: 'Escanea para abrir el ejercicio', scanPlan: 'Escanea para abrir el plan', diagram: 'Diagrama del ejercicio',
    players: 'Jugadores', area: 'Espacio', duration: 'Tiempo', equipment: 'Material', age: 'Edad',
    rules: 'Descripción y reglas', points: 'Puntos clave', mistakes: 'Errores comunes',
    progress: 'Progresiones', easier: 'Más fácil', harder: 'Más difícil', steps: 'Paso a paso', roles: 'Funciones',
    setup: 'Colocación', signal: 'Señal', safety: 'Cobertura', variants: 'Variantes', practice: 'Cómo entrenarlo',
    premium: 'Necesitas una suscripción Premium para imprimir este ejercicio.',
  },
} satisfies Record<SiteLanguage, object>;
