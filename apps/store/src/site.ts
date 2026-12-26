import { LEGAL_VERSION } from '@tmc/ui/legal-details';
import { pathForLanguage, siteLoginCopy } from '@tmc/site-kit';
import { storeFaq } from './faq-copy';
import type { SiteConfig, SiteCopy, SiteLanguage } from '@tmc/site-kit';

export const STUDIO_URL = 'https://tmcstudio.app';

/** Link into TMC Studio from a store page: same language and the store as UTM source. */
export function studioUrl(language: SiteLanguage): string {
  const params = new URLSearchParams({
    utm_source: 'tacticsmadeclear.store',
    utm_medium: 'referral',
    utm_campaign: 'store',
    lang: language,
  });
  return `${STUDIO_URL}/?${params.toString()}`;
}
export const CONTACT_EMAIL = 'support@tacticsmadeclear.store';
export const tools = [
  { name: 'TMC Studio', url: STUDIO_URL, logo: '/logo-mark.svg', theme: 'studio' },
  { name: 'Rondopedia', url: 'https://rondopedia.com/', logo: '/rondopedia.svg', theme: 'rondo' },
  { name: 'Throwinpedia', url: 'https://throwinpedia.com/', logo: '/throwinpedia.svg', theme: 'throwin' },
  { name: 'Defensopedia', url: 'https://defensopedia.com/', logo: '/defensopedia.svg', theme: 'defence' },
] as const;

export function toolUrl(tool: (typeof tools)[number], language: SiteLanguage): string {
  return tool.theme === 'studio' ? studioUrl(language) : new URL(pathForLanguage(language), tool.url).href;
}

