// A 3x3x3 cube in cubie form, written for this entry.
//
// A cube is four arrays: cornerPerm / cornerOri (8 corners) and edgePerm /
// edgeOri (12 edges). A move is a face number 0..5 (U R F D L B) times 3 plus
// a power 0, 1 or 2 (quarter, half, counter-quarter). The facelet string is
// Kociemba's: faces U R F D L B, nine facelets each, read row by row as the
// face is seen from outside. The solved cube reads
// UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB.
//
// The quarter-turn tables below are the geometry of the cube: for each face,
// which cubie moves into each slot and how its orientation changes. They are
// the only correct values for those turns, so any correct solver holds them.

export const FACES = 'URFDLB';

// Corner slots: URF UFL ULB UBR DFR DLF DBL DRB. Edge slots: UR UF UL UB DR
// DF DL DB FR FL BL BR.
const CORNER_OF = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EDGE_OF = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];

// Facelet index of a face letter and a 1-based position on that face.
const at = (face, n) => 9 * FACES.indexOf(face) + n - 1;

// For each corner slot, the three facelets that show it, in the order the
// corner's colours are named (so the first entry is the U/D facelet).
const CORNER_FACELETS = [
  [at('U', 9), at('R', 1), at('F', 3)],
  [at('U', 7), at('F', 1), at('L', 3)],
  [at('U', 1), at('L', 1), at('B', 3)],
  [at('U', 3), at('B', 1), at('R', 3)],
  [at('D', 3), at('F', 9), at('R', 7)],
  [at('D', 1), at('L', 9), at('F', 7)],
  [at('D', 7), at('B', 9), at('L', 7)],
  [at('D', 9), at('R', 9), at('B', 7)],
];
const EDGE_FACELETS = [
  [at('U', 6), at('R', 2)],
  [at('U', 8), at('F', 2)],
  [at('U', 4), at('L', 2)],
  [at('U', 2), at('B', 2)],
  [at('D', 6), at('R', 8)],
  [at('D', 2), at('F', 8)],
  [at('D', 4), at('L', 8)],
  [at('D', 8), at('B', 8)],
  [at('F', 6), at('R', 4)],
  [at('F', 4), at('L', 6)],
  [at('B', 6), at('L', 4)],
  [at('B', 4), at('R', 6)],
];

