import type { DefencePhase, SiteLanguage } from '@tmc/site-kit';

/**
 * The ten sections in the order of the `defence_phase` dictionary: from the opponent's goal kick
 * down to our own box, then the transition and the roles.
 */
export const fieldPhases = ['goal_kick', 'high', 'middle_to_high', 'middle', 'low_to_middle', 'low', 'box'] as const satisfies readonly DefencePhase[];
export const rolePhases = ['transition', 'individual', 'goalkeeper'] as const satisfies readonly DefencePhase[];
export const phases: readonly DefencePhase[] = [...fieldPhases, ...rolePhases];

interface PhaseText {
  name: string;
  /** Page title. */
  title: string;
  /** One line on the section card. */
  short: string;
  /** Page introduction and meta description. */
  intro: string;
}

export const phaseCopy: Record<SiteLanguage, Record<DefencePhase, PhaseText>> = {
  en: {
    goal_kick: {
      name: 'Opponent’s goal kick', title: 'Defending the opponent’s goal kick',
      short: 'Set up before the ball is in play, like a set piece.',
      intro: 'The opponent restarts from a goal kick and you have time to set up. Treat it like a set piece: who presses first, which side you leave open and who covers the long ball.',
    },
    high: {
      name: 'High press', title: 'High press',
      short: 'Win the ball close to the opponent’s goal.',
      intro: 'Defending in the opponent’s third: the first presser, the direction of the press and the line behind it, so that one pass does not take out half of the team.',
    },
    middle_to_high: {
      name: 'Mid block to high press', title: 'From the mid block to the high press',
      short: 'The moment when the whole team jumps higher.',
      intro: 'When to leave the mid block and jump to the high press: the trigger, the first runner and the back line that moves up together with the ball.',
    },
    middle: {
      name: 'Mid block', title: 'Mid block',
      short: 'A compact team around the halfway line.',
      intro: 'A compact block around the halfway line: distances between the lines, closing the centre and guiding the opponent towards the touchline.',
    },
    low_to_middle: {
      name: 'Low block to mid block', title: 'From the low block to the mid block',
      short: 'Leave your own third when the opponent plays back.',
      intro: 'How to leave the low block: the back pass as a trigger, pushing the line up together and pressure on the player who receives.',
    },
    low: {
      name: 'Low block', title: 'Low block',
      short: 'Protect the space in front of your own box.',
      intro: 'Defending close to your own box: a narrow block, pressure on the ball in front of the back line and patience until the right moment to win it.',
    },
    box: {
      name: 'Defending the box', title: 'Defending the box',
      short: 'Crosses, cut-backs and blocked shots.',
      intro: 'The last metres in front of goal: marking on crosses, protecting the cut-back, blocking shots and reacting to the second ball.',
    },
    transition: {
      name: 'Attack to defence', title: 'From attack to defence: the funnel',
      short: 'The first seconds after losing the ball.',
      intro: 'The ball is lost and the team is spread out. The nearest player slows the attack down, the others run back towards the centre and close the funnel in front of goal.',
    },
    individual: {
      name: 'Individual defending', title: 'Individual defending',
      short: '1v1, body position, cover and tackling.',
      intro: 'What every player needs before the team can defend together: the approach to the ball, body position, 1v1 and covering a teammate.',
    },
    goalkeeper: {
      name: 'Goalkeeper’s role', title: 'The goalkeeper’s role in defending',
      short: 'Space behind the line, calls and crosses.',
      intro: 'The goalkeeper as part of the defence: the starting position behind the line, clear calls for the defenders and decisions on crosses and through balls.',
    },
  },
  pl: {
    goal_kick: {
      name: 'Rzut od bramki rywala', title: 'Obrona przy rzucie od bramki rywala',
      short: 'Ustawiasz drużynę przed wznowieniem, jak przy stałym fragmencie.',
      intro: 'Rywal otwiera grę od bramki, a Ty masz czas się ustawić. Potraktuj to jak stały fragment: kto rusza pierwszy, którą stronę zostawiasz otwartą i kto zabezpiecza długą piłkę.',
    },
    high: {
      name: 'Obrona wysoka', title: 'Obrona wysoka',
      short: 'Odbiór blisko bramki rywala.',
      intro: 'Obrona w tercji rywala: pierwszy naciskający, kierunek pressingu i linia za jego plecami, tak żeby jedno podanie nie wyłączyło połowy drużyny.',
    },
    middle_to_high: {
      name: 'Skok ze średniej do wysokiej', title: 'Skok ze średniej do wysokiej',
      short: 'Moment, w którym cała drużyna rusza wyżej.',
      intro: 'Kiedy wyjść z obrony średniej i skoczyć do wysokiej: sygnał, pierwszy zawodnik i linia obrony, która podchodzi razem z piłką.',
    },
    middle: {
      name: 'Obrona średnia', title: 'Obrona średnia',
      short: 'Zwarta drużyna w okolicy środka boiska.',
      intro: 'Zwarty blok w okolicy linii środkowej: odległości między formacjami, zamknięty środek i kierowanie rywala do linii bocznej.',
    },
    low_to_middle: {
      name: 'Skok z niskiej do średniej', title: 'Skok z niskiej do średniej',
      short: 'Wyjście spod własnej bramki, gdy rywal gra do tyłu.',
      intro: 'Jak wyjść z obrony niskiej: podanie do tyłu jako sygnał, wspólne podejście linii i nacisk na zawodnika, który przyjmuje piłkę.',
    },
    low: {
      name: 'Obrona niska', title: 'Obrona niska',
      short: 'Ochrona przestrzeni przed własnym polem karnym.',
      intro: 'Obrona blisko własnego pola karnego: wąski blok, nacisk na piłkę przed linią obrony i cierpliwość do dobrego momentu na odbiór.',
    },
    box: {
      name: 'Obrona pola karnego', title: 'Obrona pola karnego',
      short: 'Dośrodkowania, wycofania i blokowanie strzałów.',
      intro: 'Ostatnie metry przed bramką: krycie przy dośrodkowaniu, zabezpieczenie wycofania, blokowanie strzałów i reakcja na drugą piłkę.',
    },
    transition: {
      name: 'Przejście z ataku do obrony', title: 'Przejście z ataku do obrony: lejek',
      short: 'Pierwsze sekundy po stracie piłki.',
      intro: 'Strata, a drużyna jest rozciągnięta. Najbliższy zawodnik opóźnia atak, pozostali wracają do środka i zamykają lejek przed bramką.',
    },
    individual: {
      name: 'Zachowania indywidualne', title: 'Indywidualne zachowania w obronie',
      short: '1v1, ustawienie ciała, asekuracja i odbiór.',
      intro: 'To, co musi umieć każdy, zanim drużyna będzie bronić razem: dojście do piłki, ustawienie ciała, gra 1v1 i asekuracja partnera.',
    },
    goalkeeper: {
      name: 'Rola bramkarza', title: 'Rola bramkarza w bronieniu',
      short: 'Przestrzeń za linią, komunikaty i dośrodkowania.',
      intro: 'Bramkarz jako część obrony: pozycja wyjściowa za linią, krótkie komunikaty do obrońców i decyzje przy dośrodkowaniach oraz podaniach za plecy.',
    },
  },
  es: {
    goal_kick: {
      name: 'Saque de meta rival', title: 'Defender el saque de meta rival',
      short: 'Colocas al equipo antes del saque, como en un balón parado.',
      intro: 'El rival saca de puerta y tienes tiempo para colocarte. Trátalo como un balón parado: quién salta primero, qué lado dejas abierto y quién protege el balón largo.',
    },
    high: {
      name: 'Presión alta', title: 'Presión alta',
      short: 'Robar cerca de la portería rival.',
      intro: 'Defender en el tercio rival: el primer jugador que presiona, la dirección de la presión y la línea que lo respalda, para que un solo pase no elimine a medio equipo.',
    },
    middle_to_high: {
      name: 'Salto de media a alta', title: 'Del bloque medio a la presión alta',
      short: 'El momento en que todo el equipo salta hacia arriba.',
      intro: 'Cuándo salir del bloque medio y saltar a la presión alta: la señal, el primer jugador y la línea defensiva que avanza a la vez que el balón.',
    },
    middle: {
      name: 'Bloque medio', title: 'Bloque medio',
      short: 'Un equipo compacto alrededor del medio campo.',
      intro: 'Un bloque compacto alrededor de la línea de medio campo: distancias entre líneas, el centro cerrado y el rival orientado hacia la banda.',
    },
    low_to_middle: {
      name: 'Salto de baja a media', title: 'Del bloque bajo al bloque medio',
      short: 'Salir de tu tercio cuando el rival juega hacia atrás.',
      intro: 'Cómo salir del bloque bajo: el pase atrás como señal, la línea que avanza junta y la presión sobre el jugador que recibe.',
    },
    low: {
      name: 'Bloque bajo', title: 'Bloque bajo',
      short: 'Proteger el espacio delante de tu área.',
      intro: 'Defender cerca de tu área: un bloque estrecho, presión sobre el balón delante de la línea defensiva y paciencia hasta el momento de robar.',
    },
    box: {
      name: 'Defensa del área', title: 'Defensa del área',
      short: 'Centros, pases atrás y tiros bloqueados.',
      intro: 'Los últimos metros antes de la portería: marcas en los centros, protección del pase atrás, bloqueo de tiros y reacción a la segunda jugada.',
    },
    transition: {
      name: 'Transición a defensa', title: 'De ataque a defensa: el embudo',
      short: 'Los primeros segundos tras perder el balón.',
      intro: 'Pierdes el balón y el equipo está abierto. El jugador más cercano retrasa el ataque, los demás vuelven hacia el centro y cierran el embudo delante de la portería.',
    },
    individual: {
      name: 'Defensa individual', title: 'Conceptos individuales en defensa',
      short: '1v1, posición del cuerpo, cobertura y entrada.',
      intro: 'Lo que cada jugador necesita antes de defender en equipo: la aproximación al balón, la posición del cuerpo, el 1v1 y la cobertura al compañero.',
    },
    goalkeeper: {
      name: 'Papel del portero', title: 'El papel del portero en la defensa',
      short: 'Espacio a la espalda, avisos y centros.',
      intro: 'El portero como parte de la defensa: la posición inicial detrás de la línea, avisos claros a los defensas y decisiones en centros y pases al espacio.',
    },
  },
};