export const storeCopy = {
  pl: {
    description: 'Narzędzia i wiedza dla trenerów piłki nożnej. Od trenera, dla trenerów.',
    motto: 'Od trenera, dla trenerów',
    title: 'Taktyka, którą widać.',
    heroLines: ['Taktyka,', 'którą widać.'],
    intro: 'Rysuj ćwiczenia w TMC Studio, bierz gotowe ronda z Rondopedii, schematy autów z Throwinpedii i ćwiczenia obronne z Defensopedii. Za darmo na start. Jedno konto do wszystkiego.',
    author: 'Tworzy', authorRole: ', trener UEFA A i analityk', byline: 'Kim jestem',
    products: 'Produkty', ebooks: 'E-booki', about: 'O mnie', passPricing: 'Pass i cennik',
    login: 'Zaloguj', signup: 'Zacznij za darmo', account: 'Moje konto', accountShort: 'Konto',
    language: 'Język', navigation: 'Nawigacja po stronie', home: 'Start',
    family: 'Rodzina TMC', footerFamily: 'Część rodziny Tactics Made Clear', help: 'Pomoc i prawo',
    legal: ['Regulamin', 'Prywatność', 'Cookies', 'Zwroty', 'Dane firmy i kontakt'],
    store: 'Sklep i e-booki', contact: 'Kontakt', search: 'Szukaj', saved: 'Zapisane',
    productsTitle: 'Cztery narzędzia na trening. Zacznij za darmo.',
    productsIntro: 'Zacznij od tego, czego potrzebujesz na najbliższy trening. Premium dokładasz dopiero, gdy chcesz więcej.',
    productsCopy: [
      ['Rysuj, animuj i drukuj własne ćwiczenia i konspekty. W przeglądarce, na tablecie i na komputerze.', 'Free na zawsze', 'Otwórz TMC Studio'],
      ['Biblioteka rond z diagramami, progresjami i wersjami wiekowymi. Filtrujesz po liczbie zawodników i celu.', 'Darmowe ronda w całości', 'Przeglądaj ronda'],
      ['Schematy rzutów z autu krok po kroku, z animacją, rolami i sygnałem. Wybierasz strefę boiska i cel.', 'Darmowe schematy w całości', 'Przeglądaj auty'],
      ['Ćwiczenia obronne w dziesięciu działach, od wysokiego pressingu po obronę pola karnego i grę bramkarza.', 'Darmowe ćwiczenia w całości', 'Przeglądaj ćwiczenia'],
    ],
    workflowTitle: 'Jedno konto. Narzędzia, które ze sobą rozmawiają.',
    workflowIntro: 'Ćwiczenie z biblioteki otwierasz w TMC Studio jednym kliknięciem i dopasowujesz do swojej drużyny. Zapisane ćwiczenia, plany i subskrypcje są w jednym miejscu.',
    steps: [
      ['Znajdź', 'Rondo, schemat autu albo ćwiczenie obronne w bibliotece, po liczbie zawodników, celu i strefie.'],
      ['Dopasuj', 'Otwórz w TMC Studio, zmień ustawienie, pole i liczbę zawodników pod swój zespół.'],
      ['Poprowadź', 'Wydrukuj kartę A4 na boisko albo pokaż animację zawodnikom na tablecie.'],
    ],
    passTitle: 'Trzy biblioteki i TMC Studio Pro.', month: 'miesiąc', year: 'rok',
    yearlyOption: '{price} rocznie', premiumFrom: 'Premium od {price} / mies.',
    passCta: 'Wypróbuj 7 dni za darmo',
    ebookLabel: 'E-booki · wkrótce', ebookTitle: 'Cała metodyka w trzech książkach.',
    ebookIntro: 'Trzy praktyczne przewodniki: jak budować ronda w całym procesie szkolenia, jak zamieniać auty w okazje bramkowe i jak bronić w dziesięciu fazach gry. Dla zapisanych na listę: wcześniejszy dostęp i niższa cena.',
    books: [['Ronda.', 'Przewodnik trenera'], ['Auty w ataku.', 'Od schematu do bramki'], ['Obrona w 10 fazach.', 'Od pressingu po grę bramkarza']],
    notify: 'Powiadom mnie', soon: 'wkrótce', email: 'Twój e-mail',
    ebookNote: 'Jeden e-mail, gdy e-book będzie gotowy. Bez spamu.',
    freeDrill: 'Za darmo, w całości',
    samples: ['Ronda z diagramem i progresjami', 'Auty ze schematem i wariantami', 'Obrona krok po kroku'],
    editor: 'TMC Studio · Trening wtorek', editorStep: 'Krok 2 z 3',
    missing: ['Tej strony nie ma.', 'Wróć na start lub zobacz narzędzia i Pass.'],
  },
  en: {
    description: 'Tools and knowledge for football coaches. From a coach, for coaches.',
    motto: 'From a coach, for coaches',
    title: 'Tactics you can see.',
    heroLines: ['Tactics you', 'can see.'],
    intro: 'Draw drills in TMC Studio, find ready-to-use rondos on Rondopedia, throw-in routines on Throwinpedia and defending drills on Defensopedia. Start free with one account for everything.',
    author: 'Built by', authorRole: ', UEFA A coach and analyst', byline: 'About me',
    products: 'Products', ebooks: 'E-books', about: 'About', passPricing: 'Pass and pricing',
    login: 'Log in', signup: 'Start for free', account: 'My account', accountShort: 'Account',
    language: 'Language', navigation: 'Site navigation', home: 'Home',
    family: 'TMC family', footerFamily: 'Part of the Tactics Made Clear family', help: 'Help and legal',
    legal: ['Terms', 'Privacy', 'Cookies', 'Refunds', 'Company details and contact'],
    store: 'Shop and e-books', contact: 'Contact', search: 'Search', saved: 'Saved',
    productsTitle: 'Four coaching tools. Start free.',
    productsIntro: 'Start with what you need for your next session. Add Premium when you want more.',
    productsCopy: [
      ['Draw, animate and print your drills and session plans on a tablet or computer, in your browser.', 'Free forever', 'Open TMC Studio'],
      ['A rondo library with diagrams, progressions and age-group variations. Filter by players and goal.', 'Complete free rondos', 'Browse rondos'],
      ['Step-by-step throw-in routines with animation, roles and cues. Choose a pitch zone and goal.', 'Complete free routines', 'Browse throw-ins'],
      ['Defending drills in ten sections, from high pressing to defending the box and goalkeeping.', 'Free drills in full', 'Browse defending drills'],
    ],
    workflowTitle: 'One account. Tools that work together.',
    workflowIntro: 'Open a drill from the library in TMC Studio in one click and adapt it to your squad. Find saved drills, plans and subscriptions together.',
    steps: [
      ['Find', 'Find a rondo, throw-in routine or defending drill by player count, goal and zone.'],
      ['Adapt', 'Open it in TMC Studio and adjust the setup, area and player count for your team.'],
      ['Coach', 'Print an A4 card for the pitch or show your players the animation on a tablet.'],
    ],
    passTitle: 'Three libraries and TMC Studio Pro.', month: 'month', year: 'year',
    yearlyOption: '{price} a year', premiumFrom: 'Premium from {price} / month',
    passCta: 'Try 7 days free',
    ebookLabel: 'E-books · coming soon', ebookTitle: 'A complete coaching approach in three books.',
    ebookIntro: 'Three practical guides to building rondos through the training process, turning throw-ins into scoring chances and defending across ten phases of play. Join the list for early access and a lower price.',
    books: [['Rondos.', 'A coach’s guide'], ['Attacking throw-ins.', 'From routine to goal'], ['Defending in 10 phases.', 'From pressing to goalkeeping']],
    notify: 'Notify me', soon: 'coming soon', email: 'Your email',
    ebookNote: 'One email when the e-book is ready. No spam.',
    freeDrill: 'Free in full',
    samples: ['Rondos with diagrams and progressions', 'Throw-ins with set-ups and variations', 'Defending step by step'],
    editor: 'TMC Studio · Tuesday training', editorStep: 'Step 2 of 3',
    missing: ['This page is missing.', 'Return to the home page or explore the tools and the Pass.'],
  },
  es: {
    description: 'Herramientas y conocimiento para entrenadores de fútbol. De un entrenador, para entrenadores.',
    motto: 'De un entrenador, para entrenadores',
    title: 'Táctica que se ve.',
    heroLines: ['Táctica', 'que se ve.'],
    intro: 'Dibuja ejercicios en TMC Studio y encuentra rondos en Rondopedia, jugadas de saque de banda en Throwinpedia y ejercicios defensivos en Defensopedia. Empieza gratis con una sola cuenta.',
    author: 'Creado por', authorRole: ', entrenador UEFA A y analista', byline: 'Quién soy',
    products: 'Productos', ebooks: 'Libros digitales', about: 'Sobre mí', passPricing: 'Pass y precios',
    login: 'Iniciar sesión', signup: 'Empieza gratis', account: 'Mi cuenta', accountShort: 'Cuenta',
    language: 'Idioma', navigation: 'Navegación del sitio', home: 'Inicio',
    family: 'Familia TMC', footerFamily: 'Parte de la familia Tactics Made Clear', help: 'Ayuda y avisos legales',
    legal: ['Condiciones', 'Privacidad', 'Cookies', 'Reembolsos', 'Datos de la empresa y contacto'],
    store: 'Tienda y libros digitales', contact: 'Contacto', search: 'Buscar', saved: 'Guardados',
    productsTitle: 'Cuatro herramientas. Empieza gratis.',
    productsIntro: 'Empieza por lo que necesitas para tu próximo entrenamiento. Añade Premium cuando quieras más.',
    productsCopy: [
      ['Dibuja, anima e imprime tus ejercicios y planes en el navegador, desde la tableta o el ordenador.', 'Gratis para siempre', 'Abrir TMC Studio'],
      ['Biblioteca de rondos con diagramas, progresiones y variantes por categoría. Filtra por jugadores y objetivo.', 'Rondos gratis completos', 'Ver rondos'],
      ['Jugadas de saque de banda paso a paso, con animación, funciones y señales. Elige la zona y el objetivo.', 'Jugadas gratis completas', 'Ver saques de banda'],
      ['Ejercicios defensivos en diez fases, desde la presión alta hasta la defensa del área y el papel del portero.', 'Ejercicios gratuitos completos', 'Ver ejercicios defensivos'],
    ],
    workflowTitle: 'Una cuenta. Herramientas que funcionan juntas.',
    workflowIntro: 'Abre un ejercicio de la biblioteca en TMC Studio con un clic y adáptalo a tu equipo. Tus ejercicios guardados, planes y suscripciones están en un mismo lugar.',
    steps: [
      ['Encuentra', 'Busca un rondo, un saque de banda o un ejercicio defensivo por número de jugadores, objetivo y zona.'],
      ['Adapta', 'Ábrelo en TMC Studio y ajusta la colocación, el espacio y el número de jugadores.'],
      ['Entrena', 'Imprime una ficha A4 para el campo o muestra la animación a tus jugadores en una tableta.'],
    ],
    passTitle: 'Tres bibliotecas y TMC Studio Pro.', month: 'mes', year: 'año',
    yearlyOption: '{price} al año', premiumFrom: 'Premium desde {price} / mes',
    passCta: 'Prueba 7 días gratis',
    ebookLabel: 'Libros digitales · próximamente', ebookTitle: 'Toda la metodología en tres libros.',
    ebookIntro: 'Tres guías prácticas para desarrollar rondos en el proceso formativo, convertir los saques de banda en ocasiones de gol y defender en diez fases del juego. Apúntate a la lista para tener acceso anticipado y un precio menor.',
    books: [['Rondos.', 'Guía del entrenador'], ['Saques de banda en ataque.', 'De la jugada al gol'], ['Defensa en 10 fases.', 'De la presión al portero']],
    notify: 'Avísame', soon: 'próximamente', email: 'Tu correo electrónico',
    ebookNote: 'Un correo cuando el libro esté listo. Sin spam.',
    freeDrill: 'Gratis y completo',
    samples: ['Rondos con diagrama y progresiones', 'Saques de banda con esquema y variantes', 'Defensa paso a paso'],
    editor: 'TMC Studio · Entrenamiento del martes', editorStep: 'Paso 2 de 3',
    missing: ['Esta página no existe.', 'Vuelve al inicio o explora las herramientas y el Pass.'],
  },
} satisfies Record<SiteLanguage, { legal: SiteCopy['nav']['legal'] } & Record<string, unknown>>;

