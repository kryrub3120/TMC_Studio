import type { FaqCopy, SiteLanguage } from '@tmc/site-kit';

/** FAQ page of Defensopedia (`/faq/`). Answers must stay true to the product: check them when a rule changes. */
export const defenceFaq: Record<SiteLanguage, FaqCopy> = {
  en: {
    metaTitle: 'Defensopedia FAQ: defending drills, sections and training plans',
    metaDescription: 'Answers for coaches: how the ten sections work, how to read a drill diagram, how to build a training plan and what the Pass opens.',
    navLabel: 'Questions and answers',
    title: 'Questions and answers',
    body: 'Everything about using Defensopedia with your team: sections and drills, your free account and your data.',
    sections: [
      {
        title: 'Sections and drills',
        items: [
          { question: 'How are the sections arranged?', answer: 'Seven sections follow the pitch, from the opponent’s goal kick to your own box. Three more cover the transition from attack to defence, individual defending and the goalkeeper. Each drill belongs to one section.' },
          { question: 'What is a jump between blocks?', answer: 'It is the moment when the team leaves one defensive height and moves up together, for example from the mid block to the high press. It has its own trigger and first runner, so it has its own section.' },
          { question: 'How do I read a drill diagram?', answer: 'The defending team is violet, the opponent is navy. Solid lines are passes, dashed lines are runs, and the numbers show the order of the steps in the description.' },
          { question: 'I found a mistake or have a drill to suggest. Where do I send it?', answer: 'Write to us. Every message is read.' },
        ],
      },
      {
        title: 'Free account, A4 cards and plans',
        items: [
          { question: 'Why create a free account?', answer: 'To save drills, print A4 cards and build training plans. You can read every free drill without an account.' },
          { question: 'How do I sign in? Is there a password?', answer: 'There is no password. Sign in with Google or enter your e-mail address and click the link we send you. The link works once, for one hour.' },
          { question: 'How do training plans work?', answer: 'Put drills in order, set the time of each one and print the plan on one page. You can also open it in TMC Studio.' },
        ],
      },
      {
        title: 'Premium, account and data',
        items: [
          { question: 'What does Premium mean here?', answer: 'Free drills are complete and open to everyone. Drills marked Premium open with Defensopedia Premium or the Tactics Made Clear Pass, the subscription for all TMC libraries and TMC Studio Pro.' },
          { question: 'Is it the same account as TMC Studio and Rondopedia?', answer: 'Yes. One Tactics Made Clear account works on every TMC site. You sign in separately on each site, but it is the same account and the same subscriptions.' },
          { question: 'How do I download or delete my data?', answer: 'Your account page lets you download a copy of your data and delete the account. Deleting removes it from all TMC tools and cancels your subscriptions. Invoices are kept for the period required by law.' },
        ],
      },
    ],
    contactTitle: 'No answer here?',
    contactBody: 'Write to {email}. Krystian reads every message.',
  },
  pl: {
    metaTitle: 'Defensopedia: pytania o ćwiczenia obronne, działy i plany treningu',
    metaDescription: 'Odpowiedzi dla trenerów: jak działa dziesięć działów, jak czytać diagram, jak ułożyć plan treningu i co otwiera Pass.',
    navLabel: 'Pytania i odpowiedzi',
    title: 'Pytania i odpowiedzi',
    body: 'Wszystko o pracy z Defensopedią w drużynie: działy i ćwiczenia, darmowe konto i Twoje dane.',
    sections: [
      {
        title: 'Działy i ćwiczenia',
        items: [
          { question: 'Jak są ułożone działy?', answer: 'Siedem działów prowadzi przez boisko, od rzutu od bramki rywala do własnego pola karnego. Trzy kolejne to przejście z ataku do obrony, zachowania indywidualne i rola bramkarza. Każde ćwiczenie należy do jednego działu.' },
          { question: 'Czym jest skok między wysokościami obrony?', answer: 'To moment, w którym drużyna opuszcza jedną wysokość obrony i razem rusza wyżej, na przykład ze średniej do wysokiej. Ma własny sygnał i pierwszego zawodnika, dlatego ma też własny dział.' },
          { question: 'Jak czytać diagram?', answer: 'Drużyna broniąca jest fioletowa, rywal granatowy. Linia ciągła to podanie, przerywana to bieg, a numery pokazują kolejność kroków z opisu.' },
          { question: 'Widzę błąd albo mam pomysł na ćwiczenie. Gdzie to zgłosić?', answer: 'Napisz do nas. Czytamy każdą wiadomość.' },
        ],
      },
      {
        title: 'Darmowe konto, karty A4 i plany',
        items: [
          { question: 'Po co zakładać darmowe konto?', answer: 'Żeby zapisywać ćwiczenia, drukować karty A4 i układać plany treningu. Wszystkie darmowe ćwiczenia przeczytasz bez konta.' },
          { question: 'Jak się zalogować? Czy jest hasło?', answer: 'Hasła nie ma. Zaloguj się przez Google albo wpisz adres e-mail i kliknij link, który wyślemy. Link działa raz, przez godzinę.' },
          { question: 'Jak działają plany treningu?', answer: 'Ułóż ćwiczenia w kolejności, ustaw czas każdego i wydrukuj plan na jednej stronie. Możesz go też otworzyć w TMC Studio.' },
        ],
      },
      {
        title: 'Premium, konto i dane',
        items: [
          { question: 'Co tutaj znaczy Premium?', answer: 'Darmowe ćwiczenia są kompletne i otwarte dla każdego. Ćwiczenia oznaczone Premium otwiera Defensopedia Premium lub Tactics Made Clear Pass, czyli subskrypcja na wszystkie biblioteki TMC i TMC Studio Pro.' },
          { question: 'Czy to to samo konto co w TMC Studio i Rondopedii?', answer: 'Tak. Jedno konto Tactics Made Clear działa na każdej stronie TMC. Na każdej logujesz się osobno, ale to to samo konto i te same subskrypcje.' },
          { question: 'Jak pobrać albo usunąć swoje dane?', answer: 'Na stronie konta pobierzesz kopię swoich danych i usuniesz konto. Usunięcie kasuje je we wszystkich narzędziach TMC i anuluje subskrypcje. Faktury przechowujemy przez okres wymagany prawem.' },
        ],
      },
    ],
    contactTitle: 'Nie ma tu odpowiedzi?',
    contactBody: 'Napisz na {email}. Krystian czyta każdą wiadomość.',
  },
  es: {
    metaTitle: 'Preguntas sobre Defensopedia: ejercicios, fases y planes',
    metaDescription: 'Respuestas para entrenadores: cómo funcionan las diez fases, cómo leer un diagrama, cómo crear un plan de entrenamiento y qué abre el Pass.',
    navLabel: 'Preguntas frecuentes',
    title: 'Preguntas frecuentes',
    body: 'Todo sobre el uso de Defensopedia con tu equipo: fases y ejercicios, cuenta gratuita y tus datos.',
    sections: [
      {
        title: 'Fases y ejercicios',
        items: [
          { question: '¿Cómo están ordenadas las fases?', answer: 'Siete fases recorren el campo, desde el saque de meta rival hasta tu propia área. Otras tres tratan la transición de ataque a defensa, la defensa individual y el portero. Cada ejercicio pertenece a una fase.' },
          { question: '¿Qué es un salto entre bloques?', answer: 'Es el momento en que el equipo deja una altura defensiva y avanza unido, por ejemplo del bloque medio a la presión alta. Tiene su propia señal y su primer jugador, por eso tiene su propia fase.' },
          { question: '¿Cómo leo un diagrama?', answer: 'El equipo que defiende es violeta y el rival, azul marino. Las líneas continuas son pases, las discontinuas son carreras y los números muestran el orden de los pasos.' },
          { question: 'He visto un error o quiero proponer un ejercicio. ¿Dónde lo envío?', answer: 'Escríbenos. Leemos todos los mensajes.' },
        ],
      },
      {
        title: 'Cuenta gratuita, fichas A4 y planes',
        items: [
          { question: '¿Para qué crear una cuenta gratuita?', answer: 'Para guardar ejercicios, imprimir fichas A4 y crear planes de entrenamiento. Puedes leer todos los ejercicios gratuitos sin cuenta.' },
          { question: '¿Cómo inicio sesión? ¿Hay contraseña?', answer: 'No hay contraseña. Entra con Google o escribe tu correo y pulsa el enlace que te enviamos. El enlace funciona una vez, durante una hora.' },
          { question: '¿Cómo funcionan los planes de entrenamiento?', answer: 'Ordena los ejercicios, fija el tiempo de cada uno e imprime el plan en una página. También puedes abrirlo en TMC Studio.' },
        ],
      },
      {
        title: 'Premium, cuenta y datos',
        items: [
          { question: '¿Qué significa Premium aquí?', answer: 'Los ejercicios gratuitos están completos y abiertos a todos. Los marcados como Premium se abren con Defensopedia Premium o con el Tactics Made Clear Pass, la suscripción a todas las bibliotecas TMC y a TMC Studio Pro.' },
          { question: '¿Es la misma cuenta que en TMC Studio y Rondopedia?', answer: 'Sí. Una cuenta de Tactics Made Clear funciona en todos los sitios TMC. Inicias sesión por separado en cada uno, pero es la misma cuenta y las mismas suscripciones.' },
          { question: '¿Cómo descargo o elimino mis datos?', answer: 'En la página de tu cuenta puedes descargar una copia de tus datos y eliminar la cuenta. Al eliminarla se borra de todas las herramientas TMC y se cancelan tus suscripciones. Las facturas se conservan durante el plazo legal.' },
        ],
      },
    ],
    contactTitle: '¿No encuentras la respuesta?',
    contactBody: 'Escribe a {email}. Krystian lee todos los mensajes.',
  },
};
