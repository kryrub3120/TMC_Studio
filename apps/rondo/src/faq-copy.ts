import type { FaqCopy, SiteLanguage } from '@tmc/site-kit';

/** FAQ page of Rondopedia (`/faq/`). Answers must stay true to the product: check them when a rule changes. */
export const rondoFaq: Record<SiteLanguage, FaqCopy> = {
  en: {
    metaTitle: 'Rondopedia FAQ: free rondos, A4 cards, plans and Premium',
    metaDescription:
      'Answers for coaches: what is free, how to print a rondo card, how training plans and TMC Studio work, what Premium adds and how to cancel.',
    navLabel: 'Questions and answers',
    title: 'Questions and answers',
    body: 'Everything about using Rondopedia in your sessions: the library, your free account, Premium and your data.',
    sections: [
      {
        title: 'Rondos and the library',
        items: [
          {
            question: 'Are the rondos really free?',
            answer:
              'Yes. Every free rondo is complete and open without signing in: description, diagram, progressions, coaching points and common mistakes. Premium is a separate set of collections, never a cut-down free rondo.',
          },
          {
            question: 'How do I find a rondo for my group?',
            answer:
              'Filter the library by number of players, age group and the skill you want to train, or search by name. Each card shows the players, the space and the main goal before you open it.',
          },
          {
            question: 'Who writes the rondos?',
            answer:
              'Krystian Rubajczyk, a UEFA A coach, analyst and PhD in physical culture sciences, who runs these drills with academy and senior teams. Every rondo is described the way it is coached on the pitch.',
          },
          {
            question: 'Can I use the rondos with my team or in a coaching course?',
            answer:
              'Yes, use them in your sessions and share the link to the page with other coaches. Do not republish the descriptions or diagrams on other websites or in paid materials without our consent.',
          },
          {
            question: 'I found a mistake or have an idea for a rondo. Where do I send it?',
            answer: 'Write to us. Every message is read, and corrections usually go live within a few days.',
          },
        ],
      },
      {
        title: 'Free account, A4 cards and plans',
        items: [
          {
            question: 'Why create a free account?',
            answer:
              'To save rondos, print A4 cards and build training plans. You can browse and use every free rondo without an account.',
          },
          {
            question: 'How do I sign in? Is there a password?',
            answer:
              'There is no password. Sign in with Google or enter your e-mail address and click the link we send you. The link works once, for one hour.',
          },
          {
            question: 'How do I print a rondo card?',
            answer:
              'Open the rondo and choose Print. Pick Color or Economy, then print or download the PDF. The card has the diagram, coaching points, progressions, space for notes and a QR code back to the page.',
          },
          {
            question: 'How do training plans work?',
            answer:
              'Put several rondos in order, set the time for each and print the whole plan on one sheet. You can also open the plan in TMC Studio to adjust the diagrams. A free account holds 3 plans in this library; Premium has no limit.',
          },
          {
            question: 'Does it work on a phone or tablet?',
            answer:
              'Yes. The library, the rondo pages and plans work on phones and tablets, so you can check a drill on the pitch. Printing is easiest from a computer.',
          },
        ],
      },
      {
        title: 'Premium and payments',
        items: [
          {
            question: 'What does Rondopedia Premium add?',
            answer:
              'Premium collections with training video, season-long rondo plans with age progressions and training plans with no limit. Prices are on the Premium page.',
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
              'Open your account page and choose Manage in Stripe next to the subscription. After cancelling you keep Premium until the end of the paid period, and we confirm the date by e-mail. Your saved rondos and plans stay on the account.',
          },
          {
            question: 'Can I get a refund?',
            answer:
              'Write to support with the e-mail address of your account. Refund requests are handled individually; the details are in the Refunds document.',
          },
          {
            question: 'What is the difference between Premium, the Pass and TMC Studio Pro?',
            answer:
              'Rondopedia Premium unlocks this library only. The Tactics Made Clear Pass includes Rondopedia Premium, Throwinpedia Premium, Defensopedia Premium and TMC Studio Pro in one subscription. TMC Studio Pro alone does not unlock the libraries.',
          },
        ],
      },
      {
        title: 'Account and data',
        items: [
          {
            question: 'Is it the same account as TMC Studio and Throwinpedia?',
            answer:
              'Yes. One Tactics Made Clear account works on Rondopedia, Throwinpedia, Defensopedia and TMC Studio. You sign in separately on each site, but it is the same account and the same subscriptions.',
          },
          {
            question: 'How do I download or delete my data?',
            answer:
              'Your account page lets you download a copy of your data and delete the account. Deleting removes it from all TMC tools and cancels your subscriptions. Invoices are kept for the period required by law.',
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
    metaTitle: 'Rondopedia: pytania i odpowiedzi o rondach, kartach A4 i Premium',
    metaDescription:
      'Odpowiedzi dla trenerów: co jest za darmo, jak wydrukować kartę ronda, jak działają plany treningu i TMC Studio, co daje Premium i jak je anulować.',
    navLabel: 'Pytania i odpowiedzi',
    title: 'Pytania i odpowiedzi',
    body: 'Wszystko o pracy z Rondopedią na treningu: biblioteka, darmowe konto, Premium i Twoje dane.',
    sections: [
      {
        title: 'Ronda i biblioteka',
        items: [
          {
            question: 'Czy ronda są naprawdę za darmo?',
            answer:
              'Tak. Każde darmowe rondo jest dostępne w całości i bez logowania: opis, diagram, progresje, wskazówki trenerskie i typowe błędy. Premium to osobne kolekcje, nigdy okrojone darmowe rondo.',
          },
          {
            question: 'Jak znaleźć rondo dla mojej grupy?',
            answer:
              'Filtruj bibliotekę według liczby zawodników, wieku i umiejętności, którą chcesz trenować, albo wyszukaj po nazwie. Każda karta pokazuje liczbę zawodników, przestrzeń i główny cel, zanim ją otworzysz.',
          },
          {
            question: 'Kto opisuje ronda?',
            answer:
              'Krystian Rubajczyk, trener z licencją UEFA A, analityk i doktor nauk o kulturze fizycznej, który prowadzi te ćwiczenia z drużynami akademii i seniorów. Każde rondo jest opisane tak, jak prowadzi się je na boisku.',
          },
          {
            question: 'Czy mogę używać rond z drużyną albo na kursie trenerskim?',
            answer:
              'Tak, używaj ich na treningach i podsyłaj innym trenerom link do strony. Nie publikuj opisów ani diagramów na innych stronach ani w płatnych materiałach bez naszej zgody.',
          },
          {
            question: 'Znalazłem błąd albo mam pomysł na rondo. Gdzie to zgłosić?',
            answer: 'Napisz do nas. Czytamy każdą wiadomość, a poprawki zwykle pojawiają się w ciągu kilku dni.',
          },
        ],
      },
      {
        title: 'Darmowe konto, karty A4 i plany',
        items: [
          {
            question: 'Po co zakładać darmowe konto?',
            answer:
              'Żeby zapisywać ronda, drukować karty A4 i układać plany treningu. Przeglądać i używać wszystkich darmowych rond możesz bez konta.',
          },
          {
            question: 'Jak się zalogować? Czy jest hasło?',
            answer:
              'Hasła nie ma. Zaloguj się przez Google albo wpisz adres e-mail i kliknij link, który wyślemy. Link działa raz, przez godzinę.',
          },
          {
            question: 'Jak wydrukować kartę ronda?',
            answer:
              'Otwórz rondo i wybierz Drukuj. Wybierz tryb Kolor albo Oszczędny, a potem wydrukuj albo pobierz PDF. Na karcie są diagram, wskazówki, progresje, miejsce na notatki i kod QR do strony ćwiczenia.',
          },
          {
            question: 'Jak działają plany treningu?',
            answer:
              'Ułóż kilka rond w kolejności, ustaw czas każdego i wydrukuj cały plan na jednej kartce. Plan możesz też otworzyć w TMC Studio i dopasować diagramy. Darmowe konto mieści 3 plany w tej bibliotece, Premium nie ma limitu.',
          },
          {
            question: 'Czy to działa na telefonie i tablecie?',
            answer:
              'Tak. Biblioteka, strony rond i plany działają na telefonie i tablecie, więc sprawdzisz ćwiczenie na boisku. Drukować najwygodniej z komputera.',
          },
        ],
      },
      {
        title: 'Premium i płatności',
        items: [
          {
            question: 'Co daje Rondopedia Premium?',
            answer:
              'Kolekcje Premium z wideo z treningu, plany rond na cały sezon z progresjami wiekowymi i plany treningu bez limitu. Ceny są na stronie Premium.',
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
              'Wejdź na stronę konta i przy subskrypcji wybierz Zarządzaj w Stripe. Po anulowaniu Premium działa do końca opłaconego okresu, a datę potwierdzimy e-mailem. Zapisane ronda i plany zostają na koncie.',
          },
          {
            question: 'Czy mogę dostać zwrot pieniędzy?',
            answer:
              'Napisz do nas z adresu e-mail, na który masz konto. Prośby o zwrot rozpatrujemy indywidualnie, szczegóły są w dokumencie Zwroty.',
          },
          {
            question: 'Czym różnią się Premium, Pass i TMC Studio Pro?',
            answer:
              'Rondopedia Premium odblokowuje tylko tę bibliotekę. Tactics Made Clear Pass obejmuje Rondopedię Premium, Throwinpedię Premium, Defensopedię Premium i TMC Studio Pro w jednej subskrypcji. Samo TMC Studio Pro nie odblokowuje bibliotek.',
          },
        ],
      },
      {
        title: 'Konto i dane',
        items: [
          {
            question: 'Czy to to samo konto co w TMC Studio i Throwinpedii?',
            answer:
              'Tak. Jedno konto Tactics Made Clear działa w Rondopedii, Throwinpedii, Defensopedii i TMC Studio. Na każdej stronie logujesz się osobno, ale to to samo konto i te same subskrypcje.',
          },
          {
            question: 'Jak pobrać albo usunąć swoje dane?',
            answer:
              'Na stronie konta pobierzesz kopię swoich danych i usuniesz konto. Usunięcie kasuje je we wszystkich narzędziach TMC i anuluje subskrypcje. Faktury przechowujemy przez okres wymagany prawem.',
          },
          {
            question: 'Jakie dane zbieracie?',
            answer:
              'Adres e-mail, zapisane ćwiczenia i ułożone plany, a dane płatności obsługuje Stripe. Nie sprzedajemy danych. Pełna lista jest w Polityce prywatności.',
          },
        ],
      },
    ],
    contactTitle: 'Nie ma tu odpowiedzi?',
    contactBody: 'Napisz na {email}. Krystian czyta każdą wiadomość i zwykle odpowiada w ciągu dwóch dni roboczych.',
  },
  es: {
    metaTitle: 'Preguntas frecuentes de Rondopedia: rondos gratis, fichas A4 y Premium',
    metaDescription:
      'Respuestas para entrenadores: qué es gratis, cómo imprimir la ficha de un rondo, cómo funcionan los planes y TMC Studio, qué añade Premium y cómo cancelar.',
    navLabel: 'Preguntas frecuentes',
    title: 'Preguntas frecuentes',
    body: 'Todo sobre cómo usar Rondopedia en tus entrenamientos: la biblioteca, la cuenta gratuita, Premium y tus datos.',
    sections: [
      {
        title: 'Rondos y biblioteca',
        items: [
          {
            question: '¿Los rondos son gratis de verdad?',
            answer:
              'Sí. Cada rondo gratuito está completo y abierto sin iniciar sesión: descripción, diagrama, progresiones, claves para el entrenador y errores habituales. Premium es un conjunto aparte de colecciones, nunca un rondo gratuito recortado.',
          },
          {
            question: '¿Cómo encuentro un rondo para mi grupo?',
            answer:
              'Filtra la biblioteca por número de jugadores, edad y la habilidad que quieres entrenar, o busca por nombre. Cada ficha muestra los jugadores, el espacio y el objetivo principal antes de abrirla.',
          },
          {
            question: '¿Quién escribe los rondos?',
            answer:
              'Krystian Rubajczyk, entrenador con licencia UEFA A, analista y doctor en ciencias de la actividad física, que dirige estos ejercicios con equipos de cantera y sénior. Cada rondo está descrito como se entrena en el campo.',
          },
          {
            question: '¿Puedo usar los rondos con mi equipo o en un curso de entrenadores?',
            answer:
              'Sí, úsalos en tus sesiones y comparte el enlace de la página con otros entrenadores. No publiques las descripciones ni los diagramas en otras webs ni en materiales de pago sin nuestro permiso.',
          },
          {
            question: 'He encontrado un error o tengo una idea de rondo. ¿Dónde lo envío?',
            answer: 'Escríbenos. Leemos todos los mensajes y las correcciones suelen publicarse en pocos días.',
          },
        ],
      },
      {
        title: 'Cuenta gratuita, fichas A4 y planes',
        items: [
          {
            question: '¿Para qué crear una cuenta gratuita?',
            answer:
              'Para guardar rondos, imprimir fichas A4 y preparar planes de entrenamiento. Puedes consultar y usar todos los rondos gratuitos sin cuenta.',
          },
          {
            question: '¿Cómo inicio sesión? ¿Hay contraseña?',
            answer:
              'No hay contraseña. Entra con Google o escribe tu correo y haz clic en el enlace que te enviamos. El enlace sirve una vez, durante una hora.',
          },
          {
            question: '¿Cómo imprimo la ficha de un rondo?',
            answer:
              'Abre el rondo y elige Imprimir. Elige Color o Económico y después imprime o descarga el PDF. La ficha incluye el diagrama, las claves, las progresiones, espacio para notas y un código QR a la página.',
          },
          {
            question: '¿Cómo funcionan los planes de entrenamiento?',
            answer:
              'Ordena varios rondos, fija el tiempo de cada uno e imprime el plan completo en una sola hoja. También puedes abrir el plan en TMC Studio para ajustar los diagramas. La cuenta gratuita guarda 3 planes en esta biblioteca; Premium no tiene límite.',
          },
          {
            question: '¿Funciona en el móvil y la tableta?',
            answer:
              'Sí. La biblioteca, las páginas de los rondos y los planes funcionan en móvil y tableta, así que puedes consultar un ejercicio en el campo. Para imprimir, mejor desde un ordenador.',
          },
        ],
      },
      {
        title: 'Premium y pagos',
        items: [
          {
            question: '¿Qué añade Rondopedia Premium?',
            answer:
              'Colecciones Premium con vídeo de entrenamiento, planes de rondos para toda la temporada con progresiones por edad y planes de entrenamiento sin límite. Los precios están en la página Premium.',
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
              'Abre la página de tu cuenta y elige Gestionar en Stripe junto a la suscripción. Tras cancelar mantienes Premium hasta el final del periodo pagado y te confirmamos la fecha por correo. Tus rondos guardados y tus planes se quedan en la cuenta.',
          },
          {
            question: '¿Puedo pedir un reembolso?',
            answer:
              'Escríbenos desde el correo de tu cuenta. Las solicitudes de reembolso se estudian caso por caso; los detalles están en el documento de Reembolsos.',
          },
          {
            question: '¿Qué diferencia hay entre Premium, el Pass y TMC Studio Pro?',
            answer:
              'Rondopedia Premium desbloquea solo esta biblioteca. Tactics Made Clear Pass incluye Rondopedia Premium, Throwinpedia Premium, Defensopedia Premium y TMC Studio Pro en una sola suscripción. TMC Studio Pro por sí solo no desbloquea las bibliotecas.',
          },
        ],
      },
      {
        title: 'Cuenta y datos',
        items: [
          {
            question: '¿Es la misma cuenta que en TMC Studio y Throwinpedia?',
            answer:
              'Sí. Una cuenta de Tactics Made Clear sirve para Rondopedia, Throwinpedia, Defensopedia y TMC Studio. Inicias sesión en cada sitio por separado, pero es la misma cuenta y las mismas suscripciones.',
          },
          {
            question: '¿Cómo descargo o elimino mis datos?',
            answer:
              'Desde la página de tu cuenta puedes descargar una copia de tus datos y eliminar la cuenta. Al eliminarla se borra en todas las herramientas TMC y se cancelan tus suscripciones. Las facturas se conservan durante el plazo que exige la ley.',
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