export const storeAccountCopy = {
  en: {
    title: 'Account and payments', tools: 'Your tools', subscriptions: 'Subscriptions', billing: 'Payments and invoices',
    privacy: 'Data and privacy', profile: 'Profile', shared: 'One account for TMC Studio, Rondopedia, Throwinpedia and Defensopedia',
    manage: 'Manage', seePremium: 'See Premium', seePass: 'Explore TMC Pass',
    pass: 'All three Premium libraries — Rondopedia, Throwinpedia and Defensopedia — and TMC Studio Pro with TMC Pass.',
    freeDetails: ['Free rondos, saved drills and A4 printing', 'Free routines, saved drills and A4 printing', 'Tactics and drill editor', 'Free defending drills, saving and A4 printing'],
    noBilling: 'You do not have a Stripe billing account yet.', delete: 'Delete my account', cancel: 'Cancel',
    deleteBody: 'This permanently deletes your account across all TMC sites and cancels your subscriptions.',
    deleteConfirm: 'Permanently delete account', studioClub: 'Transfer ownership of your club in TMC Studio before deleting your account.',
  },
  pl: {
    title: 'Konto i płatności', tools: 'Twoje narzędzia', subscriptions: 'Subskrypcje', billing: 'Płatności i faktury',
    privacy: 'Dane i prywatność', profile: 'Profil', shared: 'Jedno konto dla TMC Studio, Rondopedii, Throwinpedii i Defensopedii',
    manage: 'Zarządzaj', seePremium: 'Zobacz Premium', seePass: 'Zobacz TMC Pass',
    pass: 'TMC Pass obejmuje trzy biblioteki Premium i TMC Studio Pro.',
    freeDetails: ['Darmowe ronda w całości, zapis i druk', 'Darmowe schematy w całości, zapis i druk', 'Edytor taktyki i ćwiczeń', 'Darmowe ćwiczenia obronne, zapis i druk'],
    noBilling: 'Nie masz jeszcze konta rozliczeniowego w Stripe.', delete: 'Usuń moje konto', cancel: 'Anuluj',
    deleteBody: 'To trwale usunie konto we wszystkich serwisach TMC i anuluje Twoje subskrypcje.',
    deleteConfirm: 'Usuń konto na stałe', studioClub: 'Przekaż własność klubu w TMC Studio, zanim usuniesz konto.',
  },
  es: {
    title: 'Cuenta y pagos', tools: 'Tus herramientas', subscriptions: 'Suscripciones', billing: 'Pagos y facturas',
    privacy: 'Datos y privacidad', profile: 'Perfil', shared: 'Una cuenta para TMC Studio, Rondopedia, Throwinpedia y Defensopedia',
    manage: 'Gestionar', seePremium: 'Ver Premium', seePass: 'Explorar TMC Pass',
    pass: 'Las tres bibliotecas Premium — Rondopedia, Throwinpedia y Defensopedia — y TMC Studio Pro con TMC Pass.',
    freeDetails: ['Rondos gratuitos, ejercicios guardados e impresión A4', 'Jugadas gratuitas, ejercicios guardados e impresión A4', 'Editor de tácticas y ejercicios', 'Ejercicios defensivos gratuitos, guardado e impresión A4'],
    noBilling: 'Todavía no tienes una cuenta de facturación en Stripe.', delete: 'Eliminar mi cuenta', cancel: 'Cancelar',
    deleteBody: 'Esto elimina tu cuenta de forma permanente en todos los sitios de TMC y cancela tus suscripciones.',
    deleteConfirm: 'Eliminar cuenta definitivamente', studioClub: 'Transfiere la propiedad de tu club en TMC Studio antes de eliminar tu cuenta.',
  },
} satisfies Record<SiteLanguage, object>;

