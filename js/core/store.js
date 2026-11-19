// Persistencia local de Agencia 005.
//   agencia005_global  → ajustes, Academia, XP por misión, misiones completadas, vista actual
//   agencia005_m01     → progreso aislado de la Misión 01 (y así sucesivamente)
const GLOBAL_KEY = 'agencia005_global';
export const missionKey = (id) => 'agencia005_' + id;

let available = true;
function read(key) { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { available = false; return null; } }
function write(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { available = false; return false; } }
function remove(key) { try { localStorage.removeItem(key); } catch (e) { available = false; } }
export const storageOK = () => available;

export function freshGlobal() {
  return { v: 1, sound: true, view: 'inicio', mission: 'm01', academy: { done: {}, pick: {}, tip: {} }, coach: null, xp: {}, completed: {}, flash: {} };
}

export function freshMission() {
  return { v: 1, started: false, evidence: [], talks: [], lastTalk: '', found: [], seen: [], lastSpot: '', solved: {}, hints: {}, tutor: {}, earned: [], feedback: {}, p: {} };
}

export function loadGlobal() {
  const saved = read(GLOBAL_KEY);
  const g = freshGlobal();
  if (saved && saved.v === 1) Object.assign(g, saved, { academy: { ...g.academy, ...(saved.academy || {}) } });
  return g;
}
export const saveGlobal = (g) => write(GLOBAL_KEY, g);

// Carga una misión. Si no hay partida nueva pero existe una de la versión 0.4.0,
// la migra una sola vez (la clave antigua se conserva por seguridad).
export function loadMission(def, g) {
  const saved = read(missionKey(def.id));
  const base = freshMission();
  if (saved && saved.v === 1) return { ...base, ...saved, p: { ...(saved.p || {}) } };
  if (def.legacyKey && def.migrate) {
    const old = read(def.legacyKey);
    if (old && Array.isArray(old.evidence) && old.solved) {
      const res = def.migrate(old);
      const m = { ...base, ...res.mission, p: Object.fromEntries(Object.entries(res.mission.p || {}).filter(([, v]) => v !== undefined)) };
      if (res.academy) { Object.assign(g.academy.done, res.academy.done); Object.assign(g.academy.pick, res.academy.pick); }
      if (res.view) g.view = res.view;
      write(missionKey(def.id), m);
      return m;
    }
  }
  return base;
}
export const saveMission = (id, m) => write(missionKey(id), m);
export const clearMission = (id, legacyKey) => { remove(missionKey(id)); if (legacyKey) remove(legacyKey); };
