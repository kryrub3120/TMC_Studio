# Sekwencje e-maili (szkice, jeszcze niewysyłane)

Teksty gotowe na moment, gdy wybierzemy narzędzie do wysyłek zbiorczych
(`IMPLEMENTATION_PLAN.md` §10: osobny strumień `broadcast`, wypis jednym kliknięciem).
Nic tu nie jest podpięte do kodu. Maile transakcyjne 2–7 są w plikach obok i w `README.md`.

## Zasady dla wszystkich sekwencji

- **Zgoda.** Sekwencje B–E to marketing: tylko do osób z zaznaczoną zgodą na nowości
  (`subscribers.confirmed_at` albo przyszła zgoda przy koncie). Sekwencja A uczy korzystania
  z konta, ale ma link do Premium, więc też tylko ze zgodą, dopóki prawnik (C7-4) nie powie inaczej.
- **Nadawca:** `Krystian z <witryna> <support@tacticsmadeclear.store>`, odpowiedzi trafiają do Krystiana.
- **Język** z `locale` konta albo listy. Brak tłumaczenia = nie wysyłamy.
- **Stopka** jak w szablonach transakcyjnych + link wypisu (`List-Unsubscribe` i `List-Unsubscribe-Post`).
- **UTM:** `utm_source=newsletter`, `utm_medium=email`, `utm_campaign=<id sekwencji>_<nr>`, `utm_content=<lang>`.
- **Stop:** zakup Premium/Pass kończy A i D, wypis kończy wszystko, brak otwarć 3 maili z rzędu = pauza.
- Ton: krótko, po trenersku, jedno zadanie na mail, jeden przycisk. Podpis „Krystian”.

| Sekwencja | Wyzwalacz | Maile |
| --- | --- | --- |
| A. Start z darmowym kontem | pierwsze logowanie w Rondopedii albo Throwinpedii | A1 dzień 0, A2 dzień 3, A3 dzień 7, A4 dzień 14 |
| B. Lista e-booka | premiera e-booka „50 rond na cały sezon” | B1 premiera, B2 przypomnienie po 3 dniach (tylko bez zakupu) |
| C. Nowości miesiąca | pierwszy wtorek miesiąca | C1 szablon |
| D. Powrót po anulowaniu | 30 dni po końcu dostępu Premium | D1 |
| E. Próba Premium | dzień 2 próby (mail 3 przychodzi i tak 3 dni przed końcem) | E1 |

Zmienne: `{{first_name}}` (puste = bez imienia), `{{site_name}}`, `{{library_url}}`, `{{plan_url}}`,
`{{studio_url}}`, `{{premium_url}}`, `{{ebook_url}}`, `{{account_url}}`.

---

## A. Start z darmowym kontem

### A1 · dzień 0 · `start_1`

**PL**
- Temat: Twoje konto działa. Jedno ćwiczenie na najbliższy trening
- Preheader: Zapisz, wydrukuj kartę A4, gotowe.
- Treść: Cześć{{first_name}}! Konto jest gotowe i działa w Rondopedii, Throwinpedii i TMC Studio. Zacznij od jednego ćwiczenia na najbliższy trening: otwórz je, kliknij serce, żeby zapisać, i wydrukuj kartę A4. Na karcie są diagram, wskazówki i miejsce na Twoje notatki.
- Przycisk: Wybierz ćwiczenie → `{{library_url}}`

**EN**
- Subject: Your account is ready. One drill for your next session
- Preheader: Save it, print the A4 card, done.
- Body: Hi{{first_name}}! Your account is ready and works on Rondopedia, Throwinpedia and TMC Studio. Start with one drill for your next session: open it, tap the heart to save it and print the A4 card. The card has the diagram, coaching points and space for your notes.
- Button: Pick a drill → `{{library_url}}`