function sharedCopy(language: SiteLanguage): SiteCopy {
  const c = storeCopy[language];
  return {
    metaTitle: `Tactics Made Clear | ${c.title}`, metaDescription: c.description,
    tagline: c.motto, heroTitle: c.title, heroBody: c.intro,
    featuresTitle: c.productsTitle, features: [], statusTitle: c.soon, statusBody: c.ebookNote,
    tmcCtaBody: c.description, tmcCtaButton: c.signup,
    accountTitle: storeAccountCopy[language].title,
    faq: storeFaq[language],
    footerFamily: c.footerFamily, footerContact: c.contact, languageLabel: c.language,
    nav: {
      navigation: c.navigation, home: c.home, library: c.products, premium: 'Pass',
      account: c.account, signIn: c.login, signUp: c.signup, help: c.help,
      legal: c.legal, family: c.family, store: c.store, seePremium: c.passPricing,
      studioTitle: 'TMC Studio', openStudio: c.productsCopy[0][2], studioBody: c.productsCopy[0][0],
    },
    notFound: {
      metaTitle: `404 | ${c.missing[0]}`, metaDescription: c.missing[1],
      title: c.missing[0], body: c.missing[1], searchLabel: c.search, searchPlaceholder: c.search, searchButton: c.search,
      suggestionsTitle: c.products, suggestionHome: c.home, suggestionPremium: c.passPricing, suggestionSibling: 'Rondopedia',
    },
  };
}

export const metadata: SiteConfig = {
  id: 'store', domain: 'tacticsmadeclear.store', name: 'Tactics Made Clear',
  wordmark: ['Tactics Made Clear', ''], logoMark: '/logo-mark.svg',
  wordmarkSvg: { light: '/brand/tactics-made-clear-on-light.svg', dark: '/brand/tactics-made-clear-on-dark.svg', width: 252, height: 24 },
  contactEmail: CONTACT_EMAIL,
  login: siteLoginCopy({
    en: 'One account for TMC Studio, Rondopedia, Throwinpedia and Defensopedia. Manage your subscriptions here too.',
    pl: 'Jedno konto do TMC Studio, Rondopedii, Throwinpedii i Defensopedii. Tu zarządzasz też subskrypcjami.',
    es: 'Una cuenta para TMC Studio, Rondopedia, Throwinpedia y Defensopedia. Gestiona también tus suscripciones aquí.',
  }),
  copy: { en: sharedCopy('en'), pl: sharedCopy('pl'), es: sharedCopy('es') },
};

export const ebookRoutes = [
  { name: 'ebook', slug: '50-rondos' },
  { name: 'ebook', slug: 'throw-ins' },
  { name: 'ebook', slug: 'defending' },
] as const;
export const ebookRoute = ebookRoutes[0];
export const author = 'Krystian Rubajczyk';
export const photoCredit = 'fot. Śląsk Wrocław';
export const career = [
  ['2026/27', 'Śląsk Wrocław II'], ['2025/26', 'Śląsk Wrocław S.A.'], ['2025–2026', 'Szkoła Trenerów PZPN'],
  ['2024–2026', 'Śląsk Wrocław, Akademia'], ['2023–2024', 'Śląsk Wrocław'], ['2022–2023', 'Albacete Balompié'],
  ['2021', 'Bytovia Bytów'], ['2018–2020', 'Śląsk Wrocław'], ['2016–2018', 'Polonia Wrocław'],
] as const;
export const journals = ['Journal of Human Kinetics', 'Journal of Sports Science and Medicine', 'Frontiers in Psychology'];

