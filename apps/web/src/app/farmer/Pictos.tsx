// Picture for each checklist action, for farmers who read with difficulty. Each is a
// small drawn scene of the real thing (field, water, seedlings), not an abstract icon:
// low-literacy users read concrete sketches better than symbols (see
// docs/research/live-mode-and-assistant-2026-12.md §3). Test them with farmers before
// relying on them alone; the text stays next to every picture.
// Colours keep their data meaning: blue = water, brown = soil/dry, green = crop, red = don't.

export type Picto =
  | "transplant"
  | "bunds"
  | "spare"
  | "seedbed"
  | "prepare"
  | "checkSoon"
  | "oneShower"
  | "saveWater"
  | "nextWeek"
  | "upland"
  | "officer"
  | "deadline";

const WATER = "#0b6fa8";
const WATER_SOFT = "#dceef8";
const SOIL = "#a64b1c";
const SOIL_SOFT = "#e9d9b5";
const CROP = "#00715f";
const CROP_LIGHT = "#4fa37f";
const INK = "#1d1d1f";
const NO = "#b8322a";
const SUN = "#d99a12";

/** A clump of rice seedlings rooted at (x, y). */
const Clump = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g
    transform={`translate(${x} ${y}) scale(${s})`}
    stroke={CROP}
    strokeWidth={2.2}
    strokeLinecap="round"
    fill="none"
  >
    <path d="M0 0 C0 -6 -1 -10 -5 -14" />
    <path d="M0 0 C0 -7 0 -12 0 -17" stroke={CROP_LIGHT} />
    <path d="M0 0 C0 -6 1 -10 5 -14" />
  </g>
);

/** A wavy water line from x1 to x2. */
const Water = ({
  y,
  x1 = 8,
  x2 = 64,
}: {
  y: number;
  x1?: number;
  x2?: number;
}) => {
  let d = `M${x1} ${y}`;
  for (let x = x1; x + 8 <= x2; x += 8) d += ` q2 -3 4 0 t4 0`;
  return (
    <path
      d={d}
      stroke={WATER}
      strokeWidth={2}
      fill="none"
      strokeLinecap="round"
    />
  );
};

const Cross = ({ x, y }: { x: number; y: number }) => (
  <g stroke={NO} strokeWidth={3.2} strokeLinecap="round">
    <circle cx={x} cy={y} r={9} fill="#fff" strokeWidth={2.6} />
    <path
      d={`M${x - 4} ${y - 4} L${x + 4} ${y + 4} M${x + 4} ${y - 4} L${x - 4} ${y + 4}`}
    />
  </g>
);

const Check = ({ x, y }: { x: number; y: number }) => (
  <g>
    <circle cx={x} cy={y} r={9} fill={CROP} />
    <path
      d={`M${x - 4} ${y} l3 3 l5 -6`}
      stroke="#fff"
      strokeWidth={2.6}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </g>
);

const Calendar = ({ label, sub }: { label: string; sub?: string }) => (
  <g>
    <rect
      x={14}
      y={14}
      width={44}
      height={44}
      rx={7}
      fill="#fff"
      stroke={INK}
      strokeWidth={2.2}
    />
    <rect x={14} y={14} width={44} height={12} rx={7} fill={NO} />
    <rect x={14} y={20} width={44} height={6} fill={NO} />
    <path
      d="M24 10v8 M48 10v8"
      stroke={INK}
      strokeWidth={2.6}
      strokeLinecap="round"
    />
    <text
      x={36}
      y={sub ? 45 : 49}
      textAnchor="middle"
      fontFamily="var(--font-hanken), sans-serif"
      fontWeight={800}
      fontSize={sub ? 17 : label.length > 3 ? 15 : 20}
      fill={INK}
    >
      {label}
    </text>
    {sub && (
      <text
        x={36}
        y={54}
        textAnchor="middle"
        fontFamily="var(--font-hanken), sans-serif"
        fontWeight={600}
        fontSize={7.5}
        fill={INK}
      >
        {sub}
      </text>
    )}
  </g>
);