**ES**
- Asunto: Tu cuenta está lista. Un ejercicio para tu próxima sesión
- Preheader: Guárdalo, imprime la ficha A4 y listo.
- Cuerpo: ¡Hola{{first_name}}! Tu cuenta está lista y sirve en Rondopedia, Throwinpedia y TMC Studio. Empieza con un ejercicio para tu próxima sesión: ábrelo, pulsa el corazón para guardarlo e imprime la ficha A4. La ficha incluye el diagrama, las claves y espacio para tus notas.
- Botón: Elegir un ejercicio → `{{library_url}}`

### A2 · dzień 3 · `start_2`

**PL**
- Temat: Cały trening na jednej kartce
- Preheader: Plan z kilku ćwiczeń w 5 minut.
- Treść: Jedno ćwiczenie to dobry początek, ale trening ma kilka części. Wybierz cel, dodaj 3–4 ćwiczenia, ustaw minuty i wydrukuj plan na jednej kartce. Na darmowym koncie masz 3 plany w każdej bibliotece, więc spokojnie przygotujesz cały tydzień.
- Przycisk: Ułóż plan treningu → `{{plan_url}}`

**EN**
- Subject: A whole session on one sheet
- Preheader: A plan from a few drills in 5 minutes.
- Body: One drill is a good start, but a session has several parts. Choose a goal, add 3–4 drills, set the minutes and print the plan on one sheet. A free account holds 3 plans in each library, enough for a full week.
- Button: Build a training plan → `{{plan_url}}`

**ES**
- Asunto: Una sesión entera en una hoja
- Preheader: Un plan con varios ejercicios en 5 minutos.
- Cuerpo: Un ejercicio es un buen comienzo, pero una sesión tiene varias partes. Elige un objetivo, añade 3–4 ejercicios, fija los minutos e imprime el plan en una sola hoja. La cuenta gratuita guarda 3 planes en cada biblioteca, suficiente para toda la semana.
- Botón: Preparar un plan → `{{plan_url}}`

### A3 · dzień 7 · `start_3`

**PL**
- Temat: Dopasuj ćwiczenie do swojej drużyny
- Preheader: Otwórz je w TMC Studio i zmień, co chcesz.
- Treść: Każde ćwiczenie i każdy plan otworzysz w TMC Studio jednym przyciskiem „Otwórz w TMC Studio”. Przesuń zawodników, zmień wymiary pola, dodaj swoje warianty i pokaż drużynie animację na tablecie. Plan otwiera się jako sesja ze wszystkimi ćwiczeniami.
- Przycisk: Otwórz TMC Studio → `{{studio_url}}`

**EN**
- Subject: Make the drill fit your team
- Preheader: Open it in TMC Studio and change anything.
- Body: Every drill and plan opens in TMC Studio with one “Open in TMC Studio” button. Move players, change the pitch size, add your own variations and show the team the animation on a tablet. A plan opens as a session with every drill inside.
- Button: Open TMC Studio → `{{studio_url}}`

**ES**
- Asunto: Adapta el ejercicio a tu equipo
- Preheader: Ábrelo en TMC Studio y cambia lo que quieras.
- Cuerpo: Cada ejercicio y cada plan se abre en TMC Studio con el botón «Abrir en TMC Studio». Mueve jugadores, cambia las medidas del campo, añade tus variantes y enseña la animación al equipo en una tableta. Un plan se abre como sesión con todos los ejercicios.
- Botón: Abrir TMC Studio → `{{studio_url}}`

### A4 · dzień 14 · `start_4`

**PL**
- Temat: Co dalej, gdy darmowe ćwiczenia już znasz
- Preheader: Kolekcje z wideo i plan na cały sezon. 7 dni za darmo.
- Treść: Darmowe ćwiczenia zostają darmowe, w całości. Jeśli chcesz pójść dalej, Premium dodaje osobne kolekcje z wideo, plan na cały sezon i plany bez limitu. Pierwsze 7 dni nic nie kosztuje, a 3 dni przed płatnością dostaniesz przypomnienie. Jeśli coś Ci nie pasuje w bibliotece, po prostu odpisz.
- Przycisk: Zobacz Premium → `{{premium_url}}`

