import type { FaqCopy, SiteLanguage } from '@tmc/site-kit';

/** FAQ page of the store (`/faq/`): the family, the account, the Pass, invoices and contact. */
export const storeFaq: Record<SiteLanguage, FaqCopy> = {
  en: {
    metaTitle: 'Questions and answers | Tactics Made Clear',
    metaDescription:
      'One account for TMC Studio and the three libraries — Rondopedia, Throwinpedia and Defensopedia: what is free, what the Pass includes, invoices for clubs, the e-book and how to contact us.',
    navLabel: 'Questions and answers',
    title: 'Questions and answers',
    body: 'Tactics Made Clear is a family of tools for football coaches. Here is how they fit together and how to buy, manage and cancel.',
    sections: [
      {
        title: 'Tools and account',
        items: [
          {
            question: 'What is Tactics Made Clear?',
            answer:
              'TMC Studio, a tactics board and drill editor with animation, and three free libraries: Rondopedia with rondos, Throwinpedia with throw-in routines by pitch zone and Defensopedia with defending drills in ten sections. This store is where the account, the Pass and the e-books live.',
          },
          {
            question: 'Do I need a separate account for each tool?',
            answer:
              'No. One account works in TMC Studio, all three libraries and here. You sign in separately on each site, but it is the same account, the same subscriptions and the same invoices.',
          },
          {
            question: 'What can I do for free?',
            answer:
              'Use every free rondo, throw-in routine and defending drill in full without signing in. With a free account you also save drills, print A4 cards, build up to 3 plans per library and draw your own drills in TMC Studio Free (up to 3 projects).',
          },
          {
            question: 'How do I sign in?',
            answer:
              'With Google or with a link sent to your e-mail address. There is no password to remember. The link works once, for one hour.',
          },
        ],
      },
      {
        title: 'Pass and subscriptions',
        items: [
          {
            question: 'What does the Pass include?',
            answer:
              'Rondopedia Premium, Throwinpedia Premium, Defensopedia Premium and TMC Studio Pro in one subscription, with one invoice. Defensopedia Premium comes only with the Pass. Rondopedia Premium and Throwinpedia Premium can also be bought separately.',
          },
          {
            question: 'I already pay for TMC Studio Pro. Can I switch to the Pass?',
            answer:
              'Yes. Write to us before you buy and we will move you over so you do not pay twice for TMC Studio Pro.',
          },
          {
            question: 'How do the 7 free days work?',
            answer:
              'Premium and the Pass start with 7 free days, once per person and product. We e-mail you 3 days before the first payment, and cancelling before then costs nothing.',
          },
          {
            question: 'Where do I manage or cancel a subscription?',
            answer:
              'On your account page, under Manage in Stripe. You can switch between monthly and yearly, change the card, download invoices and cancel. After cancelling, access lasts until the end of the paid period.',
          },
        ],
      },
      {
        title: 'Payments and invoices',
        items: [
          {
            question: 'How can I pay?',
            answer: 'By card through Stripe. We never see or store your card number.',
          },
          {
            question: 'Can I get an invoice for my club or company?',
            answer:
              'Yes. Enter the company name, address and tax ID at checkout and they appear on the invoice. Invoices are issued automatically after each payment.',
          },
          {
            question: 'We are a club or academy. Is there a team offer?',
            answer:
              'TMC Studio Team gives the whole staff accounts, shared libraries and one invoice for the club. Write to us and we will set it up with you.',
          },
          {
            question: 'Can I get a refund?',
            answer:
              'Write to us from the e-mail address of your account. Refund requests are handled individually; the details are in the Refunds document.',
          },
        ],
      },
      {
        title: 'E-books, workshops and contact',
        items: [
          {
            question: 'When will the e-book be out?',
            answer:
              'Join the list on the e-book page and confirm your address. You will get one e-mail with the launch date and price. Joining is free and you can leave with one click.',
          },
          {
            question: 'Do you run workshops for coaches?',
            answer:
              'Yes: rondo and set-piece workshops, rolling out TMC Studio in an academy and team analysis, in Polish, English or Spanish. Write to us with the date and the size of the group.',
          },
          {
            question: 'Who is behind Tactics Made Clear?',
            answer:
              'Krystian Rubajczyk, a UEFA A coach, analyst and PhD, together with SPORTPREDICTOR sp. z o.o. in Wrocław, which runs the store. Company details are on the Company details page.',
          },
        ],
      },
    ],
    contactTitle: 'No answer here?',
    contactBody: 'Write to {email}. Every message is read, and we usually reply within two working days.',
  },
  pl: {
    metaTitle: 'Pytania i odpowiedzi | Tactics Made Clear',
    metaDescription:
      'Jedno konto do TMC Studio i trzech bibliotek — Rondopedii, Throwinpedii i Defensopedii: co jest za darmo, co obejmuje Pass, faktury dla klubów, e-book i kontakt.',
    navLabel: 'Pytania i odpowiedzi',
    title: 'Pytania i odpowiedzi',
    body: 'Tactics Made Clear to rodzina narzędzi dla trenerów piłki nożnej. Tu sprawdzisz, jak się łączą i jak kupić, zarządzać i anulować.',
    sections: [
      {
        title: 'Narzędzia i konto',
        items: [
          {
            question: 'Czym jest Tactics Made Clear?',
            answer:
              'TMC Studio, czyli tablica taktyczna i edytor ćwiczeń z animacją, oraz trzy darmowe biblioteki: Rondopedia z rondami, Throwinpedia ze schematami autów według stref boiska i Defensopedia z ćwiczeniami obronnymi w dziesięciu działach. W tym sklepie są konto, Pass i e-booki.',
          },
          {
            question: 'Czy potrzebuję osobnego konta do każdego narzędzia?',
            answer:
              'Nie. Jedno konto działa w TMC Studio, we wszystkich trzech bibliotekach i tutaj. Na każdej stronie logujesz się osobno, ale to to samo konto, te same subskrypcje i te same faktury.',
          },
          {
            question: 'Co mogę robić za darmo?',
            answer:
              'Korzystać w całości ze wszystkich darmowych rond, schematów autów i ćwiczeń obronnych, bez logowania. Z darmowym kontem dodatkowo zapisujesz ćwiczenia, drukujesz karty A4, układasz do 3 planów w każdej bibliotece i rysujesz własne ćwiczenia w TMC Studio Free (do 3 projektów).',
          },
          {
            question: 'Jak się zalogować?',
            answer:
              'Przez Google albo linkiem wysłanym na adres e-mail. Nie ma hasła do zapamiętania. Link działa raz, przez godzinę.',
          },
        ],
      },
      {
        title: 'Pass i subskrypcje',
        items: [
          {
            question: 'Co obejmuje Pass?',
            answer:
              'Rondopedię Premium, Throwinpedię Premium, Defensopedię Premium i TMC Studio Pro w jednej subskrypcji, z jedną fakturą. Defensopedia Premium jest tylko w Passie. Rondopedię Premium i Throwinpedię Premium kupisz też osobno.',
          },
          {
            question: 'Płacę już za TMC Studio Pro. Mogę przejść na Pass?',
            answer:
              'Tak. Napisz do nas przed zakupem, a przeniesiemy Cię tak, żebyś nie płacił dwa razy za TMC Studio Pro.',
          },
          {
            question: 'Jak działa 7 dni za darmo?',
            answer:
              'Premium i Pass zaczynają się od 7 darmowych dni, raz na osobę i produkt. 3 dni przed pierwszą płatnością wyślemy przypomnienie, a anulowanie przed tym terminem nic nie kosztuje.',
          },
          {
            question: 'Gdzie zarządzam subskrypcją albo ją anuluję?',
            answer:
              'Na stronie konta, przyciskiem Zarządzaj w Stripe. Zmienisz tam okres na miesięczny albo roczny, kartę, pobierzesz faktury i anulujesz subskrypcję. Po anulowaniu dostęp trwa do końca opłaconego okresu.',
          },
        ],
      },
      {
        title: 'Płatności i faktury',
        items: [
          {
            question: 'Jak mogę zapłacić?',
            answer: 'Kartą przez Stripe. Nie widzimy ani nie przechowujemy numeru Twojej karty.',
          },
          {
            question: 'Czy dostanę fakturę na klub albo firmę?',
            answer:
              'Tak. Przy płatności wpisz nazwę firmy, adres i NIP, a znajdą się na fakturze. Faktury wystawiają się automatycznie po każdej płatności.',
          },
          {
            question: 'Jesteśmy klubem albo akademią. Macie ofertę dla zespołu?',
            answer:
              'TMC Studio Team daje konta całemu sztabowi, wspólne biblioteki i jedną fakturę na klub. Napisz do nas, a ustawimy to razem.',
          },
          {
            question: 'Czy mogę dostać zwrot pieniędzy?',
            answer:
              'Napisz do nas z adresu e-mail, na który masz konto. Prośby o zwrot rozpatrujemy indywidualnie, szczegóły są w dokumencie Zwroty.',
          },
        ],
      },
      {
        title: 'E-booki, szkolenia i kontakt',
        items: [
          {
            question: 'Kiedy będzie e-book?',
            answer:
              'Zapisz się na liście na stronie e-booka i potwierdź adres. Dostaniesz jedną wiadomość z datą premiery i ceną. Zapis jest bezpłatny, a wypiszesz się jednym kliknięciem.',
          },
          {
            question: 'Czy prowadzicie szkolenia dla trenerów?',
            answer:
              'Tak: warsztaty z rond i stałych fragmentów, wdrożenie TMC Studio w akademii i analiza gry drużyny, po polsku, angielsku albo hiszpańsku. Napisz do nas z terminem i liczbą osób.',
          },
          {
            question: 'Kto stoi za Tactics Made Clear?',
            answer:
              'Krystian Rubajczyk, trener UEFA A, analityk i doktor nauk o kulturze fizycznej, razem ze spółką SPORTPREDICTOR sp. z o.o. z Wrocławia, która prowadzi sklep. Dane firmy są na stronie Dane firmy.',
          },
        ],
      },
    ],
    contactTitle: 'Nie ma tu odpowiedzi?',
    contactBody: 'Napisz na {email}. Czytamy każdą wiadomość i zwykle odpowiadamy w ciągu dwóch dni roboczych.',
  },
  es: {
    metaTitle: 'Preguntas frecuentes | Tactics Made Clear',
    metaDescription:
      'Una cuenta para TMC Studio y las tres bibliotecas — Rondopedia, Throwinpedia y Defensopedia: qué es gratis, qué incluye el Pass, facturas para clubes, el libro digital y cómo contactarnos.',
    navLabel: 'Preguntas frecuentes',
    title: 'Preguntas frecuentes',
    body: 'Tactics Made Clear es una familia de herramientas para entrenadores de fútbol. Aquí verás cómo encajan y cómo comprar, gestionar y cancelar.',
    sections: [
      {
        title: 'Herramientas y cuenta',
        items: [
          {
            question: '¿Qué es Tactics Made Clear?',
            answer:
              'TMC Studio, una pizarra táctica y editor de ejercicios con animación, y tres bibliotecas gratuitas: Rondopedia con rondos, Throwinpedia con jugadas de saque de banda por zona del campo y Defensopedia con ejercicios defensivos en diez fases. En esta tienda están la cuenta, el Pass y los libros digitales.',
          },
          {
            question: '¿Necesito una cuenta para cada herramienta?',
            answer:
              'No. Una cuenta sirve para TMC Studio, las tres bibliotecas y esta tienda. Inicias sesión en cada sitio por separado, pero es la misma cuenta, las mismas suscripciones y las mismas facturas.',
          },
          {
            question: '¿Qué puedo hacer gratis?',
            answer:
              'Usar completos todos los rondos, jugadas de saque y ejercicios defensivos gratuitos, sin iniciar sesión. Con una cuenta gratuita además guardas ejercicios, imprimes fichas A4, preparas hasta 3 planes por biblioteca y dibujas tus propios ejercicios en TMC Studio Free (hasta 3 proyectos).',
          },
          {
            question: '¿Cómo inicio sesión?',
            answer:
              'Con Google o con un enlace que te enviamos al correo. No hay contraseña que recordar. El enlace sirve una vez, durante una hora.',
          },
        ],
      },
      {
        title: 'Pass y suscripciones',
        items: [
          {
            question: '¿Qué incluye el Pass?',
            answer:
              'Rondopedia Premium, Throwinpedia Premium, Defensopedia Premium y TMC Studio Pro en una sola suscripción, con una sola factura. Defensopedia Premium solo viene con el Pass. Rondopedia Premium y Throwinpedia Premium también se compran por separado.',
          },
          {
            question: 'Ya pago TMC Studio Pro. ¿Puedo pasarme al Pass?',
            answer:
              'Sí. Escríbenos antes de comprar y te cambiamos para que no pagues dos veces TMC Studio Pro.',
          },
          {
            question: '¿Cómo funcionan los 7 días gratis?',
            answer:
              'Premium y el Pass empiezan con 7 días gratis, una vez por persona y producto. Te avisamos por correo 3 días antes del primer pago, y cancelar antes no cuesta nada.',
          },
          {
            question: '¿Dónde gestiono o cancelo una suscripción?',
            answer:
              'En la página de tu cuenta, con el botón Gestionar en Stripe. Allí cambias entre mensual y anual, cambias la tarjeta, descargas facturas y cancelas. Tras cancelar, el acceso dura hasta el final del periodo pagado.',
          },
        ],
      },
      {
        title: 'Pagos y facturas',
        items: [
          {
            question: '¿Cómo puedo pagar?',
            answer: 'Con tarjeta a través de Stripe. Nunca vemos ni guardamos el número de tu tarjeta.',
          },
          {
            question: '¿Puedo recibir factura a nombre de mi club o empresa?',
            answer:
              'Sí. Introduce el nombre de la empresa, la dirección y el número fiscal al pagar y aparecerán en la factura. Las facturas se emiten automáticamente tras cada pago.',
          },
          {
            question: 'Somos un club o una academia. ¿Hay oferta para equipos?',
            answer:
              'TMC Studio Team da cuentas a todo el cuerpo técnico, bibliotecas compartidas y una sola factura para el club. Escríbenos y lo configuramos contigo.',
          },
          {
            question: '¿Puedo pedir un reembolso?',
            answer:
              'Escríbenos desde el correo de tu cuenta. Las solicitudes de reembolso se estudian caso por caso; los detalles están en el documento de Reembolsos.',
          },
        ],
      },
      {
        title: 'Libros digitales, formación y contacto',
        items: [
          {
            question: '¿Cuándo sale el libro digital?',
            answer:
              'Apúntate en la página del libro digital y confirma tu correo. Recibirás un único mensaje con la fecha de lanzamiento y el precio. Apuntarse es gratis y puedes darte de baja con un clic.',
          },
          {
            question: '¿Organizáis formación para entrenadores?',
            answer:
              'Sí: talleres de rondos y balón parado, implantación de TMC Studio en una academia y análisis del juego del equipo, en polaco, inglés o español. Escríbenos con la fecha y el tamaño del grupo.',
          },
          {
            question: '¿Quién está detrás de Tactics Made Clear?',
            answer:
              'Krystian Rubajczyk, entrenador UEFA A, analista y doctor en ciencias de la actividad física, junto con SPORTPREDICTOR sp. z o.o. de Breslavia (Polonia), que gestiona la tienda. Los datos de la empresa están en la página de Datos de la empresa.',
          },
        ],
      },
    ],
    contactTitle: '¿No encuentras la respuesta?',
    contactBody: 'Escribe a {email}. Leemos todos los mensajes y solemos responder en dos días laborables.',
  },
};
