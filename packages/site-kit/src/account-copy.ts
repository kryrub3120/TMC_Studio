import type { SiteLanguage } from './types';

export const accountCopy = {
  en: {
    saved: 'Saved', plans: 'Plans', subscription: 'Subscription', settings: 'Settings',
    save: 'Save', remove: 'Remove', savePrompt: 'Sign in to save this drill.',
    loading: 'Loading…', error: 'Something went wrong. Try again.',
    noSaved: 'You haven’t saved any drills yet.', noPlans: 'You haven’t created any plans yet.',
    noSubscriptions: 'You have no subscriptions.', portal: 'Manage in Stripe', export: 'Download my data',
    deleteInStudio: 'Delete account in TMC Studio', free: 'Free plan', since: 'Member since',
    monthly: 'Monthly', yearly: 'Yearly', billingDate: 'Current period ends', accessEnds: 'Access ends',
    statuses: { active: 'Active', trialing: 'Trial', past_due: 'Payment overdue', canceled: 'Canceled',
      incomplete: 'Incomplete', incomplete_expired: 'Expired', unpaid: 'Unpaid', paused: 'Paused' },
  },
  pl: {
    saved: 'Zapisane', plans: 'Plany', subscription: 'Subskrypcja', settings: 'Ustawienia',
    save: 'Zapisz', remove: 'Usuń', savePrompt: 'Zaloguj się, aby zapisać ćwiczenie.',
    loading: 'Wczytywanie…', error: 'Coś poszło nie tak. Spróbuj ponownie.',
    noSaved: 'Nie masz jeszcze zapisanych ćwiczeń.', noPlans: 'Nie masz jeszcze planów.',
    noSubscriptions: 'Nie masz subskrypcji.', portal: 'Zarządzaj w Stripe', export: 'Pobierz moje dane',
    deleteInStudio: 'Usuń konto w TMC Studio', free: 'Plan darmowy', since: 'Konto od',
    monthly: 'Co miesiąc', yearly: 'Co rok', billingDate: 'Koniec okresu rozliczeniowego', accessEnds: 'Dostęp do',
    statuses: { active: 'Aktywna', trialing: 'Okres próbny', past_due: 'Zaległa płatność', canceled: 'Anulowana',
      incomplete: 'Niedokończona', incomplete_expired: 'Wygasła', unpaid: 'Nieopłacona', paused: 'Wstrzymana' },
  },
  es: {
    saved: 'Guardados', plans: 'Planes', subscription: 'Suscripción', settings: 'Configuración',
    save: 'Guardar', remove: 'Quitar', savePrompt: 'Inicia sesión para guardar el ejercicio.',
    loading: 'Cargando…', error: 'Algo salió mal. Inténtalo de nuevo.',
    noSaved: 'Aún no tienes ejercicios guardados.', noPlans: 'Aún no has creado planes.',
    noSubscriptions: 'No tienes suscripciones.', portal: 'Gestionar en Stripe', export: 'Descargar mis datos',
    deleteInStudio: 'Eliminar cuenta en TMC Studio', free: 'Plan gratuito', since: 'Miembro desde',
    monthly: 'Mensual', yearly: 'Anual', billingDate: 'Fin del período de facturación', accessEnds: 'Acceso hasta',
    statuses: { active: 'Activa', trialing: 'En prueba', past_due: 'Pago vencido', canceled: 'Cancelada',
      incomplete: 'Incompleta', incomplete_expired: 'Vencida', unpaid: 'Impagada', paused: 'En pausa' },
  },
} satisfies Record<SiteLanguage, object>;

export type EntitlementStatus = keyof typeof accountCopy.en.statuses;
