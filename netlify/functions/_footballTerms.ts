/**
 * Football vocabulary for translating drills: Polish | British English | Spanish from Spain.
 * It follows the labels the libraries already show (public.dictionary_terms). "/" separates choices.
 */
const TERMS = `
strzelać, uderzać na bramkę | shoot (score only when a goal is scored) | chutar / tirar a portería (marcar only when a goal is scored)
strzelić gola | score | marcar
uderzenie z pierwszej piłki | first-time shot | remate de primeras
strzelać głową, uderzenie głową | head at goal, header (score only when a goal is scored) | rematar de cabeza, remate de cabeza
wykończenie | finishing | finalización
podanie, podać | pass | pase, pasar
podanie prostopadłe | through ball | pase al hueco
podanie przenikające, między liniami | line-breaking pass / splitting pass | pase filtrado
podanie za plecy, za linię obrony | ball in behind | pase a la espalda de la defensa
przerzut | long switch / diagonal | cambio de orientación
zmiana strony gry | switch of play | cambio de orientación
dośrodkowanie | cross | centro
wycofanie piłki spod linii końcowej | cut-back | pase atrás
zgranie | lay-off (header on: flick-on) | descarga, dejada (de cabeza: prolongación)
gra na ścianę, klepka | wall pass / one-two | pared
gra na trzeciego | third-man run | tercer hombre
z pierwszej piłki | first time | de primeras
na dwa kontakty | two-touch | a dos toques
siła podania | weight of pass | tensión del pase
przyjęcie | first touch / receiving | control
przyjęcie kierunkowe | directional first touch | control orientado
ustawienie ciała, przyjęcie bokiem | body shape, open body / side-on | perfil corporal, recibir perfilado
prowadzenie piłki | running with the ball | conducción, conducir
drybling, minięcie rywala | dribble past / take on an opponent | regate, regatear
zwód | feint | finta
gra 1 na 1 | 1v1 | 1v1 (never "1 contra 1" next to a number)
skanowanie, rozejrzenie się | scanning / check your shoulder | mirar antes de recibir, escanear
wyjście na pozycję, pokazanie się do gry | make an angle / show for the ball | ofrecerse, desmarcarse
zgubić krycie | lose the marker | desmarcarse
ruch od piłki, odejście | move away | alejarse, desmarque de ruptura
zejście po piłkę | drop to receive / come short | bajar a recibir, desmarque de apoyo
wbiegnięcie za plecy | run in behind | ruptura a la espalda
obiegnięcie | overlap (inside: underlap) | doblar por fuera (por dentro)
szerokość i głębokość | width and depth | amplitud y profundidad
linie podań | passing lanes | líneas de pase
kąt podania | passing angle | ángulo de pase
utrzymanie piłki | keep possession | mantener la posesión
budowanie akcji, wyprowadzenie | build-up / playing out from the back | salida de balón, inicio de juego
wyjście spod pressingu | play out of pressure | salir de la presión
wyjście (po odbiorze) | playing out | salida
druga piłka | second ball | segunda jugada
przewaga liczebna | overload / numerical advantage | superioridad numérica
neutralny, joker | neutral player | comodín
dziad, zawodnik w środku ronda | defender in the middle | defensor del centro
strata | losing the ball | pérdida
odbiór piłki | winning the ball | recuperación, robo
przechwyt | interception | interceptación, anticipar
doskok, doskoczyć | press the ball / close down | salto a la presión, saltar a
pressing | press | presión, presionar
kontrpressing, reakcja po stracie | counter-press | presión tras pérdida
sygnał do pressingu | pressing trigger | señal para presionar
opóźniać, kontrolować rywala | delay / jockey | temporizar
wejść na raz, rzucić się | dive in | entrar a lo loco, lanzarse
odbiór wślizgiem | slide tackle | entrada con barrida
kierować rywala na zewnątrz | show the opponent outside | orientar al rival hacia fuera
zamknąć środek | close the centre / protect the middle | cerrar el centro, cerrar por dentro
cień krycia | cover shadow | sombra de presión, tapar la línea de pase
asekuracja | cover | cobertura
krycie | marking (man / zonal) | marcaje (al hombre / en zona)
przekazać krycie | pass on the runner | cambiar la marca
podwojenie | double up | hacer un dos contra uno, ayuda
przesuwanie formacji | shifting across | basculación, bascular
formacja (linia) | line / unit | línea
odległości między formacjami | distances between the lines | distancia entre líneas
zwartość | compactness | equipo compacto, juntar líneas
wyjście linii obrony do przodu | step up / push up | adelantar la línea, achicar
cofnięcie linii | drop off | hundirse, replegar
wracać za linię piłki, za piłkę | get back behind the ball | replegar por detrás del balón (never "volver a por el balón", which means to fetch it)
powrót do obrony | recovery run | repliegue
zabezpieczenie ataku | rest defence | vigilancias
obrona wysoka, średnia, niska | high press, mid block, low block | presión alta, bloque medio, bloque bajo
przejście z ataku do obrony | attack-to-defence transition | transición ataque-defensa
kontratak | counter-attack | contraataque
aut, wrzut z autu | throw-in | saque de banda
rzut od bramki | goal kick | saque de meta
rzut rożny | corner | saque de esquina, córner
rzut wolny | free kick | falta, tiro libre
stały fragment gry | set piece | balón parado
piątka, pole bramkowe | six-yard box | área pequeña
szesnastka, pole karne | penalty area / box | área
łuk pola karnego | the D | media luna
linia boczna | touchline | banda
linia końcowa | byline / goal line | línea de fondo
środek boiska, koło środkowe | centre of the pitch, centre circle | centro del campo, círculo central
boczny sektor | wide area / wide channel | banda, zona lateral
półprzestrzeń | half-space | carril interior
tercja ataku, środkowa, obrony | attacking, middle, defensive third | tercio ofensivo, medio, defensivo
bliższy, dalszy słupek | near, far post | primer, segundo palo
bramkarz | goalkeeper | portero
stoper, środkowy obrońca | centre-back | central
boczny obrońca | full-back | lateral
wahadłowy | wing-back | carrilero
defensywny pomocnik, szóstka | holding midfielder, number 6 | mediocentro, pivote
środkowy pomocnik, ósemka | central midfielder, number 8 | interior
ofensywny pomocnik, dziesiątka | attacking midfielder, number 10 | mediapunta
skrzydłowy | winger | extremo
napastnik | striker / forward | delantero
bramka, mała bramka | goal, mini goal | portería, miniportería
pachołek, talerzyk, tyczka | cone, marker disc, pole | cono, seta, pica
manekin, drabinka, płotek | mannequin, ladder, hurdle | maniquí, escalera, valla
znacznik (koszulka) | bib | peto
gierka, mała gra | small-sided game | partido reducido
pole gry | playing area | espacio de juego
ćwiczenie | drill / practice | ejercicio, tarea
seria, powtórzenie, przerwa | set, rep, rest | serie, repetición, descanso
`.trim().split('\n').map((line) => line.split(' | '));

export function footballTerms(language: 'en' | 'es'): string {
  return TERMS.map((term) => `${term[0]} = ${term[language === 'en' ? 1 : 2]}`).join('\n');
}
