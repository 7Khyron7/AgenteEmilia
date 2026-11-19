// Motor puro de «La ruta ejecutada» (Caso 01): precalcula de antemano TODO el paseo de
// Cucho con el orden de tiras que guardó la jugadora. Sin DOM, sin temporizadores, sin
// imports: `grid-path.js` solo revela lo que este motor decide, y los tests lo ejecutan
// directo con node. `route-order.js` lo invoca al pulsar «Comprobar la orden».
// simulateRoute(tiras, board, order) → { frames, footprints, result }
//   frame     { stripId, n, text, expectedFrom, actualFrom, mismatch, cells, special, cell, block, status, endsAt }
//   footprints [{ cell, fx: null|'charco'|'raton'|'viento'|'escalera', retreat }] — un tick de revelado por entrada
//   result    { status: 'goal'|'incomplete'|'blocked'|'wind', pos, done, passedGoal, trail }
// Reglas: desplazamientos relativos (cada tira mueve N casillas desde donde esté Cucho, como
// los vectores de grid-path.js); estantería o borde CORTA el paseo; charco retrocede 2 y
// continúa el resto de la tira; ratón devuelve a la última casilla segura; escalera ataja al
// destino dinámico de la tira; viento termina el paseo en la entrada (evita el lazo infinito).
// Los especiales disparan una sola vez por paseo (el charco se repisa al retomar el avance).
export function simulateRoute(tiras, board, order) {
  const byId = new Map(tiras.map((t) => [t.id, t]));
  const DIR = { norte: [0, -1], sur: [0, 1], este: [1, 0], oeste: [-1, 0] };
  const colsI = new Map(board.cols.map((c, i) => [c, i]));
  const rowsI = new Map(board.rows.map((r, i) => [r, i]));
  const xy = (cell) => {
    const x = colsI.get(cell?.[0]), y = rowsI.get(Number(cell?.slice(1)));
    return x == null || Number.isNaN(y) ? null : [x, y];
  };
  const cellOf = (x, y) => (x < 0 || y < 0 || x >= board.cols.length || y >= board.rows.length ? null : board.cols[x] + board.rows[y]);

  const frames = [], footprints = [];
  const stack = [board.start];              // casillas pisadas, para el retroceso del charco
  let pos = board.start, safe = board.start, done = 0, status = null;

  outer: for (const id of order) {
    const t = byId.get(id);
    if (!t) continue;
    const expectedFrom = t.from, actualFrom = pos;
    const mismatch = expectedFrom !== actualFrom;
    const frame = {
      stripId: t.id, n: frames.length + 1, text: t.text,
      expectedFrom, actualFrom, mismatch,
      cells: [], special: null, cell: null, block: null, status: 'ok', endsAt: null, ticks: [],
    };
    const emit = (e) => { footprints.push(e); frame.ticks.push(e); };
    const [sx, sy] = xy(actualFrom);
    const [vx, vy] = DIR[t.dir] || [0, 0];
    // Destino dinámico de la tira: se calcula al iniciarla, desde la posición real.
    const dest = xy(actualFrom) ? cellOf(sx + vx * t.count, sy + vy * t.count) : null;
    let stepped = 0;
    while (stepped < t.count) {
      stepped += 1;
      const [px, py] = xy(pos);
      const target = cellOf(px + vx, py + vy);
      if (!target) {                                     // el plano se acaba: corta el paseo
        frame.status = 'blocked'; frame.block = 'borde';
        status = 'blocked'; break;
      }
      if (board.shelves.includes(target)) {              // una estantería bloquea: corta el paseo
        frame.status = 'blocked'; frame.block = 'shelf'; frame.cell = target;
        status = 'blocked'; break;
      }
      const sp = board.specials[target];
      // Los especiales disparan una vez por paseo: su marca vive en la entrada con fx.
      const already = sp && footprints.some((fp) => fp.cell === target && fp.fx === sp);
      pos = target; frame.cells.push(target); stack.push(target);
      if (sp && !already) {
        frame.special = frame.special || sp;
        if (sp === 'charco') {
          emit({ cell: target, fx: 'charco', retreat: false });
          stack.pop(); stack.pop();
          pos = stack[stack.length - 1] || board.start;
          emit({ cell: pos, fx: null, retreat: true });
        } else if (sp === 'raton') {
          emit({ cell: target, fx: 'raton', retreat: false });
          pos = safe;
          emit({ cell: pos, fx: null, retreat: true });
        } else if (sp === 'escalera') {
          if (!dest) { frame.status = 'blocked'; frame.block = 'borde'; status = 'blocked'; break; }
          pos = dest; stack.push(pos);
          emit({ cell: pos, fx: 'escalera', retreat: false });
          break;                                          // el atajo completa la tira
        } else if (sp === 'viento') {
          emit({ cell: target, fx: 'viento', retreat: false });
          pos = board.start;
          emit({ cell: pos, fx: null, retreat: true });
          frame.status = 'wind'; status = 'wind'; break;
        }
      } else {
        emit({ cell: target, fx: null, retreat: false });
      }
    }
    frame.endsAt = pos;
    frames.push(frame);
    if (frame.status === 'ok') { safe = pos; done += 1; }
    if (status) break outer;
  }
  if (!status) status = pos === board.goal ? 'goal' : 'incomplete';
  const passedGoal = pos !== board.goal && stack.includes(board.goal);
  return {
    frames,
    footprints,
    result: { status, pos, done, passedGoal, trail: [...stack] },
  };
}
