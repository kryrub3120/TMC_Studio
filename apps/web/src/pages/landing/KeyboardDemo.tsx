/**
 * The shortcuts of the board, to try on the page. It reads keys only while it
 * has focus, so it never takes a key from the page or from a screen reader.
 */
import { useState, type KeyboardEvent } from 'react';
import { formations } from '@tmc/presets';
import { useTranslation } from '@tmc/ui';

interface Scene {
  formation: number;
  ball: boolean;
  pass: boolean;
  run: boolean;
  zone: boolean;
}

const START: Scene = { formation: 0, ball: true, pass: false, run: false, zone: false };
const TOOLS = [
  { key: 'B', id: 'ball', label: 'landing.keys.ball', done: 'landing.keys.didBall' },
  { key: 'A', id: 'pass', label: 'landing.keys.pass', done: 'landing.keys.didPass' },
  { key: 'R', id: 'run', label: 'landing.keys.run', done: 'landing.keys.didRun' },
  { key: 'Z', id: 'zone', label: 'landing.keys.zone', done: 'landing.keys.didZone' },
] as const;

const LINE = { fill: 'none', stroke: 'rgba(255,255,255,0.6)', strokeWidth: 2.5 } as const;
const WIDTH = 1050;
const HEIGHT = 680;
/** The team fills the pitch, so it stays readable on a phone. */
const place = ({ x, y }: { x: number; y: number }) => ({ x: 20 + x * 18.5, y: y * 6.8 });

function Arrow({ from, to, dashed, color }: { from: { x: number; y: number }; to: { x: number; y: number }; dashed?: boolean; color: string }) {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const start = { x: from.x + Math.cos(angle) * 34, y: from.y + Math.sin(angle) * 34 };
  const side = (turn: number) => `${to.x - 24 * Math.cos(angle + turn)},${to.y - 24 * Math.sin(angle + turn)}`;
  return (
    <g>
      <line x1={start.x} y1={start.y} x2={to.x - Math.cos(angle) * 16} y2={to.y - Math.sin(angle) * 16} stroke={color} strokeWidth={6} strokeDasharray={dashed ? '16 9' : undefined} />
      <polygon points={`${to.x},${to.y} ${side(0.45)} ${side(-0.45)}`} fill={color} />
    </g>
  );
}

export function KeyboardDemo() {
  const { t } = useTranslation();
  const [history, setHistory] = useState<Scene[]>([START]);
  const [message, setMessage] = useState('');
  const [last, setLast] = useState('1');
  const scene = history[history.length - 1];
  const formation = formations[scene.formation];
  const at = (number: number) => place(formation.positions.find((p) => p.defaultNumber === number)!);

  const press = (key: string): boolean => {
    const name = key.toUpperCase();
    const index = Number(key) - 1;
    const tool = TOOLS.find((item) => item.key === name);
    if (Number.isInteger(index) && formations[index]) {
      setHistory((all) => [...all.slice(-20), { ...all[all.length - 1], formation: index }]);
      setMessage(t('landing.keys.didFormation', { name: formations[index].shortName }));
    } else if (tool) {
      if (!scene[tool.id]) setHistory((all) => [...all.slice(-20), { ...all[all.length - 1], [tool.id]: true }]);
      setMessage(t(tool.done));
    } else if (name === 'UNDO') {
      setHistory((all) => (all.length > 1 ? all.slice(0, -1) : all));
      setMessage(t('landing.keys.didUndo'));
    } else return false;
    setLast(name);
    return true;
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const command = event.metaKey || event.ctrlKey;
    if (event.altKey || (command && event.key.toLowerCase() !== 'z')) return;
    if (press(command ? 'undo' : event.key)) event.preventDefault();
  };

  const key = (name: string, cap: string, label: string) => (
    <button
      key={name}
      type="button"
      onClick={() => press(name)}
      className={`flex min-h-12 items-center gap-2.5 rounded-lg border px-2.5 text-left text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${last === name ? 'border-accent text-text' : 'border-border text-muted hover:text-text'}`}
    >
      <kbd className={`inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 font-mono text-sm font-semibold ${last === name ? 'bg-accent text-bg' : 'bg-surface2 text-text'}`}>{cap}</kbd>
      {label}
    </button>
  );

  const nine = at(9);
  const passer = at(6);
  const runner = at(7);
  return (
    <div className="mt-10 grid items-start gap-6 lg:grid-cols-[1.75fr_1fr]" onKeyDown={onKeyDown} data-testid="keyboard-demo" data-formation={formation.id}>
      <div
        tabIndex={0}
        role="group"
        aria-label={t('landing.keys.boardLabel')}
        className="relative cursor-pointer overflow-hidden rounded-xl focus:outline focus:outline-[3px] focus:outline-offset-4 focus:outline-accent"
      >
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="block h-auto w-full" aria-hidden="true">
          <rect width={WIDTH} height={HEIGHT} fill="#2c8a3d" />
          {[1, 3, 5, 7].map((i) => <rect key={i} x={(i * WIDTH) / 8} width={WIDTH / 8} height={HEIGHT} fill="#2f9342" />)}
          <path d="M30 30H1080M30 30V650H1080M30 135H330V545H30M30 240H130V440H30M330 265A110 110 0 0 1 330 415" {...LINE} />
          <circle cx={WIDTH - 20} cy={340} r={150} {...LINE} />
          {scene.zone && <rect x={nine.x - 100} y={nine.y - 95} width={250} height={190} rx={4} fill="#facc15" fillOpacity={0.28} stroke="#facc15" strokeWidth={3} />}
          {scene.pass && <Arrow from={passer} to={{ x: nine.x - 32, y: nine.y + (passer.y - nine.y) * 0.08 }} color="#1a1a1a" />}
          {scene.run && <Arrow from={runner} to={{ x: Math.min(WIDTH - 20, runner.x + 190), y: runner.y - 90 }} dashed color="#f97316" />}
          {formation.positions.map((position) => {
            const { x, y } = place(position);
            const keeper = position.role === 'GK';
            return (
              <g key={position.defaultNumber} className="tmc-demo-player" style={{ transform: `translate(${x}px, ${y}px)` }}>
                <circle r={26} fill={keeper ? '#fbbf24' : '#ef4444'} stroke="#fff" strokeWidth={3} />
                <text y={8} textAnchor="middle" fontSize={23} fontWeight={700} fill={keeper ? '#101d26' : '#fff'}>{position.defaultNumber}</text>
              </g>
            );
          })}
          {scene.ball && (
            <g className="tmc-demo-player" style={{ transform: `translate(${passer.x + 26}px, ${passer.y + 18}px)` }}>
              <circle r={11} fill="#fff" stroke="#101d26" strokeWidth={2.5} />
            </g>
          )}
        </svg>
        <p role="status" className="absolute bottom-3 left-3 rounded-lg bg-black/75 px-3 py-2 text-sm font-semibold text-white empty:hidden">{message}</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {formations.slice(0, 6).map((item, i) => key(String(i + 1), String(i + 1), item.shortName))}
        {TOOLS.map((tool) => key(tool.key, tool.key, t(tool.label)))}
        {key('UNDO', '⌘Z', t('landing.keys.undo'))}
      </div>
    </div>
  );
}