**EN**
- Subject: What next, once you know the free drills
- Preheader: Video collections and a full-season plan. 7 days free.
- Body: Free drills stay free, in full. If you want to go further, Premium adds separate video collections, a full-season plan and plans with no limit. The first 7 days cost nothing, and we remind you 3 days before the payment. If something in the library does not work for you, just reply.
- Button: See Premium → `{{premium_url}}`

**ES**
- Asunto: Qué viene después de los ejercicios gratuitos
- Preheader: Colecciones con vídeo y plan de temporada. 7 días gratis.
- Cuerpo: Los ejercicios gratuitos siguen siendo gratuitos y completos. Si quieres ir más allá, Premium añade colecciones con vídeo, un plan para toda la temporada y planes sin límite. Los primeros 7 días no cuestan nada y te avisamos 3 días antes del pago. Si algo de la biblioteca no te encaja, responde a este correo.
- Botón: Ver Premium → `{{premium_url}}`

---

## B. Lista e-booka „50 rond na cały sezon”

Data i cena do uzupełnienia w dniu premiery: `{{launch_price}}`, `{{offer_end}}` (jeśli będzie cena startowa).
Opis zawartości w B1 (zdanie 2) i przykładowe rondo w B2 to propozycje: potwierdzić, gdy będzie spis treści e-booka.

### B1 · premiera · `ebook_1`

**PL**
- Temat: Jest! 50 rond na cały sezon
- Preheader: Zapisałeś się na listę. Oto e-book.
- Treść: Dziękuję, że czekałeś. „50 rond na cały sezon” to gotowy plan: ronda ułożone od pierwszego tygodnia okresu przygotowawczego do końca rundy, z progresjami dla każdej grupy wiekowej i kartami do druku. Cena: {{launch_price}}.
- Przycisk: Zobacz e-book → `{{ebook_url}}`

**EN**
- Subject: It is here: 50 rondos for the whole season
- Preheader: You joined the list. Here is the e-book.
- Body: Thank you for waiting. “50 rondos for the whole season” is a ready plan: rondos in order from the first week of pre-season to the end of the half-season, with progressions for every age group and printable cards. Price: {{launch_price}}.
- Button: See the e-book → `{{ebook_url}}`

**ES**
- Asunto: Ya está aquí: 50 rondos para toda la temporada
- Preheader: Te apuntaste a la lista. Aquí tienes el libro.
- Cuerpo: Gracias por esperar. «50 rondos para toda la temporada» es un plan listo: rondos ordenados desde la primera semana de pretemporada hasta el final de la primera vuelta, con progresiones para cada edad y fichas para imprimir. Precio: {{launch_price}}.
- Botón: Ver el libro → `{{ebook_url}}`

### B2 · po 3 dniach, tylko bez zakupu · `ebook_2`

**PL**
- Temat: Jedno rondo z e-booka na ten tydzień
- Treść: Żebyś zobaczył, jak wygląda środek: w załączonym linku jest jedno rondo z e-booka, za darmo, z kartą do druku. Jeśli pasuje do Twojej drużyny, pozostałe 49 czeka.{{offer_end}}
- Przycisk: Pobierz przykładowe rondo → `{{ebook_url}}`

**EN**
- Subject: One rondo from the e-book for this week
- Body: So you can see what is inside: the link below has one rondo from the e-book, free, with a printable card. If it suits your team, the other 49 are waiting.{{offer_end}}
- Button: Get the sample rondo → `{{ebook_url}}`

**ES**
- Asunto: Un rondo del libro para esta semana
- Cuerpo: Para que veas cómo es por dentro: en el enlace tienes un rondo del libro, gratis, con su ficha para imprimir. Si encaja con tu equipo, los otros 49 te esperan.{{offer_end}}
- Botón: Descargar el rondo de muestra → `{{ebook_url}}`