// The six quarter turns. turn.cp[to] is the slot whose cubie moves into slot
// `to`; turn.co[to] is the twist added to the cubie landing there (and the
// same for the edges, modulo 2).
export const QUARTER_TURNS = Object.freeze([
  { cp: [3, 0, 1, 2, 4, 5, 6, 7], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [3, 0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [4, 1, 2, 0, 7, 5, 6, 3], co: [2, 0, 0, 1, 1, 0, 0, 2], ep: [8, 1, 2, 3, 11, 5, 6, 7, 4, 9, 10, 0], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [1, 5, 2, 3, 0, 4, 6, 7], co: [1, 2, 0, 0, 2, 1, 0, 0], ep: [0, 9, 2, 3, 4, 8, 6, 7, 1, 5, 10, 11], eo: [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0] },
  { cp: [0, 1, 2, 3, 5, 6, 7, 4], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [0, 1, 2, 3, 5, 6, 7, 4, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [0, 2, 6, 3, 4, 1, 5, 7], co: [0, 1, 2, 0, 0, 2, 1, 0], ep: [0, 1, 10, 3, 4, 5, 9, 7, 8, 2, 6, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [0, 1, 3, 7, 4, 5, 2, 6], co: [0, 0, 1, 2, 0, 0, 2, 1], ep: [0, 1, 2, 11, 4, 5, 6, 10, 8, 9, 3, 7], eo: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1] },
]);

export class Cube {
  constructor(other) {
    this.cp = other ? other.cp.slice() : [0, 1, 2, 3, 4, 5, 6, 7];
    this.co = other ? other.co.slice() : [0, 0, 0, 0, 0, 0, 0, 0];
    this.ep = other ? other.ep.slice() : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    this.eo = other ? other.eo.slice() : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  }

  clone() {
    return new Cube(this);
  }

  cornerTimes(turn) {
    const cp = new Array(8);
    const co = new Array(8);
    for (let to = 0; to < 8; to++) {
      const from = turn.cp[to];
      cp[to] = this.cp[from];
      co[to] = (this.co[from] + turn.co[to]) % 3;
    }
    this.cp = cp;
    this.co = co;
    return this;
  }

  edgeTimes(turn) {
    const ep = new Array(12);
    const eo = new Array(12);
    for (let to = 0; to < 12; to++) {
      const from = turn.ep[to];
      ep[to] = this.ep[from];
      eo[to] = (this.eo[from] + turn.eo[to]) % 2;
    }
    this.ep = ep;
    this.eo = eo;
    return this;
  }

  // Move number m: face (m / 3) and power (m % 3): 0 quarter, 1 half, 2 counter.
  turn(m) {
    const face = QUARTER_TURNS[(m / 3) | 0];
    for (let k = 0; k <= m % 3; k++) this.cornerTimes(face).edgeTimes(face);
    return this;
  }

  apply(moves) {
    for (const m of moves) this.turn(m);
    return this;
  }

  // The product of two states: this followed by other (apply this, then
  // other), the same pattern cornerTimes uses for a single turn.
  times(other) {
    const out = new Cube();
    for (let to = 0; to < 8; to++) {
      const from = other.cp[to];
      out.cp[to] = this.cp[from];
      out.co[to] = (this.co[from] + other.co[to]) % 3;
    }
    for (let to = 0; to < 12; to++) {
      const from = other.ep[to];
      out.ep[to] = this.ep[from];
      out.eo[to] = (this.eo[from] + other.eo[to]) % 2;
    }
    return out;
  }

  isSolved() {
    for (let i = 0; i < 8; i++) if (this.cp[i] !== i || this.co[i] !== 0) return false;
    for (let i = 0; i < 12; i++) if (this.ep[i] !== i || this.eo[i] !== 0) return false;
    return true;
  }

  // The cube that undoes this one: the inverse permutation with the
  // orientation of each cubie negated.
  invert() {
    const inv = new Cube();
    for (let i = 0; i < 8; i++) {
      inv.cp[this.cp[i]] = i;
      inv.co[this.cp[i]] = (3 - this.co[i]) % 3;
    }
    for (let i = 0; i < 12; i++) {
      inv.ep[this.ep[i]] = i;
      inv.eo[this.ep[i]] = this.eo[i];
    }
    return inv;
  }

  toFacelets() {
    const out = new Array(54);
    for (let i = 0; i < 6; i++) out[9 * i + 4] = FACES[i];
    for (let i = 0; i < 8; i++) {
      for (let n = 0; n < 3; n++) out[CORNER_FACELETS[i][(n + this.co[i]) % 3]] = CORNER_OF[this.cp[i]][n];
    }
    for (let i = 0; i < 12; i++) {
      for (let n = 0; n < 2; n++) out[EDGE_FACELETS[i][(n + this.eo[i]) % 2]] = EDGE_OF[this.ep[i]][n];
    }
    return out.join('');
  }

  static fromFacelets(s, loose = false) {
    if (typeof s !== 'string' || !/^[URFDLB]{54}$/.test(s)) return null;
    // A physical cube has its centres on their own faces; a rotated cube
    // does not, so the loose parse (for rotated cubes) skips that check.
    if (!loose) for (let i = 0; i < 6; i++) if (s[9 * i + 4] !== FACES[i]) return null;
    const c = new Cube();
    const seenC = new Set();
    for (let i = 0; i < 8; i++) {
      let ori = 0;
      while (ori < 3 && s[CORNER_FACELETS[i][ori]] !== 'U' && s[CORNER_FACELETS[i][ori]] !== 'D') ori++;
      if (ori === 3) return null;
      const col1 = s[CORNER_FACELETS[i][(ori + 1) % 3]];
      const col2 = s[CORNER_FACELETS[i][(ori + 2) % 3]];
      const j = CORNER_OF.findIndex((cc) => cc[0] === s[CORNER_FACELETS[i][ori]] && cc[1] === col1 && cc[2] === col2);
      if (j < 0 || seenC.has(j)) return null;
      seenC.add(j);
      c.cp[i] = j;
      c.co[i] = ori;
    }
    const seenE = new Set();
    for (let i = 0; i < 12; i++) {
      const a = s[EDGE_FACELETS[i][0]];
      const b = s[EDGE_FACELETS[i][1]];
      let j = EDGE_OF.findIndex((ec) => ec[0] === a && ec[1] === b);
      let o = 0;
      if (j < 0) {
        j = EDGE_OF.findIndex((ec) => ec[0] === b && ec[1] === a);
        o = 1;
      }
      if (j < 0 || seenE.has(j)) return null;
      seenE.add(j);
      c.ep[i] = j;
      c.eo[i] = o;
    }
    // A rotated cube's centres moved, so only the 48 non-centre facelets
    // can round-trip; the centres of the parsed cube are the standard ones.
    const rebuilt = c.toFacelets();
    for (let i = 0; i < 54; i++) {
      if (i % 9 === 4) continue;
      if (rebuilt[i] !== s[i]) return null;
    }
    return c;
  }
}

export const moveName = (m) => FACES[(m / 3) | 0] + ['', '2', "'"][m % 3];

export function parseMoves(text) {
  const out = [];
  for (const tok of text.split(/\s+/)) {
    if (tok === '') continue;
    const m = /^([URFDLB])([2']?)$/.exec(tok);
    if (m === null) return null;
    out.push(FACES.indexOf(m[1]) * 3 + (m[2] === '' ? 0 : m[2] === '2' ? 1 : 2));
  }
  return out;
}

// The inverse of a move list: reversed, each move turned the other way.
export function invertMoves(moves) {
  const out = [];
  for (let i = moves.length - 1; i >= 0; i--) {
    const m = moves[i];
    const face = (m / 3) | 0;
    const p = m % 3;
    out.push(face * 3 + (p === 0 ? 2 : p === 2 ? 0 : 1));
  }
  return out;
}

// ---------------------------------------------------------------- rotations
//
// A whole-cube rotation moves every sticker to a new facelet position. The
// two rotations used here change which axis the search treats as special:
// rotX tips the cube forward (the old F/B axis becomes the U/D axis), rotZ
// turns it about the front axis (the old R/L axis becomes the U/D axis).
// Each rotation is a permutation of the 54 facelet positions, derived from
// the 3D coordinates of the net (verified: order 4, faces stay uniform):
// rotated[perm[i]] = facelets[i].
//
// A solution S' of the conjugated cube maps back to a solution of the
// original by conjugating each move the other way: a move on face f of the
// conjugated cube is a move on face moveMap[f] of the original, same power,
// because conjugation by a rotation sends a face turn to a face turn about
// the face the rotation brings there. The rotated cube is parsed loosely
// (its centres moved).

const ROTATIONS = [
  { perm: null, moveMap: [0, 1, 2, 3, 4, 5] },
  {
    perm: [18, 19, 20, 21, 22, 23, 24, 25, 26, 15, 12, 9, 16, 13, 10, 17, 14, 11, 27, 28, 29, 30, 31, 32, 33, 34, 35, 53, 52, 51, 50, 49, 48, 47, 46, 45, 38, 41, 44, 37, 40, 43, 36, 39, 42, 8, 7, 6, 5, 4, 3, 2, 1, 0],
    // The inverse of the face action of the conjugation below: a move on
    // face f of the conjugated cube is a move on face moveMap[f] of the
    // original. (The conjugation's own face action is U->B, F->U, D->F,
    // B->D, R and L fixed; mapping a solution back needs the inverse.)
    moveMap: [2, 1, 3, 5, 4, 0],
  },
  {
    perm: [42, 39, 36, 43, 40, 37, 44, 41, 38, 6, 3, 0, 7, 4, 1, 8, 5, 2, 24, 21, 18, 25, 22, 19, 26, 23, 20, 15, 12, 9, 16, 13, 10, 17, 14, 11, 33, 30, 27, 34, 31, 28, 35, 32, 29, 47, 50, 53, 46, 49, 52, 45, 48, 51],
    moveMap: [4, 0, 2, 1, 3, 5],
  },
];

export function rotateFacelets(facelets, which) {
  const perm = ROTATIONS[which].perm;
  if (perm === null) return facelets;
  const out = new Array(54);
  for (let i = 0; i < 54; i++) out[perm[i]] = facelets[i];
  return out.join('');
}

export function remapMoves(moves, which) {
  const map = ROTATIONS[which].moveMap;
  return moves.map((m) => map[(m / 3) | 0] * 3 + (m % 3));
}

// The rotation itself as a cubie state: the solved cube, rotated. It is not
// a reachable state (a rotation moves the centres), but as an array of
// cubies it is the rotation's action, and conjugating a cube by it is the
// rotation of that cube's search axis: the conjugated cube is reachable,
// and the standard coordinates of the conjugated cube are the coordinates
// of the original measured against the rotated axis.
const SOLVED_FACELETS = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB';
const ROTATION_STATES = ROTATIONS.map((r, i) => (i === 0 ? null : Cube.fromFacelets(rotateFacelets(SOLVED_FACELETS, i), true)));

export function conjugateCube(cube, which) {
  if (which === 0) return cube.clone();
  const rho = ROTATION_STATES[which];
  return rho.times(cube).times(rho.invert());
}

export const ROTATION_COUNT = ROTATIONS.length;