export const aboutCopy = {
  pl: {
    degree: 'dr', intro: 'Trener z licencją UEFA A, analityk i doktor AWF we Wrocławiu. Pracowałem w akademiach i sztabach w Polsce i w Hiszpanii. Tactics Made Clear to narzędzia, których sam potrzebowałem: proste, czytelne i gotowe na boisko.',
    invite: 'Zaproś mnie na szkolenie', products: 'Moje narzędzia',
    highlights: [['UEFA A', 'licencja trenerska'], ['dr', 'AWF Wrocław'], ['PZPN', 'wykładowca Szkoły Trenerów'], ['PL · ES', 'praca w dwóch krajach']],
    rolesTitle: 'Trzy role, jedno podejście',
    roles: [
      ['Trener', 'Od akademii do sztabu seniorów', 'Prowadziłem grupy młodzieżowe, w sezonie 2025/26 byłem trenerem analitykiem pierwszej drużyny Śląska Wrocław (awans do Ekstraklasy), a dziś jestem drugim trenerem drugiej drużyny Śląska. Ćwiczenia w Rondopedii, Throwinpedii i Defensopedii opisuję tak, jak prowadzę je na boisku.'],
      ['Analityk', 'Gra opisana tak, żeby zawodnik zrozumiał', 'Założyłem i jako pierwszy koordynowałem dział analiz w Akademii Śląska Wrocław. Uczę na kursie Trener Analityk w Szkole Trenerów PZPN. Stąd diagramy krok po kroku i jeden sygnał zamiast trzech stron tekstu.'],
      ['Naukowiec', 'Rozwój i selekcja młodych zawodników', 'Doktorat na AWF we Wrocławiu. Zajmuję się rozwojem i selekcją młodych zawodników, w tym efektem daty urodzenia.'],
    ],
    career: 'Kariera',
    jobs: ['II trener drugiej drużyny (obecnie)', 'trener analityk pierwszej drużyny · awans do Ekstraklasy', 'wykładowca na kursie Trener Analityk (edycje 2025 i 2026)', 'założyciel i pierwszy koordynator działu analiz', 'II trener U19', 'trener-analityk w akademii, Hiszpania', 'II trener, II liga · doktorat na AWF Wrocław', 'II trener CLJ U18', 'koordynator i trener U15'],
    education: 'Wykształcenie i licencje',
    qualifications: [['Doktor nauk o kulturze fizycznej', 'Akademia Wychowania Fizycznego we Wrocławiu'], ['Licencja UEFA A', 'Polski Związek Piłki Nożnej'], ['Trener Analityk', 'Szkoła Trenerów PZPN']],
    placements: 'Staże', nationalTeam: 'Reprezentacja Polski U16',
    research: 'Publikacje naukowe', articles: 'Artykuły m.in. w {first}, {second} i {third}.',
    scholar: 'Pełna lista publikacji (Google Scholar)',
    tools: 'Co stworzyłem', toolsDescriptions: ['Edytor taktyki i ćwiczeń z animacją', 'Darmowa biblioteka rond', 'Schematy rzutów z autu', 'Ćwiczenia obronne'],
    training: 'Szkolenia i współpraca', trainingTitle: 'Szkolenie dla trenerów klubu albo konsultacja analityczna',
    trainingBody: 'Warsztaty z rond i stałych fragmentów, wdrożenie TMC Studio w akademii, analiza gry drużyny. Po polsku, angielsku albo hiszpańsku.',
    homeBio: 'Trener UEFA A, analityk i naukowiec z AWF Wrocław. Pracowałem w akademiach i sztabach w Polsce i w Hiszpanii. Tactics Made Clear to narzędzia, których sam potrzebowałem na co dzień: proste, czytelne i gotowe na boisko.',
    bioTags: ['Licencja UEFA A', 'Doktor nauk o kulturze fizycznej, AWF Wrocław', 'Wykładowca Szkoły Trenerów PZPN (kurs Trener Analityk)', 'Założyciel działu analiz Akademii Śląska Wrocław', 'Hiszpański i angielski'],
    researchShort: 'W badaniach zajmuję się rozwojem i selekcją młodych zawodników, w tym efektem daty urodzenia.',
    homeProducts: 'Zobacz narzędzia',
    trainingForm: ['Klub lub organizacja', 'E-mail', 'Czego potrzebujesz?', 'Wyślij zapytanie', 'Formularz otworzy szkic wiadomości w Twojej poczcie.'],
  },
  en: {
    degree: 'Dr', intro: 'I am a UEFA A licensed coach, analyst and PhD graduate of Wrocław University of Health and Sport Sciences. I have worked in academies and coaching staffs in Poland and Spain. Tactics Made Clear builds the tools I needed myself: simple, clear and ready for the pitch.',
    invite: 'Invite me to run a workshop', products: 'My tools',
    highlights: [['UEFA A', 'coaching licence'], ['PhD', 'AWF Wrocław'], ['PZPN', 'Coaching School lecturer'], ['PL · ES', 'worked in two countries']],
    rolesTitle: 'Three roles, one approach',
    roles: [
      ['Coach', 'From the academy to the senior staff', 'I coached youth teams and served as first-team analyst at Śląsk Wrocław in 2025/26, when the team earned promotion to the Ekstraklasa. I am now assistant coach of the reserves. I describe drills in Rondopedia, Throwinpedia and Defensopedia the way I coach them on the pitch.'],
      ['Analyst', 'Explain the game so players understand it', 'I founded and was the first coordinator of the analysis department at Śląsk Wrocław Academy. I teach on the Coach Analyst course at the PZPN Coaching School. That is why the diagrams go step by step and use a single cue instead of three pages of text.'],
      ['Researcher', 'Development and selection of young players', 'I earned a PhD at the Wrocław University of Health and Sport Sciences. I study the development and selection of young players, including the relative age effect.'],
    ],
    career: 'Career',
    jobs: ['reserve-team assistant coach (current)', 'first-team coach analyst · promotion to the Ekstraklasa', 'Coach Analyst course lecturer (2025 and 2026 editions)', 'founder and first coordinator of the analysis department', 'U19 assistant coach', 'academy coach analyst, Spain', 'assistant coach, second league · PhD at AWF Wrocław', 'CLJ U18 assistant coach', 'coordinator and U15 coach'],
    education: 'Education and licences',
    qualifications: [['PhD in physical culture sciences', 'Wrocław University of Health and Sport Sciences'], ['UEFA A licence', 'Polish Football Association'], ['Coach Analyst', 'PZPN Coaching School']],
    placements: 'Placements', nationalTeam: 'Poland U16 national team',
    research: 'Research publications', articles: 'Articles include work in {first}, {second} and {third}.',
    scholar: 'Full publication list (Google Scholar)',
    tools: 'What I built', toolsDescriptions: ['Animated tactics and drill editor', 'Free rondo library', 'Throw-in routines', 'Defending drills'],
    training: 'Workshops and collaboration', trainingTitle: 'A workshop for club coaches or an analysis consultation',
    trainingBody: 'Workshops on rondos and set pieces, TMC Studio implementation at an academy, and analysis of team play. In Polish, English or Spanish.',
    homeBio: 'UEFA A coach, analyst and researcher from AWF Wrocław. I have worked in academies and coaching staffs in Poland and Spain. Tactics Made Clear builds the tools I needed every day: simple, clear and ready for the pitch.',
    bioTags: ['UEFA A licence', 'PhD in physical culture sciences, AWF Wrocław', 'PZPN Coaching School lecturer (Coach Analyst course)', 'Founded Śląsk Wrocław Academy’s analysis department', 'Spanish and English'],
    researchShort: 'I study the development and selection of young players, including the relative age effect.',
    homeProducts: 'Explore the tools',
    trainingForm: ['Club or organisation', 'Email', 'What do you need?', 'Send an enquiry', 'The form opens a draft in your email app.'],
  },
  es: {
    degree: 'Dr.', intro: 'Entrenador con licencia UEFA A, analista y doctor por la Universidad de Ciencias de la Salud y del Deporte de Breslavia. He trabajado en canteras y cuerpos técnicos de Polonia y España. Tactics Made Clear reúne las herramientas que yo necesitaba: sencillas, claras y listas para el campo.',
    invite: 'Invítame a impartir un taller', products: 'Mis herramientas',
    highlights: [['UEFA A', 'licencia de entrenador'], ['Dr.', 'AWF Wrocław'], ['PZPN', 'docente de la Escuela de Entrenadores'], ['PL · ES', 'trabajo en dos países']],
    rolesTitle: 'Tres funciones, un enfoque',
    roles: [
      ['Entrenador', 'De la cantera al cuerpo técnico sénior', 'Entrené a equipos juveniles y fui entrenador analista del primer equipo del Śląsk Wrocław en 2025/26, la temporada del ascenso a la Ekstraklasa. Ahora soy segundo entrenador del filial. Describo los ejercicios de Rondopedia, Throwinpedia y Defensopedia tal como los dirijo en el campo.'],
      ['Analista', 'Explicar el juego para que el jugador lo entienda', 'Fundé el departamento de análisis de la Academia del Śląsk Wrocław y fui su primer coordinador. Doy clases en el curso de Entrenador Analista de la Escuela de Entrenadores de la PZPN. De ahí los diagramas paso a paso y una señal en lugar de tres páginas de texto.'],
      ['Investigador', 'Desarrollo y selección de jóvenes futbolistas', 'Me doctoré en la Universidad de Ciencias de la Salud y del Deporte de Breslavia. Estudio el desarrollo y la selección de jugadores jóvenes, incluido el efecto de la edad relativa.'],
    ],
    career: 'Trayectoria',
    jobs: ['segundo entrenador del filial (actualmente)', 'entrenador analista del primer equipo · ascenso a la Ekstraklasa', 'docente del curso de Entrenador Analista (ediciones de 2025 y 2026)', 'fundador y primer coordinador del departamento de análisis', 'segundo entrenador sub-19', 'entrenador analista en la cantera, España', 'segundo entrenador, segunda liga · doctorado en AWF Wrocław', 'segundo entrenador sub-18 en la CLJ', 'coordinador y entrenador sub-15'],
    education: 'Formación y licencias',
    qualifications: [['Doctor en ciencias de la cultura física', 'Universidad de Ciencias de la Salud y del Deporte de Breslavia'], ['Licencia UEFA A', 'Federación Polaca de Fútbol'], ['Entrenador Analista', 'Escuela de Entrenadores de la PZPN']],
    placements: 'Estancias', nationalTeam: 'Selección polaca sub-16',
    research: 'Publicaciones científicas', articles: 'Artículos publicados, entre otras revistas, en {first}, {second} y {third}.',
    scholar: 'Lista completa de publicaciones (Google Scholar)',
    tools: 'Qué he creado', toolsDescriptions: ['Editor animado de táctica y ejercicios', 'Biblioteca gratuita de rondos', 'Jugadas de saque de banda', 'Ejercicios defensivos'],
    training: 'Formación y colaboración', trainingTitle: 'Taller para entrenadores de club o consulta de análisis',
    trainingBody: 'Talleres de rondos y balón parado, implantación de TMC Studio en la cantera y análisis del juego del equipo. En polaco, inglés o español.',
    homeBio: 'Entrenador UEFA A, analista e investigador de AWF Wrocław. He trabajado en canteras y cuerpos técnicos de Polonia y España. Tactics Made Clear reúne las herramientas que necesitaba a diario: sencillas, claras y listas para el campo.',
    bioTags: ['Licencia UEFA A', 'Doctor en ciencias de la cultura física, AWF Wrocław', 'Docente de la Escuela de Entrenadores de la PZPN (curso de Entrenador Analista)', 'Fundador del departamento de análisis de la Academia del Śląsk Wrocław', 'Español e inglés'],
    researchShort: 'Estudio el desarrollo y la selección de jóvenes futbolistas, incluido el efecto de la edad relativa.',
    homeProducts: 'Ver las herramientas',
    trainingForm: ['Club u organización', 'Correo electrónico', '¿Qué necesitas?', 'Enviar consulta', 'El formulario abre un borrador en tu aplicación de correo.'],
  },
};

