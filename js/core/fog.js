// Motor de niebla (puro, sin DOM): clasifica cada casilla del tablero de una ruta
// en 'visible' (posición actual + vecinas por radio + casillas extra), 'explored'
// (el camino ya recorrido, sepia) y 'hidden' (niebla). `fog-maze.js` (Caso 04) lo reencarna.
// fogGrid(cols, rows, trail, pos, { radius, extra }) → { hidden, explored, visible } (Sets de celdas 'A9'…)
export function fogGrid(cols, rows, trail, pos, { radius = 1, extra = [] } = {}) {
  const colsI = new Map(cols.map((c, i) => [c, i]));
  const rowsI = new Map(rows.map((r, i) => [r, i]));
  const cell = (x, y) => (colsI.size ? (x >= 0 && x < cols.length && y >= 0 && y < rows.length ? cols[x] + rows[y] : null) : null);
  const [px, py] = [colsI.get(pos?.[0]), rowsI.get(Number(pos?.slice(1)))];
  const visible = new Set(extra.filter(Boolean));
  if (px != null && py != null) {
    visible.add(cell(px, py));
    for (let dx = -radius; dx <= radius; dx++) for (let dy = -radius; dy <= radius; dy++) {
      // Radio 1 = vecinas en cruz (Manhattan); radio 2+ incluye diagonales hasta el alcance.
      if (radius === 1 && Math.abs(dx) + Math.abs(dy) !== 1) continue;
      if (radius > 1 && Math.max(Math.abs(dx), Math.abs(dy)) > radius) continue;
      const c = cell(px + dx, py + dy);
      if (c) visible.add(c);
    }
  }
  const explored = new Set((trail || []).filter((c) => !visible.has(c)));
  const hidden = new Set();
  for (let x = 0; x < cols.length; x++) for (let y = 0; y < rows.length; y++) {
    const c = cell(x, y);
    if (!visible.has(c) && !explored.has(c)) hidden.add(c);
  }
  return { hidden, explored, visible };
}