---

## C. Nowości miesiąca · `news_<rrrr-mm>`

Szablon. Maks. 3 bloki, każdy: tytuł, 1–2 zdania, link.

**PL**
- Temat: {{month}}: {{headline}}
- Bloki: 1) Nowe ćwiczenia w bibliotece (lista 3 nazw z linkami), 2) Artykuł z bloga, 3) Jedna rzecz w TMC Studio.
- Zamknięcie: Odpisz, jakie ćwiczenie mam opisać w przyszłym miesiącu. Krystian

**EN**
- Subject: {{month}}: {{headline}}
- Blocks: 1) New drills in the library (3 names with links), 2) A blog post, 3) One thing in TMC Studio.
- Closing: Reply and tell me which drill to write up next month. Krystian

**ES**
- Asunto: {{month}}: {{headline}}
- Bloques: 1) Ejercicios nuevos en la biblioteca (3 nombres con enlace), 2) Un artículo del blog, 3) Una novedad de TMC Studio.
- Cierre: Responde y dime qué ejercicio quieres que describa el mes que viene. Krystian

---

## D. Powrót po anulowaniu · `winback_1`

Jeden mail, bez rabatu na start (decyzja o rabacie po pierwszych danych).

**PL**
- Temat: Co nowego w {{site_name}} od Twojego odejścia
- Treść: Minął miesiąc od końca Twojego Premium. Od tego czasu doszły nowe kolekcje: {{new_collections}}. Twoje zapisane ćwiczenia i plany nadal są na koncie. Jeśli wtedy czegoś brakowało, odpisz jednym zdaniem. Czytam każdą odpowiedź.
- Przycisk: Zobacz nowe kolekcje → `{{premium_url}}`

**EN**
- Subject: What is new on {{site_name}} since you left
- Body: It has been a month since your Premium ended. Since then we have added new collections: {{new_collections}}. Your saved drills and plans are still on your account. If something was missing, reply with one sentence. I read every answer.
- Button: See the new collections → `{{premium_url}}`

**ES**
- Asunto: Novedades en {{site_name}} desde que te fuiste
- Cuerpo: Ha pasado un mes desde que terminó tu Premium. Desde entonces hemos añadido colecciones nuevas: {{new_collections}}. Tus ejercicios guardados y tus planes siguen en tu cuenta. Si echaste algo en falta, responde con una frase. Leo todas las respuestas.
- Botón: Ver las colecciones nuevas → `{{premium_url}}`

---

## E. Próba Premium, dzień 2 · `trial_1`

**PL**
- Temat: 3 rzeczy, które warto sprawdzić w próbie
- Treść: Masz 7 dni, więc najlepiej wykorzystać je na boisku: 1) wybierz kolekcję Premium dla swojej grupy wiekowej, 2) obejrzyj wideo z treningu przed zajęciami, 3) ułóż plan na najbliższy tydzień. Przypomnienie o płatności przyjdzie 3 dni przed końcem próby.
- Przycisk: Otwórz kolekcje Premium → `{{library_url}}`

**EN**
- Subject: 3 things worth trying during your trial
- Body: You have 7 days, so use them on the pitch: 1) pick a Premium collection for your age group, 2) watch the training video before the session, 3) build a plan for next week. The payment reminder arrives 3 days before the trial ends.
- Button: Open Premium collections → `{{library_url}}`

**ES**
- Asunto: 3 cosas que merece la pena probar
- Cuerpo: Tienes 7 días, así que aprovéchalos en el campo: 1) elige una colección Premium para tu grupo de edad, 2) mira el vídeo de entrenamiento antes de la sesión, 3) prepara el plan de la próxima semana. El aviso de pago llega 3 días antes de que termine la prueba.
- Botón: Abrir colecciones Premium → `{{library_url}}`
