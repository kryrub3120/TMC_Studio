import type { FaqCopy, SiteLanguage } from '@tmc/site-kit';

/** FAQ page of Throwinpedia (`/faq/`). Answers must stay true to the product: check them when a rule changes. */
export const throwinFaq: Record<SiteLanguage, FaqCopy> = {
  en: {
    metaTitle: 'Throwinpedia FAQ: free throw-in routines, match plans and Premium',
    metaDescription:
      'Answers for coaches: how the pitch zones work, how to read a routine, how to build a match throw-in plan, what Premium adds and how to cancel.',
    navLabel: 'Questions and answers',
    title: 'Questions and answers',
    body: 'Everything about using Throwinpedia with your team: routines and zones, your free account, Premium and your data.',
    sections: [
      {
        title: 'Routines and pitch zones',
        items: [
          {
            question: 'Are the throw-in routines really free?',
            answer:
              'Yes. Every free routine is complete and open without signing in: signal, diagram with numbered steps, roles and coaching points. Premium is a separate set of routines, never a cut-down free one.',
          },
          {
            question: 'What are the zones?',
            answer:
              'The pitch is split into four throw-in zones: ultra-low (near your own box), low, middle and high (near the opponent’s box). Each zone has a different goal, from keeping the ball safe to creating a chance. Some routines work in several zones.',
          },
          {
            question: 'How do I read a routine diagram?',
            answer:
              'Our players are in the brand colour, opponents in navy, and dashed white lines are passes. The numbers show the order of the steps, and the same numbers are used in the description under the diagram.',
          },
          {
            question: 'How do I teach the signals to my team?',
            answer:
              'Pick one routine per zone, no more. Practise each one during the week at walking pace, then against passive and active opponents. The match plan gives you a signal sheet to hand out to the players.',
          },
          {
            question: 'I found a mistake or have a routine to suggest. Where do I send it?',
            answer: 'Write to us. Every message is read, and corrections usually go live within a few days.',
          },
        ],
      },
      {
        title: 'Free account, A4 cards and match plans',
        items: [
          {
            question: 'Why create a free account?',
            answer:
              'To save routines, print A4 cards and build match throw-in plans. You can browse and use every free routine without an account.',
          },
          {
            question: 'How do I sign in? Is there a password?',
            answer:
              'There is no password. Sign in with Google or enter your e-mail address and click the link we send you. The link works once, for one hour.',
          },
          {
            question: 'What is a match throw-in plan?',
            answer:
              'A one-page plan for a game: one routine per zone, notes on how the opponent defends throw-ins and a signal sheet for the team. Print it or open it in TMC Studio. A free account holds 3 plans in this library; Premium has no limit.',
          },
          {
            question: 'How do I print a routine card?',
            answer:
              'Open the routine and choose Print. Pick Color or Economy, then print or download the PDF. The card has the signal, the diagram, every step, the roles and a QR code back to the page.',
          },
          {
            question: 'Does it work on a phone or tablet?',
            answer:
              'Yes. The zone map, routine pages and match plans work on phones and tablets, so you can check a signal on the bench. Printing is easiest from a computer.',
          },
        ],
      },
      {
        title: 'Premium and payments',
        items: [
          {
            question: 'What does Throwinpedia Premium add?',
            answer:
              'Premium routines with match video, a season-long throw-in plan for your team and match plans with no limit. Prices are on the Premium page.',
          },
          {
            question: 'How does the 7-day trial work?',
            answer:
              'The first 7 days are free. We e-mail you 3 days before the first payment, and if you cancel before the trial ends you pay nothing. The trial is available once per person and product.',
          },
          {
            question: 'How do I pay? Will I get an invoice?',
            answer:
              'You pay by card through Stripe, monthly or yearly. Prices include VAT and the invoice is issued automatically after each payment.',
          },
          {
            question: 'How do I cancel?',
            answer:
              'Open your account page and choose Manage in Stripe next to the subscription. After cancelling you keep Premium until the end of the paid period, and we confirm the date by e-mail. Your saved routines and plans stay on the account.',
          },
          {
            question: 'Can I get a refund?',
            answer:
              'Write to support with the e-mail address of your account. Refund requests are handled individually; the details are in the Refunds document.',
          },
          {
            question: 'What is the difference between Premium, the Pass and TMC Studio Pro?',
            answer:
              'Throwinpedia Premium unlocks this library only. The Tactics Made Clear Pass includes Throwinpedia Premium, Rondopedia Premium, Defensopedia Premium and TMC Studio Pro in one subscription. TMC Studio Pro alone does not unlock the libraries.',
          },
        ],
      },
      {
        title: 'Account and data',
        items: [
          {
            question: 'Is it the same account as TMC Studio and Rondopedia?',
            answer:
              'Yes. One Tactics Made Clear account works on Throwinpedia, Rondopedia, Defensopedia and TMC Studio. You sign in separately on each site, but it is the same account and the same subscriptions.',
          },
          {
            question: 'How do I download or delete my data?',
            answer:
              'Your account page lets you download a copy of your data and delete the account. Deleting removes it from all three tools and cancels your subscriptions. Invoices are kept for the period required by law.',
          },
          {
            question: 'What data do you collect?',
            answer:
              'Your e-mail address, what you save and the plans you build, plus payment details handled by Stripe. We do not sell data. The Privacy policy lists everything.',
          },
        ],
      },
    ],
    contactTitle: 'No answer here?',
    contactBody: 'Write to {email}. Krystian reads every message and usually replies within two working days.',
  },
  pl: {
    metaTitle: 'Throwinpedia: pytania i odpowiedzi o autach, planach na mecz i Premium',
    metaDescription:
      'Odpowiedzi dla trenerów: jak działają strefy boiska, jak czytać schemat, jak ułożyć plan autów na mecz, co daje Premium i jak je anulować.',
    navLabel: 'Pytania i odpowiedzi',
    title: 'Pytania i odpowiedzi',
    body: 'Wszystko o pracy z Throwinpedią w drużynie: schematy i strefy, darmowe konto, Premium i Twoje dane.',
    sections: [
      {
        title: 'Schematy i strefy boiska',
        items: [
          {
            question: 'Czy schematy autów są naprawdę za darmo?',
            answer:
              'Tak. Każdy darmowy schemat jest dostępny w całości i bez logowania: sygnał, diagram z numerami kroków, role i wskazówki. Premium to osobne schematy, nigdy okrojony darmowy.',
          },
          {
            question: 'Czym są strefy?',
            answer:
              'Boisko dzielimy na cztery strefy autów: ultraniską (przy własnym polu karnym), niską, średnią i wysoką (przy polu karnym rywala). W każdej strefie jest inny cel, od bezpiecznego utrzymania piłki po stworzenie sytuacji. Część schematów działa w kilku strefach.',
          },
          {
            question: 'Jak czytać diagram schematu?',
            answer:
              'Nasi zawodnicy są w kolorze marki, rywale na granatowo, a przerywane białe linie to podania. Numery pokazują kolejność kroków i te same numery są w opisie pod diagramem.',
          },
          {
            question: 'Jak nauczyć drużynę sygnałów?',
            answer:
              'Wybierz jeden schemat na strefę, nie więcej. Przećwicz każdy w tygodniu najpierw w marszu, potem z biernym i aktywnym rywalem. Plan na mecz daje ściągę sygnałów do rozdania zawodnikom.',
          },
          {
            question: 'Znalazłem błąd albo mam schemat do zaproponowania. Gdzie to zgłosić?',
            answer: 'Napisz do nas. Czytamy każdą wiadomość, a poprawki zwykle pojawiają się w ciągu kilku dni.',
          },
        ],
      },
      {
        title: 'Darmowe konto, karty A4 i plany na mecz',
        items: [
          {
            question: 'Po co zakładać darmowe konto?',
            answer:
              'Żeby zapisywać schematy, drukować karty A4 i układać plany autów na mecz. Przeglądać i używać wszystkich darmowych schematów możesz bez konta.',
          },
          {
            question: 'Jak się zalogować? Czy jest hasło?',
            answer:
              'Hasła nie ma. Zaloguj się przez Google albo wpisz adres e-mail i kliknij link, który wyślemy. Link działa raz, przez godzinę.',
          },
          {
            question: 'Czym jest plan autów na mecz?',
            answer:
              'Plan na jedną kartkę: po jednym schemacie na strefę, notatki o tym, jak rywal broni przy aucie, i ściąga sygnałów dla drużyny. Wydrukuj go albo otwórz w TMC Studio. Darmowe konto mieści 3 plany w tej bibliotece, Premium nie ma limitu.',
          },
          {
            question: 'Jak wydrukować kartę schematu?',
            answer:
              'Otwórz schemat i wybierz Drukuj. Wybierz tryb Kolor albo Oszczędny, a potem wydrukuj albo pobierz PDF. Na karcie są sygnał, diagram, wszystkie kroki, role i kod QR do strony schematu.',
          },
          {
            question: 'Czy to działa na telefonie i tablecie?',
            answer:
              'Tak. Mapa stref, strony schematów i plany na mecz działają na telefonie i tablecie, więc sprawdzisz sygnał na ławce. Drukować najwygodniej z komputera.',
          },
        ],
      },
      {
        title: 'Premium i płatności',
        items: [
          {
            question: 'Co daje Throwinpedia Premium?',
            answer:
              'Schematy Premium z wideo meczowym, plan autów na sezon dla Twojej drużyny i plany na mecz bez limitu. Ceny są na stronie Premium.',
          },
          {
            question: 'Jak działa 7 dni próby?',
            answer:
              'Pierwsze 7 dni jest za darmo. 3 dni przed pierwszą płatnością wyślemy przypomnienie, a jeśli anulujesz przed końcem próby, nic nie płacisz. Próba przysługuje raz na osobę i produkt.',
          },
          {
            question: 'Jak płacę? Czy dostanę fakturę?',
            answer:
              'Płacisz kartą przez Stripe, miesięcznie albo rocznie. Ceny zawierają VAT, a faktura wystawia się automatycznie po każdej płatności.',
          },
          {
            question: 'Jak anulować subskrypcję?',
            answer:
              'Wejdź na stronę konta i przy subskrypcji wybierz Zarządzaj w Stripe. Po anulowaniu Premium działa do końca opłaconego okresu, a datę potwierdzimy e-mailem. Zapisane schematy i plany zostają na koncie.',
          },
          {
            question: 'Czy mogę dostać zwrot pieniędzy?',
            answer:
              'Napisz do nas z adresu e-mail, na który masz konto. Prośby o zwrot rozpatrujemy indywidualnie, szczegóły są w dokumencie Zwroty.',
          },
          {
            question: 'Czym różnią się Premium, Pass i TMC Studio Pro?',
            answer:
              'Throwinpedia Premium odblokowuje tylko tę bibliotekę. Tactics Made Clear Pass obejmuje Throwinpedię Premium, Rondopedię Premium, Defensopedię Premium i TMC Studio Pro w jednej subskrypcji. Samo TMC Studio Pro nie odblokowuje bibliotek.',
          },
        ],
      },
      {
        title: 'Konto i dane',
        items: [
          {
            question: 'Czy to to samo konto co w TMC Studio i Rondopedii?',
            answer:
              'Tak. Jedno konto Tactics Made Clear działa w Throwinpedii, Rondopedii, Defensopedii i TMC Studio. Na każdej stronie logujesz się osobno, ale to to samo konto i te same subskrypcje.',
          },
          {
            question: 'Jak pobrać albo usunąć swoje dane?',
            answer:
              'Na stronie konta pobierzesz kopię swoich danych i usuniesz konto. Usunięcie kasuje je we wszystkich trzech narzędziach i anuluje subskrypcje. Faktury przechowujemy przez okres wymagany prawem.',
          },
          {
            question: 'Jakie dane zbieracie?',
            answer:
              'Adres e-mail, zapisane schematy i ułożone plany, a dane płatności obsługuje Stripe. Nie sprzedajemy danych. Pełna lista jest w Polityce prywatności.',
          },
        ],
      },
    ],
    contactTitle: 'Nie ma tu odpowiedzi?',
    contactBody: 'Napisz na {email}. Krystian czyta każdą wiadomość i zwykle odpowiada w ciągu dwóch dni roboczych.',
  },
  es: {
    metaTitle: 'Preguntas frecuentes de Throwinpedia: saques de banda, planes de partido y Premium',
    metaDescription:
      'Respuestas para entrenadores: cómo funcionan las zonas del campo, cómo leer una jugada, cómo preparar el plan de saques de un partido, qué añade Premium y cómo cancelar.',
    navLabel: 'Preguntas frecuentes',
    title: 'Preguntas frecuentes',
    body: 'Todo sobre cómo usar Throwinpedia con tu equipo: jugadas y zonas, la cuenta gratuita, Premium y tus datos.',
    sections: [
      {
        title: 'Jugadas y zonas del campo',
        items: [
          {
            question: '¿Las jugadas de saque de banda son gratis de verdad?',
            answer:
              'Sí. Cada jugada gratuita está completa y abierta sin iniciar sesión: señal, diagrama con los pasos numerados, roles y claves. Premium es un conjunto aparte de jugadas, nunca una gratuita recortada.',
          },
          {
            question: '¿Qué son las zonas?',
            answer:
              'Dividimos el campo en cuatro zonas de saque: ultrabaja (cerca de tu área), baja, media y alta (cerca del área rival). Cada zona tiene un objetivo distinto, desde asegurar el balón hasta crear una ocasión. Algunas jugadas sirven en varias zonas.',
          },
          {
            question: '¿Cómo leo el diagrama de una jugada?',
            answer:
              'Nuestros jugadores van en el color de la marca, los rivales en azul marino y las líneas blancas discontinuas son pases. Los números marcan el orden de los pasos y se repiten en la descripción bajo el diagrama.',
          },
          {
            question: '¿Cómo enseño las señales a mi equipo?',
            answer:
              'Elige una jugada por zona, no más. Entrena cada una durante la semana, primero al paso y después con rival pasivo y activo. El plan de partido incluye una hoja de señales para repartir a los jugadores.',
          },
          {
            question: 'He encontrado un error o quiero proponer una jugada. ¿Dónde lo envío?',
            answer: 'Escríbenos. Leemos todos los mensajes y las correcciones suelen publicarse en pocos días.',
          },
        ],
      },
      {
        title: 'Cuenta gratuita, fichas A4 y planes de partido',
        items: [
          {
            question: '¿Para qué crear una cuenta gratuita?',
            answer:
              'Para guardar jugadas, imprimir fichas A4 y preparar planes de saques para los partidos. Puedes consultar y usar todas las jugadas gratuitas sin cuenta.',
          },
          {
            question: '¿Cómo inicio sesión? ¿Hay contraseña?',
            answer:
              'No hay contraseña. Entra con Google o escribe tu correo y haz clic en el enlace que te enviamos. El enlace sirve una vez, durante una hora.',
          },
          {
            question: '¿Qué es el plan de saques de un partido?',
            answer:
              'Un plan en una sola hoja: una jugada por zona, notas sobre cómo defiende el rival los saques de banda y una hoja de señales para el equipo. Imprímelo o ábrelo en TMC Studio. La cuenta gratuita guarda 3 planes en esta biblioteca; Premium no tiene límite.',
          },
          {
            question: '¿Cómo imprimo la ficha de una jugada?',
            answer:
              'Abre la jugada y elige Imprimir. Elige Color o Económico y después imprime o descarga el PDF. La ficha incluye la señal, el diagrama, todos los pasos, los roles y un código QR a la página.',
          },
          {
            question: '¿Funciona en el móvil y la tableta?',
            answer:
              'Sí. El mapa de zonas, las jugadas y los planes de partido funcionan en móvil y tableta, así que puedes consultar una señal en el banquillo. Para imprimir, mejor desde un ordenador.',
          },
        ],
      },
      {
        title: 'Premium y pagos',
        items: [
          {
            question: '¿Qué añade Throwinpedia Premium?',
            answer:
              'Jugadas Premium con vídeo de partidos, un plan de saques de banda para toda la temporada y planes de partido sin límite. Los precios están en la página Premium.',
          },
          {
            question: '¿Cómo funciona la prueba de 7 días?',
            answer:
              'Los primeros 7 días son gratis. Te avisamos por correo 3 días antes del primer pago y, si cancelas antes de que termine la prueba, no pagas nada. La prueba se ofrece una vez por persona y producto.',
          },
          {
            question: '¿Cómo pago? ¿Recibiré factura?',
            answer:
              'Pagas con tarjeta a través de Stripe, al mes o al año. Los precios incluyen IVA y la factura se emite automáticamente tras cada pago.',
          },
          {
            question: '¿Cómo cancelo?',
            answer:
              'Abre la página de tu cuenta y elige Gestionar en Stripe junto a la suscripción. Tras cancelar mantienes Premium hasta el final del periodo pagado y te confirmamos la fecha por correo. Tus jugadas guardadas y tus planes se quedan en la cuenta.',
          },
          {
            question: '¿Puedo pedir un reembolso?',
            answer:
              'Escríbenos desde el correo de tu cuenta. Las solicitudes de reembolso se estudian caso por caso; los detalles están en el documento de Reembolsos.',
          },
          {
            question: '¿Qué diferencia hay entre Premium, el Pass y TMC Studio Pro?',
            answer:
              'Throwinpedia Premium desbloquea solo esta biblioteca. Tactics Made Clear Pass incluye Throwinpedia Premium, Rondopedia Premium, Defensopedia Premium y TMC Studio Pro en una sola suscripción. TMC Studio Pro por sí solo no desbloquea las bibliotecas.',
          },
        ],
      },
      {
        title: 'Cuenta y datos',
        items: [
          {
            question: '¿Es la misma cuenta que en TMC Studio y Rondopedia?',
            answer:
              'Sí. Una cuenta de Tactics Made Clear sirve para Throwinpedia, Rondopedia, Defensopedia y TMC Studio. Inicias sesión en cada sitio por separado, pero es la misma cuenta y las mismas suscripciones.',
          },
          {
            question: '¿Cómo descargo o elimino mis datos?',
            answer:
              'Desde la página de tu cuenta puedes descargar una copia de tus datos y eliminar la cuenta. Al eliminarla se borra en las tres herramientas y se cancelan tus suscripciones. Las facturas se conservan durante el plazo que exige la ley.',
          },
          {
            question: '¿Qué datos recogéis?',
            answer:
              'Tu correo, lo que guardas y los planes que preparas; los datos de pago los gestiona Stripe. No vendemos datos. La Política de privacidad lo detalla todo.',
          },
        ],
      },
    ],
    contactTitle: '¿No encuentras la respuesta?',
    contactBody: 'Escribe a {email}. Krystian lee todos los mensajes y suele responder en dos días laborables.',
  },
};
