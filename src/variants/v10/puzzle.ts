/**
 * The geometry of variant 10's puzzle: four interlocking pieces as SVG clip paths in objectBoundingBox units.
 *
 * - board: a 2×2 board (md and up) in a 1200×800 frame. Each piece's box is its quadrant plus the tabs it pushes into
 *   its neighbors, so the CSS positions the boxes as percentages of the board and the clip paths cut the shapes.
 * - stack: on phones, four cards in one column, each pushing a tab down into the blank of the card below.
 *
 * Neighboring edges trace the same knob (the template is symmetric), so the shapes tile without gaps or overlap.
 */

type Point = readonly [number, number];

/** A knob in template units: a 32-wide base on the edge, a 14-wide neck and a dome 26.5 units out. */
const KNOB: readonly (readonly [Point, Point, Point])[] = [
  [[-9, 0], [-5, 2], [-7, 8]],
  [[-9, 13], [-15, 15], [-13, 22]],
  [[-11, 28], [11, 28], [13, 22]],
  [[15, 15], [9, 13], [7, 8]],
  [[5, 2], [9, 0], [16, 0]],
];
const KNOB_START: Point = [-16, 0];
/** How far a knob reaches, in template units. */
export const KNOB_DEPTH = 26.5;

/** +1: a tab out of the piece; -1: a blank into it; 0: a straight edge. */
type Knob = -1 | 0 | 1;

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Path commands in board units; `fmt` maps them into a piece's box. */
type Cmd = { op: "M" | "L"; p: Point } | { op: "C"; p: [Point, Point, Point] } | { op: "Q"; p: [Point, Point] } | { op: "Z" };

/** An edge from `from` to `to` (the pen is at `from`), clockwise, with a knob of `scale` at its middle. */
function edge(from: Point, to: Point, knob: Knob, scale: number): Cmd[] {
  if (knob === 0) return [{ op: "L", p: to }];
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const d: Point = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
  // Clockwise on screen (y down), the outward normal of direction (dx, dy) is (dy, -dx).
  const n: Point = [d[1], -d[0]];
  const mid: Point = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
  const at = ([u, v]: Point): Point => [mid[0] + d[0] * u * scale + n[0] * v * scale * knob, mid[1] + d[1] * u * scale + n[1] * v * scale * knob];
  return [
    { op: "L", p: at(KNOB_START) },
    ...KNOB.map(([a, b, c]): Cmd => ({ op: "C", p: [at(a), at(b), at(c)] })),
    { op: "L", p: to },
  ];
}

/** A clockwise piece from its four corners (top-left, top-right, bottom-right, bottom-left), edge knobs and corner radii. */
function piece(
  [tl, tr, br, bl]: readonly [Point, Point, Point, Point],
  knobs: { top: Knob; right: Knob; bottom: Knob; left: Knob },
  radii: { tl: number; tr: number; br: number; bl: number },
  scale: number,
): Cmd[] {
  const cmds: Cmd[] = [{ op: "M", p: [tl[0], tl[1] + radii.tl] }];
  if (radii.tl) cmds.push({ op: "Q", p: [tl, [tl[0] + radii.tl, tl[1]]] });
  cmds.push(...edge([tl[0] + radii.tl, tl[1]], [tr[0] - radii.tr, tr[1]], knobs.top, scale));
  if (radii.tr) cmds.push({ op: "Q", p: [tr, [tr[0], tr[1] + radii.tr]] });
  cmds.push(...edge([tr[0], tr[1] + radii.tr], [br[0], br[1] - radii.br], knobs.right, scale));
  if (radii.br) cmds.push({ op: "Q", p: [br, [br[0] - radii.br, br[1]]] });
  cmds.push(...edge([br[0] - radii.br, br[1]], [bl[0] + radii.bl, bl[1]], knobs.bottom, scale));
  if (radii.bl) cmds.push({ op: "Q", p: [bl, [bl[0], bl[1] - radii.bl]] });
  cmds.push(...edge([bl[0], bl[1] - radii.bl], [tl[0], tl[1] + radii.tl], knobs.left, scale));
  cmds.push({ op: "Z" });
  return cmds;
}

const round = (n: number): string => String(Math.round(n * 100000) / 100000);

/** The path in the box's objectBoundingBox units (0..1 on both axes). */
function fmt(cmds: Cmd[], box: Box): string {
  const pt = ([x, y]: Point) => `${round((x - box.x) / box.w)} ${round((y - box.y) / box.h)}`;
  return cmds
    .map((cmd) => {
      if (cmd.op === "Z") return "Z";
      if (cmd.op === "C" || cmd.op === "Q") return `${cmd.op}${cmd.p.map(pt).join(" ")}`;
      return `${cmd.op}${pt(cmd.p)}`;
    })
    .join("");
}

const pct = (n: number): string => `${round(n * 100)}%`;

