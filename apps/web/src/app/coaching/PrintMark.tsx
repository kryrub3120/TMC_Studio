import { ADDRESS, FIGURE, ON_LIGHT, STROKES, WORDMARK, WORDMARK_WIDTH } from '../../stage/drawMark';

/** The mark's size in the units of the drawing below. */
const SIZE = 100;
const UNIT = (SIZE * 0.74) / 716;
const ADDRESS_LEFT = SIZE * 2.2 + WORDMARK_WIDTH * UNIT;
const WIDTH = ADDRESS_LEFT + SIZE * ADDRESS * 7.6;

/** The TMC Studio mark in the corner of every page printed with the browser. */
export function PrintMark() {
  return (
    <svg
      data-testid="print-mark"
      role="img"
      aria-label="TMC Studio, tmcstudio.app"
      viewBox={`0 ${-SIZE * 0.16} ${WIDTH} ${SIZE * FIGURE}`}
      className="fixed bottom-0 right-0 hidden h-6 bg-white p-0.5 print:block"
    >
      <g transform={`translate(0 ${-SIZE * 0.16}) scale(${(SIZE * FIGURE) / 100})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
        {STROKES.map(([, width, path], i) => (
          <path key={path} d={path} stroke={ON_LIGHT.strokes[i]} strokeWidth={width} />
        ))}
        <circle cx="63" cy="15" r="10.5" fill={ON_LIGHT.head} />
      </g>
      <path d={WORDMARK} fill={ON_LIGHT.ink} transform={`translate(${SIZE * 1.62} ${SIZE * 0.13}) scale(${UNIT}) translate(-66 708)`} />
      <text x={ADDRESS_LEFT} y={SIZE * 0.52} dominantBaseline="middle" fontSize={SIZE * ADDRESS} fontWeight="600" fill={ON_LIGHT.ink}>
        tmcstudio.app
      </text>
    </svg>
  );
}