export const pricingCopy = {
  pl: {
    eyebrow: 'Premium jest dodatkiem, nie warunkiem',
    title: 'Za darmo znaczy za darmo. Premium, gdy chcesz więcej.',
    body: 'Każde darmowe ćwiczenie jest dostępne w całości, bez logowania. Premium dodaje kolekcje z wideo i plany na sezon. Jedno konto działa na wszystkich stronach.',
    cycle: 'Okres rozliczeniowy', monthly: 'Miesięcznie', yearly: 'Rocznie', saving: '{percent}% taniej rocznie',
    free: 'Darmowy', freeBody: 'Dla każdego trenera, na zawsze.',
    freeFeatures: ['Wszystkie darmowe ronda, auty i ćwiczenia obronne w całości, bez logowania', 'Zapisywanie, karty A4 i plan treningu', 'TMC Studio Free: rysuj własne ćwiczenia (do 3 projektów)'],
    libraryBodies: ['Dla trenerów, którzy prowadzą ronda co tydzień.', 'Dla trenerów, którzy grają o każdy stały fragment.', 'Dla trenerów pracujących nad obroną zespołową i indywidualną.'],
    libraryFeatures: [['Wszystko z planu Darmowy', 'Kolekcje Premium rond z wideo z treningu', 'Plan rond na cały sezon i progresje wiekowe'], ['Wszystko z planu Darmowy', 'Schematy Premium z wideo meczowym', 'Plan autów na sezon dla Twojej drużyny'], ['Wszystko z planu Darmowy', 'Ćwiczenia i kolekcje Premium z obrony', 'Plany treningowe bez limitu']],
    badge: 'Najlepsza wartość', passBody: 'Wszystkie trzy biblioteki i TMC Studio Pro w jednym.', studioFeature: 'TMC Studio Pro: bez limitu projektów, zapis animacji w 2,5D i eksport PDF',
    notes: ['Faktura elektroniczna', 'Przypomnienie e-mailem przed końcem próby', 'Anulujesz jednym kliknięciem'],
    comparison: 'Porównanie planów', features: 'Co dostajesz', withAccount: 'z kontem', oneLibrary: 'jedna biblioteka', allLibraries: 'wszystkie trzy biblioteki',
    season: 'Plan na sezon i kolejność ćwiczeń', trial: 'Okres próbny', days: '7 dni', yes: 'Tak', no: 'Brak',
    club: 'Klub albo akademia?', clubBody: 'Konta dla całego sztabu, wspólne biblioteki i faktura na klub: TMC Studio Team.', write: 'Napisz do nas',
    faq: 'Pytania przed zakupem', questions: [
      ['Czy darmowe ćwiczenia kiedyś staną się płatne?', 'Darmowe ćwiczenia są w całości dostępne bez logowania. Premium dodaje osobne kolekcje.'],
      ['Jak działa 7 dni za darmo?', 'Możesz wypróbować Premium lub Pass przez 7 dni. Przed końcem próby wyślemy przypomnienie.'],
      ['Czy jedno konto działa na Rondopedii, Throwinpedii, Defensopedii i w TMC Studio?', 'Tak, wszystkie narzędzia korzystają z jednego konta TMC.'],
      ['Mam już TMC Studio Pro. Co z Passem?', 'Pass obejmuje TMC Studio Pro. Jeśli masz już subskrypcję, skontaktuj się z nami.'],
      ['Jak anulować subskrypcję?', 'Subskrypcję możesz anulować w ustawieniach konta.'],
      ['Czy dostanę fakturę?', 'Tak, fakturę udostępniamy elektronicznie.'],
    ],
  },
  en: {
    eyebrow: 'Premium is optional', title: 'Free means free. Premium when you want more.',
    body: 'Every free drill is available in full without signing in. Premium adds video collections and season plans. One account works across the sites.',
    cycle: 'Billing cycle', monthly: 'Monthly', yearly: 'Yearly', saving: 'Save {percent}% annually',
    free: 'Free', freeBody: 'For every coach, forever.',
    freeFeatures: ['All free rondos, throw-ins and defending drills in full without signing in', 'Saving, A4 drill cards and training plans', 'TMC Studio Free: draw your own drills (up to 3 projects)'],
    libraryBodies: ['For coaches who run rondos every week.', 'For coaches who work on every set piece.', 'For coaches working on team and individual defending.'],
    libraryFeatures: [['Everything in Free', 'Premium rondo collections with training videos', 'Season-long rondo plans and age progressions'], ['Everything in Free', 'Premium routines with match videos', 'A season-long throw-in plan for your team'], ['Everything in Free', 'Premium defending drills and collections', 'Unlimited training plans']],
    badge: 'Best value', passBody: 'All three libraries and TMC Studio Pro in one.', studioFeature: 'TMC Studio Pro: unlimited projects, animations saved in 2.5D and PDF export',
    notes: ['Electronic invoice', 'Email reminder before your trial ends', 'Cancel in one click'],
    comparison: 'Compare plans', features: 'What you get', withAccount: 'with an account', oneLibrary: 'one library', allLibraries: 'all three libraries',
    season: 'Season plan and drill sequence', trial: 'Trial period', days: '7 days', yes: 'Yes', no: 'No',
    club: 'Club or academy?', clubBody: 'Accounts for the whole staff, shared libraries and club invoicing with TMC Studio Team.', write: 'Contact us',
    faq: 'Questions before buying', questions: [
      ['Will free drills ever become paid?', 'Free drills are available in full without signing in. Premium adds separate collections.'],
      ['How do the 7 free days work?', 'Try Premium or Pass for 7 days. We send a reminder before the trial ends.'],
      ['Does one account work on Rondopedia, Throwinpedia, Defensopedia and TMC Studio?', 'Yes. All the tools use one TMC account.'],
      ['I already have TMC Studio Pro. What about Pass?', 'Pass includes TMC Studio Pro. If you already subscribe, contact us.'],
      ['How do I cancel?', 'You can cancel your subscription in your account settings.'],
      ['Will I get an invoice?', 'Yes, we provide your invoice electronically.'],
    ],
  },
  es: {
    eyebrow: 'Premium es opcional', title: 'Gratis significa gratis. Premium cuando quieras más.',
    body: 'Cada ejercicio gratuito está disponible completo sin iniciar sesión. Premium añade colecciones con vídeo y planes de temporada. Una cuenta sirve para todos los sitios.',
    cycle: 'Periodo de facturación', monthly: 'Mensual', yearly: 'Anual', saving: 'Ahorra un {percent}% al año',
    free: 'Gratis', freeBody: 'Para todos los entrenadores, para siempre.',
    freeFeatures: ['Todos los rondos, saques y ejercicios defensivos gratuitos, completos y sin iniciar sesión', 'Guardado, fichas A4 y planes de entrenamiento', 'TMC Studio Free: dibuja tus propios ejercicios (hasta 3 proyectos)'],
    libraryBodies: ['Para entrenadores que trabajan rondos cada semana.', 'Para entrenadores que trabajan todas las jugadas a balón parado.', 'Para entrenadores que trabajan la defensa colectiva e individual.'],
    libraryFeatures: [['Todo lo del plan Gratis', 'Colecciones Premium de rondos con vídeos de entrenamiento', 'Plan de rondos para la temporada y progresiones por edad'], ['Todo lo del plan Gratis', 'Jugadas Premium con vídeos de partidos', 'Plan de saques de banda de temporada para tu equipo'], ['Todo lo del plan Gratis', 'Ejercicios y colecciones de defensa Premium', 'Planes de entrenamiento ilimitados']],
    badge: 'Mejor opción', passBody: 'Las tres bibliotecas y TMC Studio Pro en un solo plan.', studioFeature: 'TMC Studio Pro: proyectos ilimitados, animaciones guardadas en 2,5D y exportación PDF',
    notes: ['Factura electrónica', 'Recordatorio por correo antes del fin de la prueba', 'Cancela con un clic'],
    comparison: 'Compara los planes', features: 'Qué incluye', withAccount: 'con una cuenta', oneLibrary: 'una biblioteca', allLibraries: 'las tres bibliotecas',
    season: 'Plan de temporada y secuencia de ejercicios', trial: 'Periodo de prueba', days: '7 días', yes: 'Sí', no: 'No',
    club: '¿Club o academia?', clubBody: 'Cuentas para todo el cuerpo técnico, bibliotecas compartidas y facturación al club con TMC Studio Team.', write: 'Escríbenos',
    faq: 'Preguntas antes de comprar', questions: [
      ['¿Los ejercicios gratuitos pasarán a ser de pago?', 'Los ejercicios gratuitos están disponibles completos sin iniciar sesión. Premium añade colecciones independientes.'],
      ['¿Cómo funcionan los 7 días gratis?', 'Prueba Premium o Pass durante 7 días. Te avisamos antes de que termine la prueba.'],
      ['¿Una cuenta sirve para Rondopedia, Throwinpedia, Defensopedia y TMC Studio?', 'Sí. Todas las herramientas utilizan la misma cuenta TMC.'],
      ['Ya tengo TMC Studio Pro. ¿Y el Pass?', 'Pass incluye TMC Studio Pro. Si ya tienes una suscripción, escríbenos.'],
      ['¿Cómo cancelo la suscripción?', 'Puedes cancelar la suscripción desde los ajustes de tu cuenta.'],
      ['¿Recibiré una factura?', 'Sí, te facilitamos la factura en formato electrónico.'],
    ],
  },
};