export interface PieceShape {
  /** The clip path, in objectBoundingBox units. */
  d: string;
  /** The box on the board: left, top, width and height as percentages. */
  box: { left: string; top: string; width: string; height: string };
  /** The quadrant inside the box, for the text: left, top, width and height as percentages of the box. */
  face: { left: string; top: string; width: string; height: string };
}

export type Quadrant = "top-right" | "top-left" | "bottom-right" | "bottom-left";

// ---------------------------------------------------------------------------------------------------------------
// The 2×2 board

const W = 1200;
const H = 800;
const BOARD_SCALE = 3;
const BOARD_DEPTH = KNOB_DEPTH * BOARD_SCALE;
const BOARD_RADIUS = 30;
export const boardAspect = `${W} / ${H}`;

/**
 * The right-hand pieces push tabs to the left on the top row and receive one on the bottom row; the top row pushes tabs
 * down. Text sits at the bottom of each quadrant, on the outer side, clear of every blank.
 */
const boardPieces: Record<Quadrant, { corners: [Point, Point, Point, Point]; knobs: { top: Knob; right: Knob; bottom: Knob; left: Knob }; radii: { tl: number; tr: number; br: number; bl: number } }> = {
  "top-right": {
    corners: [[600, 0], [1200, 0], [1200, 400], [600, 400]],
    knobs: { top: 0, right: 0, bottom: 1, left: 1 },
    radii: { tl: 0, tr: BOARD_RADIUS, br: 0, bl: 0 },
  },
  "top-left": {
    corners: [[0, 0], [600, 0], [600, 400], [0, 400]],
    knobs: { top: 0, right: -1, bottom: 1, left: 0 },
    radii: { tl: BOARD_RADIUS, tr: 0, br: 0, bl: 0 },
  },
  "bottom-right": {
    corners: [[600, 400], [1200, 400], [1200, 800], [600, 800]],
    knobs: { top: -1, right: 0, bottom: 0, left: -1 },
    radii: { tl: 0, tr: 0, br: BOARD_RADIUS, bl: 0 },
  },
  "bottom-left": {
    corners: [[0, 400], [600, 400], [600, 800], [0, 800]],
    knobs: { top: -1, right: 1, bottom: 0, left: 0 },
    radii: { tl: 0, tr: 0, br: 0, bl: BOARD_RADIUS },
  },
};

export function boardPiece(quadrant: Quadrant): PieceShape {
  const { corners, knobs, radii } = boardPieces[quadrant];
  const [tl, , br] = corners;
  const quad: Box = { x: tl[0], y: tl[1], w: br[0] - tl[0], h: br[1] - tl[1] };
  const grow = (knob: Knob) => (knob === 1 ? BOARD_DEPTH : 0);
  const box: Box = {
    x: quad.x - grow(knobs.left),
    y: quad.y - grow(knobs.top),
    w: quad.w + grow(knobs.left) + grow(knobs.right),
    h: quad.h + grow(knobs.top) + grow(knobs.bottom),
  };
  return {
    d: fmt(piece(corners, knobs, radii, BOARD_SCALE), box),
    box: { left: pct(box.x / W), top: pct(box.y / H), width: pct(box.w / W), height: pct(box.h / H) },
    face: { left: pct((quad.x - box.x) / box.w), top: pct((quad.y - box.y) / box.h), width: pct(quad.w / box.w), height: pct(quad.h / box.h) },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// The phone stack

const CARD_W = 360;
const CARD_H = 236;
const STACK_SCALE = 1.25;
const STACK_DEPTH = KNOB_DEPTH * STACK_SCALE;
const STACK_RADIUS = 22;

export interface StackShape {
  d: string;
  /** The card's aspect ratio, tab included. */
  aspect: string;
  /** The negative bottom margin that tucks the tab into the next card (a percentage of the width). */
  overlap: string;
  /** The card face (without the tab) as a percentage of the box height. */
  faceHeight: string;
}

export function stackPiece(index: number, count: number): StackShape {
  const top: Knob = index > 0 ? -1 : 0;
  const bottom: Knob = index < count - 1 ? 1 : 0;
  const corners: [Point, Point, Point, Point] = [[0, 0], [CARD_W, 0], [CARD_W, CARD_H], [0, CARD_H]];
  const r = STACK_RADIUS;
  const tab = bottom === 1 ? STACK_DEPTH : 0;
  const box: Box = { x: 0, y: 0, w: CARD_W, h: CARD_H + tab };
  return {
    d: fmt(piece(corners, { top, right: 0, bottom, left: 0 }, { tl: r, tr: r, br: r, bl: r }, STACK_SCALE), box),
    aspect: `${CARD_W} / ${round(box.h)}`,
    overlap: tab ? `-${pct(tab / CARD_W)}` : "0px",
    faceHeight: pct(CARD_H / box.h),
  };
}
