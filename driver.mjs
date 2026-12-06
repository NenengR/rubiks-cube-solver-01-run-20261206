// The driver: how one fixed node budget is spent across the ten cubes.
//
// The search itself is deterministic (node counts, never the clock), so the
// driver is too: same cubes in, same move lists out, every run.
//
// Pass 1 (cheap, identity orientation, cube and its inverse): a small budget
// per side gets a solution and a length for every cube.
// Pass 2 (improvement): the remaining budget goes to the cubes with the
// longest solutions first, because they have the most headroom. Each such
// cube gets a bigger identity search and one search per extra orientation
// (the same scramble seen from another side, which walks a different tree),
// cube and inverse, keeping the shortest. A cube stops being improved once
// it reaches GOOD_LEN moves: par is at most 16, so 17 is at worst par + 2
// and usually par + 1, and further moves there cost more than they earn.
// Fallback: a first-solution search of at most 22 moves, then the empty
// string, so every cube is always answered.

import { Cube, invertMoves, moveName, conjugateCube, remapMoves, ROTATION_COUNT } from './cube.mjs';
import { solveCube } from './twophase.mjs';

export const DEFAULTS = {
  pass1Nodes: 2000000,
  improveNodes: 8000000,
  orientNodes: 4000000,
  goodLen: 17,
  fallbackNodes: 20000000,
};

// One search of one view of one cube: the cube and its inverse, each with
// `nodes` per side. Returns the shortest move list found, or null.
function searchBoth(cube, nodes, maxLen) {
  const fwd = solveCube(cube, { maxLen, nodeBudget: nodes });
  let best = fwd.moves;
  let spent = fwd.nodes;
  const inv = solveCube(cube.invert(), { maxLen, nodeBudget: nodes });
  spent += inv.nodes;
  if (inv.moves !== null) {
    const back = invertMoves(inv.moves);
    if (best === null || back.length < best.length) best = back;
  }
  return { moves: best, nodes: spent };
}

export function solveAll(cubes, opts = {}) {
  const o = { ...DEFAULTS, ...opts };
  const results = cubes.map(({ id, facelets }) => ({ id, facelets, moves: null, nodes: 0 }));

  // Pass 1: cheap search for every cube, identity orientation.
  for (const r of results) {
    const cube = Cube.fromFacelets(r.facelets);
    const found = searchBoth(cube, o.pass1Nodes, 22);
    r.moves = found.moves;
    r.nodes += found.nodes;
  }

  // Pass 2: longest solutions first, identity plus the other orientations.
  const order = results
    .map((r, i) => ({ r, i }))
    .sort((a, b) => (b.r.moves === null ? 99 : b.r.moves.length) - (a.r.moves === null ? 99 : a.r.moves.length) || a.i - b.i)
    .map((x) => x.r);
  for (const r of order) {
    const len = r.moves === null ? 99 : r.moves.length;
    if (len <= o.goodLen) continue;
    const cube = Cube.fromFacelets(r.facelets);
    // Bigger identity search first.
    const big = searchBoth(cube, o.improveNodes, Math.min(len - 1, 22));
    r.nodes += big.nodes;
    if (big.moves !== null && (r.moves === null || big.moves.length < r.moves.length)) r.moves = big.moves;
    if (r.moves !== null && r.moves.length <= o.goodLen) continue;
    // Then the other orientations, each with a split of the budget.
    for (let which = 1; which < ROTATION_COUNT; which++) {
      const rotated = conjugateCube(cube, which);
      const cap = Math.min((r.moves === null ? 22 : r.moves.length) - 1, 22);
      if (cap < 1) break;
      const trial = searchBoth(rotated, o.orientNodes, cap);
      r.nodes += trial.nodes;
      if (trial.moves !== null) {
        const back = remapMoves(trial.moves, which);
        if (r.moves === null || back.length < r.moves.length) r.moves = back;
      }
      if (r.moves !== null && r.moves.length <= o.goodLen) break;
    }
  }

  // Fallback: anything still unsolved gets a first-solution search, then the
  // empty string. Every cube is answered.
  for (const r of results) {
    if (r.moves !== null) continue;
    const cube = Cube.fromFacelets(r.facelets);
    const fb = solveCube(cube, { maxLen: 22, nodeBudget: o.fallbackNodes, stopAtFirst: true });
    r.nodes += fb.nodes;
    r.moves = fb.moves === null ? [] : fb.moves;
  }

  return results.map((r) => ({ id: r.id, text: r.moves.map(moveName).join(' '), len: r.moves.length, nodes: r.nodes }));
}