const SCENES: Record<Picto, React.ReactNode> = {
  // Seedlings going into a flooded field.
  transplant: (
    <>
      <rect x={6} y={40} width={60} height={22} rx={4} fill={WATER_SOFT} />
      <Water y={46} />
      <Water y={54} />
      <Clump x={20} y={52} />
      <Clump x={36} y={52} />
      <g transform="translate(52 14)">
        <path
          d="M0 26 V6"
          stroke={INK}
          strokeWidth={2.2}
          strokeLinecap="round"
        />
        <path
          d="M-5 20 L0 27 L5 20"
          stroke={INK}
          strokeWidth={2.2}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Clump x={0} y={4} s={0.75} />
      </g>
    </>
  ),
  // Earth ridges around the field keep the rain water in.
  bunds: (
    <>
      <rect x={8} y={22} width={56} height={38} rx={6} fill={SOIL_SOFT} />
      <rect x={15} y={29} width={42} height={24} rx={3} fill={WATER_SOFT} />
      <Water y={37} x1={17} x2={55} />
      <Water y={45} x1={17} x2={55} />
      <rect
        x={8}
        y={22}
        width={56}
        height={38}
        rx={6}
        fill="none"
        stroke={SOIL}
        strokeWidth={5}
      />
      <g transform="translate(50 6) rotate(30)">
        <path
          d="M0 0 V18"
          stroke={INK}
          strokeWidth={2.4}
          strokeLinecap="round"
        />
        <path d="M-5 18 h10 l-2 9 h-6 z" fill={INK} />
      </g>
    </>
  ),
  // A few extra seedlings kept back in the seedbed.
  spare: (
    <>
      <rect
        x={8}
        y={42}
        width={44}
        height={16}
        rx={4}
        fill={SOIL_SOFT}
        stroke={SOIL}
        strokeWidth={2}
      />
      <Clump x={16} y={46} s={0.8} />
      <Clump x={25} y={46} s={0.8} />
      <Clump x={34} y={46} s={0.8} />
      <Clump x={43} y={46} s={0.8} />
      <circle cx={57} cy={22} r={10} fill={CROP} />
      <path
        d="M57 16v12 M51 22h12"
        stroke="#fff"
        strokeWidth={2.8}
        strokeLinecap="round"
      />
    </>
  ),
  // Healthy green seedlings in a watered seedbed.
  seedbed: (
    <>
      <rect
        x={8}
        y={42}
        width={56}
        height={16}
        rx={4}
        fill={SOIL_SOFT}
        stroke={SOIL}
        strokeWidth={2}
      />
      {[16, 25, 34, 43, 52].map((x) => (
        <Clump key={x} x={x} y={47} />
      ))}
      <path
        d="M58 10 c-4 6 -6 9 -6 12 a6 6 0 0 0 12 0 c0 -3 -2 -6 -6 -12z"
        fill={WATER}
      />
      <Check x={16} y={18} />
    </>
  ),
  // Ploughed furrows: the field made ready.
  prepare: (
    <>
      <rect x={6} y={30} width={60} height={32} rx={4} fill={SOIL_SOFT} />
      {[36, 44, 52].map((y) => (
        <path
          key={y}
          d={`M8 ${y + 4} L64 ${y}`}
          stroke={SOIL}
          strokeWidth={2.6}
          strokeLinecap="round"
        />
      ))}
      <g
        transform="translate(18 6)"
        stroke={INK}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        <path d="M0 6 L22 16" />
        <path d="M22 16 L30 28 L36 22 Z" fill={INK} />
        <path d="M14 12 L10 24" />
      </g>
    </>
  ),
  // Phone, and come back in 3–4 days.
  checkSoon: (
    <>
      <rect
        x={8}
        y={10}
        width={28}
        height={52}
        rx={6}
        fill="#fff"
        stroke={INK}
        strokeWidth={2.4}
      />
      <rect x={13} y={17} width={18} height={32} rx={2} fill={WATER_SOFT} />
      <Clump x={22} y={43} s={0.75} />
      <circle cx={22} cy={55} r={2} fill={INK} />
      <g transform="translate(53 24)">
        <path
          d="M-8 2 a9 9 0 1 1 3 7"
          stroke={WATER}
          strokeWidth={2.6}
          fill="none"
          strokeLinecap="round"
        />
        <path
          d="M-11 -1 L-8 3 L-4 -1"
          stroke={WATER}
          strokeWidth={2.6}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <text
        x={53}
        y={54}
        textAnchor="middle"
        fontFamily="var(--font-hanken), sans-serif"
        fontWeight={800}
        fontSize={13}
        fill={INK}
      >
        3–4
      </text>
    </>
  ),
  // One shower is not the monsoon: don't plant yet.
  oneShower: (
    <>
      <path
        d="M14 30 a10 10 0 0 1 10 -12 a13 13 0 0 1 24 2 a9 9 0 0 1 4 18 h-36 a8 8 0 0 1 -2 -8z"
        fill="#cfd8de"
        stroke={INK}
        strokeWidth={2}
      />
      <path
        d="M26 44 l-3 7 M36 44 l-3 7"
        stroke={WATER}
        strokeWidth={2.6}
        strokeLinecap="round"
      />
      <rect x={8} y={56} width={40} height={8} rx={3} fill={SOIL_SOFT} />
      <Clump x={28} y={60} s={0.75} />
      <Cross x={56} y={50} />
    </>
  ),
  // Keep seed and water for later.
  saveWater: (
    <>
      {/* A tied sack of seed, a heap of grains in front, and a drop of water. */}
      <path
        d="M10 58 c-3 -14 1 -26 9 -30 h16 c8 4 12 16 9 30 z"
        fill={SOIL_SOFT}
        stroke={SOIL}
        strokeWidth={2.2}
        strokeLinejoin="round"
      />
      <path
        d="M19 28 l-4 -8 h24 l-4 8"
        fill={SOIL_SOFT}
        stroke={SOIL}
        strokeWidth={2.2}
        strokeLinejoin="round"
      />
      <path
        d="M18 28 h18"
        stroke={INK}
        strokeWidth={2.6}
        strokeLinecap="round"
      />
      {[
        [14, 62],
        [20, 63],
        [26, 62],
        [32, 63],
        [38, 62],
        [17, 58],
        [23, 58],
        [29, 58],
        [35, 58],
        [20, 54],
        [26, 54],
        [32, 54],
      ].map(([x, y]) => (
        <ellipse
          key={`${x}-${y}`}
          cx={x}
          cy={y}
          rx={2.2}
          ry={3.2}
          fill={SUN}
          stroke="#8a6100"
          strokeWidth={0.8}
          transform={`rotate(${(x as number) % 3 === 0 ? -25 : 25} ${x} ${y})`}
        />
      ))}
      <path
        d="M58 18 c-6 9 -9 13 -9 18 a9 9 0 0 0 18 0 c0 -5 -3 -9 -9 -18z"
        fill={WATER}
      />
      <path
        d="M54 38 a4 4 0 0 0 4 4"
        stroke="#fff"
        strokeWidth={2}
        fill="none"
        strokeLinecap="round"
      />
    </>
  ),
  // Look again next week.
  nextWeek: <Calendar label="+7" />,
  // Higher land dries first: cracked soil, strong sun.
  upland: (
    <>
      <path
        d="M4 62 L18 40 H54 L68 62 Z"
        fill={SOIL_SOFT}
        stroke={SOIL}
        strokeWidth={2.2}
        strokeLinejoin="round"
      />
      <path
        d="M24 48 l6 4 l-2 6 M42 46 l-4 6 l6 4 M52 54 l-5 3"
        stroke={SOIL}
        strokeWidth={1.8}
        fill="none"
        strokeLinecap="round"
      />
      <Clump x={36} y={42} s={0.7} />
      <circle cx={56} cy={18} r={7} fill={SUN} />
      <g stroke={SUN} strokeWidth={2.2} strokeLinecap="round">
        <path d="M56 5v3 M56 28v3 M43 18h3 M66 18h3 M47 9l2 2 M63 25l2 2 M47 27l2 -2 M63 11l2 -2" />
      </g>
    </>
  ),
  // Ask the agriculture officer.
  officer: (
    <>
      <circle
        cx={26}
        cy={24}
        r={9}
        fill={SOIL_SOFT}
        stroke={INK}
        strokeWidth={2.2}
      />
      <path d="M10 60 c0 -14 7 -22 16 -22 s16 8 16 22 z" fill={WATER} />
      <path
        d="M40 10 h24 a4 4 0 0 1 4 4 v14 a4 4 0 0 1 -4 4 h-14 l-6 6 v-6 h-4 a4 4 0 0 1 -4 -4 v-14 a4 4 0 0 1 4 -4z"
        fill="#fff"
        stroke={INK}
        strokeWidth={2.2}
        strokeLinejoin="round"
      />
      <text
        x={52}
        y={26}
        textAnchor="middle"
        fontFamily="var(--font-hanken), sans-serif"
        fontWeight={800}
        fontSize={13}
        fill={INK}
      >
        ?
      </text>
    </>
  ),
  // Plant before 25 July.
  deadline: <Calendar label="25/7" />,
};

/** A square picture tile for one checklist line. */
export function PictoTile({ name, size = 56 }: { name: Picto; size?: number }) {
  return (
    <svg
      viewBox="0 0 72 72"
      width={size}
      height={size}
      aria-hidden="true"
      className="shrink-0 rounded-2xl bg-ink-800"
    >
      {SCENES[name]}
    </svg>
  );
}