export const legalDocuments = ['terms', 'privacy', 'cookies', 'refunds', 'company'] as const;
export type LegalDocument = (typeof legalDocuments)[number];
export const legalVersion = LEGAL_VERSION;

export const legalPageCopy = {
  pl: {
    title: 'Dokumenty i zasady', version: 'Wersja z 25.12.2026', translation: '',
    intro: 'Dokumenty TMC Studio, Rondopedii, Throwinpedii i sklepu.',
    summary: 'W skrócie', print: 'Drukuj lub zapisz PDF', details: 'Dane firmy',
    account: 'Konto i subskrypcje',
  },
  en: {
    title: 'Legal documents and policies', version: 'Version dated 25.12.2026',
    translation: 'This is a translation. The Polish version is binding.',
    intro: 'Documents for TMC Studio, Rondopedia, Throwinpedia and the store.',
    summary: 'At a glance', print: 'Print or save as PDF', details: 'Company details',
    account: 'Account and subscriptions',
  },
  es: {
    title: 'Documentos y políticas', version: 'Versión del 25.12.2026',
    translation: 'Esta es una traducción. La versión en polaco es vinculante.',
    intro: 'Documentos de TMC Studio, Rondopedia, Throwinpedia y la tienda.',
    summary: 'En resumen', print: 'Imprimir o guardar como PDF', details: 'Datos de la empresa',
    account: 'Cuenta y suscripciones',
  },
};
