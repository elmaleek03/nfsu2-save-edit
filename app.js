'use strict';

/* =========================================================
   nfsu2save UI — terminal front end over core.js
   ========================================================= */

const N = window.NFSU2;

/* Ranges that must never move when a scalar field is edited. */
const CAR_RECORDS = [0x5868, 0x8022]; // five career car records, 0x7F2 apart
const FINGERPRINT_RANGE = [36, 39266]; // what GARAGE.DAT fingerprints

function sameRegion(a, b, [start, end]) {
  if (a.length !== b.length || b.length < end) return false;
  for (let i = start; i < end; i++) if (a[i] !== b[i]) return false;
  return true;
}

const state = {
  file: null,
  kind: null,      // 'profile' | 'zip'
  zip: null,
  entry: null,
  garage: null,
  garageBytes: null,     // raw GARAGE.DAT, needed to re-link the fingerprint
  garageOriginal: null,  // its bytes at load, to spot garage edits
  garageEntry: null,
  original: null,  // untouched profile bytes
  save: null,      // working copy
  showEmpty: false, // reveal empty car slots in the report
  view: 'editor',   // 'editor' (garage) | 'tuning'
  tuneCar: null,    // slot number selected for tuning
  tuneEvent: 0,     // 0..4, Circuit..URL
  tunes: {},        // named tuning presets kept in this browser
};

const TUNES_KEY = 'nfsu2save.tunes';
const THEME_KEY = 'nfsu2save.theme';

try {
  state.tunes = JSON.parse(localStorage.getItem(TUNES_KEY) || '{}') || {};
} catch {
  state.tunes = {};
}

const el = {
  drop: document.getElementById('drop'),
  file: document.getElementById('file'),
  editor: document.getElementById('editor'),
  money: document.getElementById('money'),
  name: document.getElementById('name'),
  stage: document.getElementById('stage'),
  pending: document.getElementById('pending'),
  download: document.getElementById('download'),
  revert: document.getElementById('revert'),
  reset: document.getElementById('reset'),
  statusFile: document.getElementById('status-file'),
  statusCrc: document.getElementById('status-crc'),
  applyMoney: document.getElementById('apply-money'),
  applyName: document.getElementById('apply-name'),
  applyStage: document.getElementById('apply-stage'),
  presets: document.getElementById('presets'),
  dropText: document.getElementById('drop-text'),
  dropHint: document.getElementById('drop-hint'),
  report: document.getElementById('report'),
  reportTitle: document.getElementById('report-title'),
  reportMeta: document.getElementById('report-meta'),
  kvBody: document.getElementById('kv-body'),
  carsHead: document.getElementById('cars-head'),
  carsBody: document.getElementById('cars-body'),
  clearRoam: document.getElementById('clear-roam'),
  tuning: document.getElementById('tuning'),
  tuningBody: document.getElementById('tuning-body'),
  backToGarage: document.getElementById('back-to-garage'),
  toasts: document.getElementById('toasts'),
  themeToggle: document.getElementById('theme-toggle'),
  themeLabel: document.getElementById('theme-label'),
  stageValue: document.getElementById('stage-value'),
  stageName: document.getElementById('stage-name'),
  stageUp: document.getElementById('stage-up'),
  stageDown: document.getElementById('stage-down'),
};

const WIDEBODY = window.NFSU2_WIDEBODY || {};

function widebodyFor(carName) {
  return carName ? WIDEBODY[carName] || null : null;
}

function currentWidebodyHash(index) {
  const target = carTarget(index);
  return target ? N.readVisualHashAt(target.bytes, target.base, 6) : 0;
}

/* ---------- monochrome line-art icons ---------- */
const ICON_OPEN = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">';
const iconSvg = (body) => `${ICON_OPEN}${body}</svg>`;

const ICONS = {
  suspension: iconSvg('<path d="M8 4h8M8 20h8"/><path d="M9 6c5 1-5 3 0 4s-5 3 0 4-5 3 0 4"/>'),
  drivetrain: iconSvg('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/>'),
  nitrous: iconSvg('<path d="M10 3h4v3h-4z"/><path d="M9 6h6v12a3 3 0 0 1-6 0z"/><path d="M12 9v6"/>'),
  tires: iconSvg('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 4v4M12 16v4M4 12h4M16 12h4"/>'),
  aero: iconSvg('<path d="M3 14h18l-3 4H6z"/><path d="M8 14V9h8v5"/><path d="M6 18v2M18 18v2"/>'),
  ecu: iconSvg('<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/><path d="M10 10h4v4h-4z"/>'),
  turbo: iconSvg('<circle cx="12" cy="12" r="7"/><path d="M12 5c3 2 3 5 0 7s-3 5 0 7M5 12c2-3 5-3 7 0s5 3 7 0"/>'),
  weight: iconSvg('<path d="M12 3v18M5 21h14"/><path d="M4 8h16l-2 5H6z"/>'),
  transmission: iconSvg('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/>'),
  engine: iconSvg('<path d="M4 9h3l2-3h6l2 3h3v7h-3l-2 3H9l-2-3H4z"/><path d="M9 12h6"/>'),
  brakes: iconSvg('<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 5v2M12 17v2M5 12h2M17 12h2"/>'),
  speed: iconSvg('<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 13l4-4"/><circle cx="12" cy="13" r="1.4"/>'),
  acceleration: iconSvg('<circle cx="12" cy="13" r="7"/><path d="M12 13V9M9 3h6M12 3v3M18 7l1.5-1.5"/>'),
  handling: iconSvg('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/><path d="M4 12h6M14 12h6M12 14v6"/>'),
  body: iconSvg('<path d="M3 15l2-5h3l2-3h4l2 3h3l2 5v3H3z"/><circle cx="7" cy="18" r="1.5"/><circle cx="17" cy="18" r="1.5"/>'),
  star: iconSvg('<path d="M12 3l2.6 5.4 5.9.9-4.3 4.2 1 5.9L12 16.6 6.8 19.4l1-5.9L3.5 9.3l5.9-.9z"/>'),
  reset: iconSvg('<path d="M4 10a8 8 0 1 1 2 8"/><path d="M4 5v5h5"/>'),
  curve: iconSvg('<path d="M3 18c4 0 4-12 8-12s4 12 10 12"/>'),
  copy: iconSvg('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'),
  download: iconSvg('<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>'),
  grid: iconSvg('<rect x="4" y="4" width="6" height="6"/><rect x="14" y="4" width="6" height="6"/><rect x="4" y="14" width="6" height="6"/><rect x="14" y="14" width="6" height="6"/>'),
  save: iconSvg('<path d="M5 3h12l2 2v16H5z"/><path d="M8 3v6h8V3M8 15h8"/>'),
  generic: iconSvg('<circle cx="12" cy="12" r="8"/>'),
};

const GROUP_ICON = {
  suspension: 'suspension',
  drivetrain: 'drivetrain',
  nitrous: 'nitrous',
  'tires-brakes': 'tires',
  aero: 'aero',
};

function iconNode(key) {
  const span = document.createElement('span');
  span.className = 'icon-wrap';
  span.innerHTML = ICONS[key] || ICONS.generic;
  return span;
}

/* ---------- garage blueprint silhouettes ---------- */
const BLUEPRINT_OPEN = '<svg class="car-blueprint" viewBox="0 0 420 150" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">';
const BLUEPRINT_GROUND = '<path d="M22 136h376" stroke-dasharray="3 7" opacity=".4"/><path d="M60 140v-7M360 140v-7" opacity=".5"/><path d="M210 18v104" stroke-dasharray="2 8" opacity=".2"/>';

const BLUEPRINT_COUPE = `${BLUEPRINT_OPEN}
  ${BLUEPRINT_GROUND}
  <path d="M36 110 L50 86 Q58 70 84 66 L146 58 Q172 46 210 46 L256 54 Q286 60 306 78 L362 90 Q382 94 384 108 L378 114 H50 Q40 114 36 110 Z"/>
  <path d="M104 66 L146 60 L176 52 L210 52 L244 60 L254 66"/>
  <path d="M178 52v14M150 90h14"/>
  <path d="M70 110h250"/>
  <circle cx="368" cy="96" r="4"/>
  <path d="M34 62h26M44 62v-8h12v8"/>
  <circle cx="112" cy="112" r="21"/><circle cx="112" cy="112" r="10"/><path d="M112 91v42M91 112h42" opacity=".55"/>
  <circle cx="316" cy="112" r="21"/><circle cx="316" cy="112" r="10"/><path d="M316 91v42M295 112h42" opacity=".55"/>
</svg>`;

const BLUEPRINT_SEDAN = `${BLUEPRINT_OPEN}
  ${BLUEPRINT_GROUND}
  <path d="M36 110 L46 82 Q54 66 82 62 L140 54 Q170 40 210 40 L258 50 Q288 58 308 78 L364 90 Q386 94 388 108 L382 114 H48 Q38 114 36 110 Z"/>
  <path d="M102 62 L140 58 L172 46 L210 46 L248 56 L258 62"/>
  <path d="M160 64v44M220 64v44M190 88h12"/>
  <path d="M70 110h250"/>
  <circle cx="370" cy="96" r="4"/>
  <circle cx="112" cy="112" r="21"/><circle cx="112" cy="112" r="10"/><path d="M112 91v42M91 112h42" opacity=".55"/>
  <circle cx="316" cy="112" r="21"/><circle cx="316" cy="112" r="10"/><path d="M316 91v42M295 112h42" opacity=".55"/>
</svg>`;

const BLUEPRINT_SUV = `${BLUEPRINT_OPEN}
  ${BLUEPRINT_GROUND}
  <path d="M34 110 L42 68 Q46 54 70 52 L330 52 Q372 54 380 74 L386 108 L380 114 H44 Q36 114 34 110 Z"/>
  <path d="M70 58h78v28H70zM156 58h78v28h-78zM242 58h74v28h-74z"/>
  <path d="M80 46h240M92 46v6M308 46v6"/>
  <path d="M70 110h250"/>
  <circle cx="370" cy="96" r="4"/>
  <circle cx="112" cy="112" r="24"/><circle cx="112" cy="112" r="12"/><path d="M112 88v48M88 112h48" opacity=".55"/>
  <circle cx="316" cy="112" r="24"/><circle cx="316" cy="112" r="12"/><path d="M316 88v48M292 112h48" opacity=".55"/>
</svg>`;

const BLUEPRINT_EMPTY = `${BLUEPRINT_OPEN}
  <path d="M22 136h376" stroke-dasharray="3 7" opacity=".3"/>
  <rect x="48" y="48" width="324" height="64" rx="22" stroke-dasharray="6 8" opacity=".35"/>
  <path d="M210 40v80" stroke-dasharray="2 8" opacity=".25"/>
</svg>`;

function blueprintFor(name) {
  const n = String(name || '').toUpperCase();
  if (/(ESCALADE|HUMMER|NAVIGATOR|G55|SUV|BUS|FIRETRUCK|AMBULANCE|PICKUP|PANELVAN|PARCELVAN|MINIVAN|TAXI|4DR_SEDAN)/.test(n)) return BLUEPRINT_SUV;
  if (/(ACCORD|IS300|GS300|E36|IMPALA|LEGACY|CAMRY)/.test(n)) return BLUEPRINT_SEDAN;
  return BLUEPRINT_COUPE;
}

/* ---------- garage stat summary ---------- */
function carStats(index) {
  const target = carTarget(index);
  if (!target) return null;
  const cats = N.readPerformanceCategoriesAt(target.bytes, target.base);
  if (!cats) return null;
  const uniques = carUniques(index) || [];
  const tune = carTune(index);
  const level = (key) => (cats[key] ? cats[key].level : 0);
  const has = (i) => (uniques[i] ? 1 : 0);
  let curve = 0;
  if (tune) {
    let sum = 0;
    let count = 0;
    for (const setup of tune.setups) {
      for (const value of [...setup.ecu, ...setup.turbo]) {
        sum += value;
        count += 1;
      }
    }
    curve = count ? Math.max(0, Math.min(1, (sum / count - N.NEUTRAL_BYTE) / (N.MAX_TUNE_BYTE - N.NEUTRAL_BYTE))) : 0;
  }
  const topSpeed = 0.16 + 0.46 * level('engine') + 0.18 * level('turbo') + 0.14 * level('ecu')
    + 0.06 * level('transmission') + 0.08 * has(3) + 0.04 * has(4) + 0.04 * has(7) + 0.08 * curve;
  const acceleration = 0.16 + 0.24 * level('transmission') + 0.20 * level('tires') + 0.20 * level('turbo')
    + 0.10 * level('nitrous') + 0.10 * level('weight') + 0.04 * has(1) + 0.04 * has(2)
    + 0.04 * has(4) + 0.04 * has(8) + 0.06 * curve;
  const handling = 0.16 + 0.34 * level('suspension') + 0.24 * level('tires') + 0.16 * level('brakes')
    + 0.10 * level('aero') + 0.04 * has(0) + 0.04 * has(5) + 0.02 * has(6) + 0.02 * has(8) + 0.04 * curve;
  const clamp = (value) => Math.round(Math.max(6, Math.min(100, value * 100)));
  return { topSpeed: clamp(topSpeed), acceleration: clamp(acceleration), handling: clamp(handling) };
}

function statRow(key, label, value) {
  const row = document.createElement('div');
  row.className = 'stat';
  const labelEl = document.createElement('span');
  labelEl.className = 'stat__label';
  labelEl.append(iconNode(key), document.createTextNode(label));
  const bar = document.createElement('span');
  bar.className = 'stat__bar';
  const fill = document.createElement('span');
  fill.className = 'stat__fill';
  fill.style.width = `${value}%`;
  bar.appendChild(fill);
  const val = document.createElement('span');
  val.className = 'stat__value';
  val.textContent = String(value);
  row.append(labelEl, bar, val);
  return row;
}

/* ---------- notifications ---------- */
/* Small LCD modules: one LED, one message. Errors live longer than notes. */
function say(text = '', tone = 'info') {
  if (!text) return null;
  const kinds = { err: 'err', out: 'warn', ok: 'ok', cmd: 'info', dim: 'info' };
  const kind = kinds[tone] || 'info';
  const toast = document.createElement('div');
  toast.className = `toast toast--${kind}`;
  const led = document.createElement('span');
  led.className = 'toast__led';
  led.setAttribute('aria-hidden', 'true');
  const copy = document.createElement('span');
  copy.className = 'toast__text';
  copy.textContent = text;
  toast.append(led, copy);
  el.toasts.appendChild(toast);
  while (el.toasts.children.length > 5) el.toasts.firstElementChild.remove();
  const ttl = kind === 'err' ? 9000 : 4500;
  setTimeout(() => toast.classList.add('is-out'), ttl - 300);
  setTimeout(() => toast.remove(), ttl);
  return toast;
}

/* ---------- loading ---------- */
async function loadFile(file) {
  try {
    const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
    const isZip = head[0] === 0x50 && head[1] === 0x4b;
    const isSave = head.length === 4 && N.MAGIC.every((b, i) => head[i] === b);
    if (isZip) await loadZip(file);
    else if (isSave) await loadProfile(file);
    else throw new N.SaveError('not a career save or a zip archive');
  } catch (err) {
    say(err.message, 'err');
  }
}

async function loadProfile(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const save = new N.CareerSave(bytes);
  resetState();
  state.file = file;
  state.kind = 'profile';
  state.original = bytes.slice();
  state.save = save;
  say(`Loaded ${file.name}`, 'ok');
  renderReport();
  showEditor(true);
  say('');
  say('Bare profile — keep the file at NFS Underground 2/<name>/<name>.', 'dim');
}

async function loadZip(file) {
  const zip = await N.openZip(file);
  const candidates = N.profileEntries(zip);
  if (!candidates.length) throw new N.SaveError('no profile found (expected NFS Underground 2/<name>/<name>)');

  const pick = candidates.length === 1 ? candidates[0] : await chooseCandidate(candidates);
  if (!pick) { say('Cancelled', 'dim'); return; }

  const bytes = await N.entryBytes(zip, pick);
  const save = new N.CareerSave(bytes);

  const folder = pick.name.slice(0, pick.name.lastIndexOf('/'));
  const garageEntry = zip.entries.find((e) => e.name === `${folder}/GARAGE.DAT`);
  let garage = null;
  let garageBytes = null;
  if (garageEntry) {
    try {
      garageBytes = await N.entryBytes(zip, garageEntry);
      garage = N.readGarage(garageBytes);
      if (garage) garage.paired = garage.fingerprint === N.garageFingerprint(bytes);
    } catch (err) {
      garage = { error: err.message };
      garageBytes = null;
    }
  }

  resetState();
  state.file = file;
  state.kind = 'zip';
  state.zip = zip;
  state.entry = pick;
  state.garage = garage;
  state.garageBytes = garageBytes;
  state.garageOriginal = garageBytes ? garageBytes.slice() : null;
  state.garageEntry = garageEntry ? garageEntry.name : null;
  state.original = bytes.slice();
  state.save = save;

  say(`Loaded ${file.name}`, 'ok');
  say(`${zip.entries.length} entries · profile ${pick.name}`, 'dim');
  renderReport();
  showEditor(true);
  const rename = pendingRename();
  if (rename) {
    say(`Driver "${save.name}" but the folder is "${pick.name.split('/').slice(-1)[0]}"`, 'out');
    say(`Export renames it to ${rename.profile}`, 'out');
  }
  say('');
  say('Export returns the same archive with only those bytes changed.', 'dim');
  say("Restore: Saves → Restore → pick the download → Keep this browser's.", 'dim');
}

function chooseCandidate(candidates) {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.className = 'modal';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');

    const card = document.createElement('div');
    card.className = 'modal__card';

    const title = document.createElement('p');
    title.className = 'modal__title';
    title.textContent = 'Several profiles in this backup — choose one';

    const row = document.createElement('div');
    row.className = 'modal__row';

    const select = document.createElement('select');
    select.className = 'pick';
    for (const e of candidates) {
      const opt = document.createElement('option');
      opt.value = e.name;
      opt.textContent = e.name;
      select.appendChild(opt);
    }

    const open = document.createElement('button');
    open.className = 'btn btn--primary';
    open.textContent = 'open';

    const cancel = document.createElement('button');
    cancel.className = 'btn';
    cancel.textContent = 'cancel';

    row.append(select, open, cancel);
    card.append(title, row);
    overlay.appendChild(card);

    const close = (value) => {
      document.removeEventListener('keydown', onKey);
      overlay.remove();
      resolve(value);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') close(null);
      if (e.key === 'Enter' && document.activeElement === select) open.click();
    };

    open.addEventListener('click', () => {
      close(candidates.find((e) => e.name === select.value) || null);
    });
    cancel.addEventListener('click', () => close(null));
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(null); });
    document.addEventListener('keydown', onKey);

    document.body.appendChild(overlay);
    select.focus();
  });
}

/* ---------- report cards ---------- */
const SPEC_STATES = {
  'v--ok': 'is-ok',
  'v--warn': 'is-warn',
  'v--idle': 'is-idle',
  'v--money': 'is-money',
};

function kvRow(label, value, cls = '') {
  const row = document.createElement('div');
  row.className = `spec ${SPEC_STATES[cls] || cls}`.trim();
  const k = document.createElement('span');
  k.className = 'spec__key';
  k.textContent = label;
  const v = document.createElement('span');
  v.className = 'spec__value';
  if (value instanceof Node) v.appendChild(value);
  else v.textContent = value;
  row.append(k, v);
  return row;
}

function crcCell(c) {
  const group = document.createElement('span');
  group.className = 'led-group';
  [['A', c.a], ['B', c.b], ['header', c.h]].forEach(([name, ok]) => {
    const led = document.createElement('span');
    led.className = `led ${ok ? 'is-ok' : 'is-bad'}`;
    led.textContent = `${name} ${ok ? 'ok' : 'BAD'}`;
    group.appendChild(led);
  });
  return group;
}

/* The profile lives at <parent>/<driver>/<driver>, so renaming the driver has to
   move the zip entries too - otherwise the site keeps listing the old profile. */
function pendingRename() {
  if (state.kind !== 'zip' || !state.entry || !state.save) return null;
  const path = state.entry.name;
  const last = path.lastIndexOf('/');
  const folder = path.slice(0, last);
  const current = path.slice(last + 1);
  const name = state.save.name;
  if (!name || name === current) return null;
  const parent = folder.slice(0, Math.max(0, folder.lastIndexOf('/')));
  const base = parent ? `${parent}/` : '';
  return {
    name,
    profile: `${base}${name}/${name}`,
    garage: state.garageEntry ? `${base}${name}/GARAGE.DAT` : null,
  };
}

/* Every entry that carries the profile name as a path segment (or a
   "<name>.txt" basename) has to move too: the game's profile folder, plus the
   mod's endless-career folder and carlot file, which are keyed by the same name. */
function renamePath(path, from, to) {
  return path.split('/').map((segment) => {
    if (segment === from) return to;
    if (segment.startsWith(`${from}.`)) return `${to}${segment.slice(from.length)}`;
    return segment;
  }).join('/');
}

function carState(slot) {
  if (!slot.used) return 'empty';
  if (slot.locked) return 'locked';
  if (!slot.bought) return 'not bought';
  return 'owned';
}

/* Slots 1-5 live in the career save, 6-25 in GARAGE.DAT. The record shape is the
   same, so the readers are shared and only the base differs. */
function isGarageSlot(index) {
  return index >= N.GARAGE_FIRST_SLOT;
}

function carTune(index) {
  if (isGarageSlot(index)) {
    return state.garageBytes ? N.readTuneAt(state.garageBytes, N.garageBase(index)) : null;
  }
  return state.save ? state.save.slotTune(index) : null;
}

function carPerformance(index) {
  if (isGarageSlot(index)) {
    return state.garageBytes ? N.readPerformanceAt(state.garageBytes, N.garageBase(index)) : null;
  }
  return state.save ? N.readPerformanceAt(state.save.bytes, N.careerBase(index)) : null;
}

function carUniques(index) {
  if (isGarageSlot(index)) {
    return state.garageBytes ? N.readUniquesAt(state.garageBytes, N.garageBase(index)) : null;
  }
  return state.save ? N.readUniquesAt(state.save.bytes, N.careerBase(index)) : null;
}

function carUnlock(index) {
  if (isGarageSlot(index)) {
    return state.garageBytes ? N.readUnlockAt(state.garageBytes, N.garageBase(index)) : null;
  }
  return state.save ? N.readUnlockAt(state.save.bytes, N.careerBase(index)) : null;
}

function carDetail(index) {  if (isGarageSlot(index)) {
    return state.garageBytes ? N.readDetailAt(state.garageBytes, N.garageBase(index)) : null;
  }
  return state.save ? state.save.slotDetail(index) : null;
}

/* Every slot in the file: the five career records plus whatever GARAGE.DAT holds. */
function allSlots() {
  const career = state.save ? state.save.slots() : [];
  const garage = state.garage && state.garage.slots ? state.garage.slots : [];
  return career.concat(garage);
}

/** Live byte buffer + payload base for a slot, whichever file it lives in. */
function carTarget(index) {
  if (isGarageSlot(index)) {
    if (!state.garageBytes) return null;
    return { index, bytes: state.garageBytes, base: N.garageBase(index), garage: true };
  }
  if (!state.save) return null;
  return { index, bytes: state.save.bytes, base: N.careerBase(index), garage: false };
}

/* GARAGE.DAT is parsed at load; re-read it after a write so the table shows the
   new car order. */
function refreshGarage() {
  if (!state.garageBytes || !state.garage) return;
  const parsed = N.readGarage(state.garageBytes);
  if (!parsed) return;
  parsed.fingerprint = state.garage.fingerprint;
  state.garage = parsed;
}

function carCard(slot) {
  const status = carState(slot);
  const label = slot.used ? N.carLabel(slot.carType) : null;
  const asset = slot.used ? N.carName(slot.carType) : null;
  const card = document.createElement('article');
  card.className = slot.used ? 'car-card' : 'car-card car-card--empty';
  if (slot.used) {
    card.dataset.slot = String(slot.index);
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `Tune ${label || 'car'} in bay ${slot.index}`);
    card.title = `${asset || 'unknown car'} · ${N.hex(slot.carType, 8)} · key ${N.hex(slot.carKey, 8)}`;
  }

  const top = document.createElement('div');
  top.className = 'car-card__top';
  const num = document.createElement('span');
  num.className = 'car-card__slot';
  num.textContent = String(slot.index).padStart(2, '0');
  const stateEl = document.createElement('span');
  stateEl.className = `car-card__state ${status === 'owned' ? 'is-owned' : status === 'empty' ? 'is-empty' : 'is-warn'}`;
  stateEl.textContent = status;
  top.append(num, stateEl);

  const art = document.createElement('div');
  art.className = 'car-card__art';
  art.innerHTML = slot.used ? blueprintFor(asset) : BLUEPRINT_EMPTY;

  const name = document.createElement('div');
  name.className = 'car-card__name';
  name.textContent = slot.used ? (label || 'Unknown Vehicle') : 'Empty Bay';
  const assetEl = document.createElement('div');
  assetEl.className = 'car-card__asset';
  assetEl.textContent = slot.used ? (asset || 'Hash Not In Car Table') : 'No Car In This Slot';

  card.append(top, art, name, assetEl);

  if (!slot.used) {
    const foot = document.createElement('div');
    foot.className = 'car-card__foot';
    foot.textContent = 'Empty Bay';
    card.appendChild(foot);
    return card;
  }

  const stats = carStats(slot.index);
  if (stats) {
    const statsBox = document.createElement('div');
    statsBox.className = 'car-card__stats';
    statsBox.append(
      statRow('speed', 'Top Speed', stats.topSpeed),
      statRow('acceleration', 'Acceleration', stats.acceleration),
      statRow('handling', 'Handling', stats.handling),
    );
    card.appendChild(statsBox);
  }

  const detail = carDetail(slot.index);
  const foot = document.createElement('div');
  foot.className = 'car-card__foot';
  const widebody = widebodyFor(asset);
  const currentKit = widebody && widebody.kits.find((kit) => kit.hash === currentWidebodyHash(slot.index));
  const summary = (detail
    ? `${detail.parts}/170 Parts · ${detail.uniques}/9 Uniques`
    : 'No Record') + (currentKit ? ` · ${currentKit.name} Widebody` : '');
  foot.append(
    tuneNode('span', '', summary),
    tuneNode('span', 'car-card__go', 'Open Tune'),
  );
  card.appendChild(foot);
  return card;
}

function groupRow(label) {
  const div = document.createElement('div');
  div.className = 'group';
  div.textContent = label;
  return div;
}

function toggleRow(label, expandable) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'empty-latch';
  if (expandable) button.dataset.toggleEmpty = '1';
  button.textContent = label;
  return button;
}

/* "9-25" / "9, 11-13" — keeps the empty tail on one line. */
function rangeLabel(nums) {
  if (!nums.length) return '';
  const parts = [];
  let start = nums[0];
  let prev = nums[0];
  for (let i = 1; i < nums.length; i++) {
    if (nums[i] === prev + 1) {
      prev = nums[i];
      continue;
    }
    parts.push(start === prev ? `${start}` : `${start}-${prev}`);
    start = prev = nums[i];
  }
  parts.push(start === prev ? `${start}` : `${start}-${prev}`);
  return parts.join(', ');
}

function renderReport() {
  const save = state.save;
  if (!save) {
    el.report.hidden = true;
    if (state.view === 'tuning') renderTuning();
    return;
  }
  el.report.hidden = state.view !== 'editor';

  const isZip = state.kind === 'zip';
  const rename = pendingRename();
  el.reportTitle.textContent = isZip ? (rename ? rename.profile : state.entry.name) : state.file.name;
  el.reportMeta.textContent = isZip
    ? `backup · ${state.zip.entries.length} entries${rename ? ' · renames on export' : ''}`
    : 'bare profile';

  const c = save.checksums();
  const ok = c.a && c.b && c.h;
  const career = save.slots();
  const garage = state.garage;
  const garageSlots = garage && garage.slots ? garage.slots : [];
  const all = career.concat(garageSlots);
  const careerUsed = career.filter((s) => s.used).length;
  const garageUsed = garageSlots.filter((s) => s.used).length;
  const used = careerUsed + garageUsed;

  const rows = [
    kvRow('file', `career save · ${save.size.toLocaleString('en-US')} B · compat ${N.hex(save.compat, 3)}`),
    kvRow('blocks', `A ${save.lenA} · B ${save.lenB}`),
    kvRow('checksums', crcCell(c), ok ? 'v--ok' : 'v--warn'),
    kvRow('driver', save.name || '(empty)'),
    kvRow('stage', `${save.stage} · ${N.STAGE_NAMES[save.stage] || 'unknown'}`),
    kvRow('progress', `${save.stages().filter(Boolean).length} / ${save.stages().length} stages complete`),
    kvRow('money', N.moneyText(save.money), 'v--money'),
    kvRow('events', `${save.events} active entries`),
    kvRow('cars', garageSlots.length
      ? `${used} / ${all.length} in use · ${careerUsed} career · ${garageUsed} garage`
      : `${careerUsed} / ${career.length} in use`),
  ];

  if (garage && garage.version) {
    const shape = `${garage.count} × ${garage.recordLength} B`;
    const paired = garage.fingerprint === N.garageFingerprint(save.bytes);
    const pairing = paired ? 'paired' : (state.garageBytes ? 're-links on export' : 'stale fingerprint');
    rows.push(kvRow('garage', `v${garage.version} · ${shape} · ${pairing}`, paired ? '' : 'v--warn'));
  } else if (garage && garage.error) {
    rows.push(kvRow('garage', `unusable: ${garage.error}`, 'v--warn'));
  } else {
    rows.push(kvRow('garage', 'no GARAGE.DAT in this save', 'v--idle'));
  }

  el.kvBody.replaceChildren(...rows);

  el.carsHead.textContent = garageSlots.length
    ? `Cars · ${used} of ${all.length} in use`
    : `Cars · ${careerUsed} of ${career.length} in use`;

  const body = [];

  const addGroup = (label, list) => {
    body.push(groupRow(label));
    const empty = list.filter((s) => !s.used);
    const grid = document.createElement('div');
    grid.className = 'car-grid';
    for (const slot of list) {
      if (slot.used) grid.appendChild(carCard(slot));
    }
    if (state.showEmpty) {
      for (const slot of empty) grid.appendChild(carCard(slot));
    }
    body.push(grid);
    if (!empty.length) return;
    body.push(toggleRow(
      state.showEmpty
        ? `Hide ${empty.length} Empty Bay${empty.length === 1 ? '' : 's'}`
        : `Show ${empty.length} Empty Bay${empty.length === 1 ? '' : 's'} · Slots ${rangeLabel(empty.map((s) => s.index))}`,
      true,
    ));
  };

  addGroup(`career save · slots 1-${career.length}`, career);
  if (garageSlots.length) {
    addGroup(
      `garage file · slots ${N.GARAGE_FIRST_SLOT}-${N.GARAGE_FIRST_SLOT + garageSlots.length - 1}`,
      garageSlots,
    );
  }
  el.carsBody.replaceChildren(...body);
}

/* ---------- editor ---------- */
function updateDrop() {
  const on = !!state.save;
  el.drop.classList.toggle('is-compact', on);
  el.dropText.textContent = on
    ? 'Load another profile or backup'
    : 'Load a career profile or a full backup';
  el.dropHint.textContent = on ? 'Click to browse — profile or .zip' : 'Click to browse — profile or .zip';
  el.dropHint.hidden = false;
}

/* The garage and the tune bench are separate views; a car card opens the
   bench, and its back button returns to the garage. */
function applyView() {
  updateDrop();
  const ready = !!state.save;
  el.report.hidden = !(ready && state.view === 'editor');
  el.editor.hidden = !(ready && state.view === 'editor');
  el.tuning.hidden = state.view !== 'tuning';
  if (state.view === 'tuning') renderTuning();
}

function setView(view) {
  state.view = view === 'tuning' ? 'tuning' : 'editor';
  applyView();
}

function openTuning(index) {
  state.tuneCar = index;
  state.tuneEvent = 0;
  setView('tuning');
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
}

/* The stage is a small digital display with two physical step buttons. */
function syncStageScreen() {
  const value = Math.max(0, Math.min(6, Number(el.stage.value) || 0));
  if (el.stageValue) el.stageValue.textContent = String(value).padStart(2, '0');
  if (el.stageName) el.stageName.textContent = N.STAGE_SHORT[value] || '';
}

function showEditor(on) {
  if (on) {
    const save = state.save;
    el.money.value = String(save.money);
    el.name.value = save.name;
    el.stage.value = String(save.stage);
    for (const input of [el.money, el.name, el.stage]) input.classList.remove('is-dirty');
    syncStageScreen();
    updateStatus();
  }
  applyView();
}

function updateStatus() {
  const save = state.save;
  if (!save) {
    el.statusFile.textContent = 'No file loaded';
    el.statusCrc.textContent = 'CRC —';
    el.statusCrc.className = 'status__item';
    el.pending.textContent = '';
    return;
  }
  const label = state.kind === 'zip' ? state.entry.name : state.file.name;
  const c = save.checksums();
  const ok = c.a && c.b && c.h;
  el.statusFile.textContent = label;
  el.statusCrc.textContent = ok ? 'CRC ok' : 'CRC BAD';
  el.statusCrc.className = `status__item ${ok ? 'is-ok' : 'is-bad'}`;

  const ranges = N.changedRanges(state.original, save.bytes);
  const total = ranges.reduce((n, [s, e]) => n + (e - s), 0);
  const garageChanged = state.garageBytes && state.garageOriginal
    ? N.changedRanges(state.garageOriginal, state.garageBytes).reduce((n, [s, e]) => n + (e - s), 0)
    : 0;
  const bits = [];
  if (total) bits.push(`${total} B in the save · ${ranges.map(([s, e]) => `${N.hex(s, 5)}+${e - s}`).join(' ')}`);
  if (garageChanged) bits.push(`${garageChanged} B in GARAGE.DAT`);
  el.pending.textContent = bits.length ? bits.join(' · ') : 'No changes';
}

function resetState() {
  state.file = null;
  state.kind = null;
  state.zip = null;
  state.entry = null;
  state.garage = null;
  state.garageBytes = null;
  state.garageOriginal = null;
  state.garageEntry = null;
  state.original = null;
  state.save = null;
  state.showEmpty = false;
  state.view = 'editor';
  state.tuneCar = null;
  state.tuneEvent = 0;
}

function commit(label, apply, opts = {}) {
  const save = state.save;
  if (!save) return false;
  try {
    apply(save);
    save.fixChecksums();
    const c = save.checksums();
    if (!(c.a && c.b && c.h)) throw new N.SaveError('checksums failed to settle');
    const ranges = N.changedRanges(state.original, save.bytes);
    const total = ranges.reduce((n, [s, e]) => n + (e - s), 0);

    const carsIntact = sameRegion(state.original, save.bytes, CAR_RECORDS);
    const fpIntact = state.garage && state.garage.fingerprint !== undefined
      ? N.garageFingerprint(save.bytes) === state.garage.fingerprint
      : null;

    say(label, 'ok');
    say(`Checksums settled · ${N.crcText(c)}`, 'dim');
    if (opts.car) {
      const relink = state.garageBytes ? ' · garage fingerprint re-links on export' : '';
      say(`Car record written${relink}`, 'dim');
    } else if (carsIntact) {
      say(
        `Cars untouched · 0x5868..0x8022`
        + (fpIntact === null ? '' : ` · garage ${fpIntact ? 'still paired' : 'FINGERPRINT CHANGED'}`),
        'dim',
      );
    } else {
      say('CARS CHANGED unexpectedly — do not export this file', 'err');
    }
    if (total) say(`${total} B differ from the file you loaded`, 'dim');
    renderReport();
    updateStatus();
    if (opts.rerenderTuning !== false && state.view === 'tuning') renderTuning();
    return true;
  } catch (err) {
    say(err.message, 'err');
    return false;
  }
}

/* ---------- tuning ---------- */
function bytesToHex(bytes) {
  let out = '';
  for (const b of bytes) out += b.toString(16).padStart(2, '0');
  return out;
}

function hexToBytes(hex) {
  const out = new Uint8Array(hex.length >> 1);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
  return out;
}

function tuneNode(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

function tuneButton(act, text, title, variant = '', iconKey = '') {
  const button = tuneNode('button', `btn btn--compact${variant ? ` ${variant}` : ''}`);
  button.type = 'button';
  button.dataset.tuneAct = act;
  if (title) button.title = title;
  if (iconKey) button.appendChild(iconNode(iconKey));
  button.appendChild(tuneNode('span', '', text));
  return button;
}

/* One named byte in a 41-byte setup: fader + exact LCD entry. */
function tuneControl(index, label, value, iconKey = 'generic') {
  const wrap = tuneNode('label', 'tune-field');
  const name = tuneNode('span', 'tune-field__name');
  name.title = label;
  name.append(iconNode(iconKey), tuneNode('span', 'tune-field__text', label));
  const track = tuneNode('span', 'tune-field__track');
  const range = document.createElement('input');
  range.type = 'range';
  range.min = '0';
  range.max = String(N.MAX_TUNE_BYTE);
  range.step = '1';
  range.value = String(value);
  range.className = 'tune-range';
  range.dataset.tuneIndex = String(index);
  range.setAttribute('aria-label', label);
  track.appendChild(range);
  const number = document.createElement('input');
  number.type = 'number';
  number.min = '0';
  number.max = String(N.MAX_TUNE_BYTE);
  number.step = '1';
  number.value = String(value);
  number.className = 'tune-num';
  number.dataset.tuneIndex = String(index);
  number.setAttribute('aria-label', `${label} byte`);
  wrap.append(name, track, number);
  return wrap;
}

/* ---------- 9-point curve editor ---------- */
const SVG_NS = 'http://www.w3.org/2000/svg';

function tuneCurve(curve, values, iconKey) {
  const rack = tuneNode('section', 'rack rack--curve');
  const title = tuneNode('h3', 'rack__title');
  title.append(iconNode(iconKey), tuneNode('span', '', curve.label));
  rack.appendChild(title);

  const box = tuneNode('div', 'curve');
  box.dataset.curveOffset = String(curve.offset);

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 360 170');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `${curve.label} graph`);
  svg.classList.add('curve__svg');

  const left = 28;
  const right = 14;
  const top = 14;
  const bottom = 30;
  const w = 360 - left - right;
  const h = 170 - top - bottom;
  const x = (i) => left + (i / (N.CURVE_POINTS - 1)) * w;
  const y = (v) => top + (1 - v / N.MAX_TUNE_BYTE) * h;

  const svgEl = (tag, attrs, cls, text) => {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(attrs || {})) node.setAttribute(key, String(value));
    if (cls) node.setAttribute('class', cls);
    if (text !== undefined) node.textContent = text;
    return node;
  };

  for (const v of [0, 50, 100, 150, 200]) {
    svg.appendChild(svgEl('line', { x1: left, x2: left + w, y1: y(v), y2: y(v) }, v === 100 ? 'curve__grid curve__grid--mid' : 'curve__grid'));
    svg.appendChild(svgEl('text', { x: left - 6, y: y(v) + 3, 'text-anchor': 'end' }, 'curve__axis', String(v)));
  }
  for (let i = 0; i < N.CURVE_POINTS; i++) {
    svg.appendChild(svgEl('line', { x1: x(i), x2: x(i), y1: top, y2: top + h }, 'curve__grid curve__grid--v'));
    svg.appendChild(svgEl('text', { x: x(i), y: 166, 'text-anchor': 'middle' }, 'curve__axis', String(i + 1)));
  }

  const area = svgEl('path', {}, 'curve__area');
  const line = svgEl('polyline', {}, 'curve__line');
  svg.append(area, line);

  const handles = [];
  const dots = [];
  for (let i = 0; i < N.CURVE_POINTS; i++) {
    const group = svgEl('g', {}, 'curve__handle');
    group.dataset.point = String(i);
    group.appendChild(svgEl('circle', { r: 12 }, 'curve__hit'));
    const dot = svgEl('circle', { r: 4.5 }, 'curve__dot');
    group.appendChild(dot);
    svg.appendChild(group);
    handles.push(group);
    dots.push(dot);
  }
  box.appendChild(svg);

  const valuesRow = tuneNode('div', 'curve__values');
  const inputs = [];
  for (let i = 0; i < N.CURVE_POINTS; i++) {
    const cell = tuneNode('label', 'curve__cell');
    cell.appendChild(tuneNode('span', 'curve__cell-label', String(i + 1)));
    const num = document.createElement('input');
    num.type = 'number';
    num.min = '0';
    num.max = String(N.MAX_TUNE_BYTE);
    num.step = '1';
    num.value = String(values[i]);
    num.className = 'curve__num';
    num.dataset.curveByte = String(curve.offset + i);
    num.setAttribute('aria-label', `${curve.label} point ${i + 1}`);
    cell.appendChild(num);
    valuesRow.appendChild(cell);
    inputs.push(num);
  }
  box.appendChild(valuesRow);
  rack.appendChild(box);

  const render = () => {
    line.setAttribute('points', values.map((v, i) => `${x(i)},${y(v)}`).join(' '));
    const path = [`M${x(0)},${y(values[0])}`]
      .concat(values.slice(1).map((v, i) => `L${x(i + 1)},${y(v)}`))
      .join(' ');
    area.setAttribute('d', `${path} L${x(N.CURVE_POINTS - 1)},${top + h} L${x(0)},${top + h} Z`);
    dots.forEach((dot, i) => {
      dot.setAttribute('cx', x(i));
      dot.setAttribute('cy', y(values[i]));
    });
    inputs.forEach((num, i) => {
      if (Number(num.value) !== values[i]) num.value = String(values[i]);
    });
  };

  const setPoint = (i, value) => {
    values[i] = Math.max(0, Math.min(N.MAX_TUNE_BYTE, Math.round(Number(value) || 0)));
    render();
  };

  const commitPoint = (i) => {
    const done = commitTuneField(curve.offset + i, values[i]);
    if (!done) renderTuning();
  };

  svg.addEventListener('pointerdown', (event) => {
    const handle = event.target.closest('.curve__handle');
    if (!handle) return;
    event.preventDefault();
    const i = Number(handle.dataset.point);
    const ctm = svg.getScreenCTM();
    if (!ctm) return;
    const inverse = ctm.inverse();
    const point = svg.createSVGPoint();
    const update = (ev) => {
      point.x = ev.clientX;
      point.y = ev.clientY;
      const local = point.matrixTransform(inverse);
      setPoint(i, ((top + h - local.y) / h) * N.MAX_TUNE_BYTE);
    };
    update(event);
    const move = (ev) => update(ev);
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      commitPoint(i);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up, { once: true });
  });

  inputs.forEach((num, i) => {
    num.addEventListener('input', () => {
      if (num.value === '') return;
      setPoint(i, num.value);
    });
    num.addEventListener('change', () => {
      if (num.value === '') {
        num.value = String(values[i]);
        return;
      }
      setPoint(i, num.value);
      commitPoint(i);
    });
  });

  render();
  return rack;
}

function tuningSlots() {
  return allSlots().filter((slot) => slot.used);
}

function renderTuning() {
  const body = el.tuningBody;
  body.replaceChildren();

  if (!state.save) {
    const empty = tuneNode('div', 'tune-empty');
    empty.append(
      tuneNode('p', '', 'Load a save first — the tuning bench reads the same car records as the garage.'),
      tuneButton('go-editor', 'Back to Garage', 'Return to the garage grid', '', 'grid'),
    );
    body.appendChild(empty);
    return;
  }

  const slots = tuningSlots();
  if (!slots.length) {
    body.appendChild(tuneNode('p', 'tune-empty', 'This save has no cars in use.'));
    return;
  }
  if (!state.tuneCar || !slots.some((slot) => slot.index === state.tuneCar)) {
    state.tuneCar = slots[0].index;
  }
  if (!(state.tuneEvent >= 0 && state.tuneEvent < N.SETUP_COUNT)) state.tuneEvent = 0;

  const slot = slots.find((s) => s.index === state.tuneCar);
  const tune = carTune(slot.index);
  if (!tune) {
    body.appendChild(tuneNode('p', 'tune-empty', `Bay ${slot.index} has no readable car record.`));
    return;
  }

  const setup = tune.setups[state.tuneEvent];
  const bytes = setup.bytes;
  const target = carTarget(slot.index);
  const where = isGarageSlot(slot.index) ? 'GARAGE.DAT' : 'career save';
  const handle = target ? N.slotHandle(target.bytes, target.base) : 0;

  const toolbar = tuneNode('div', 'tune__toolbar');
  const carField = tuneNode('label', 'field');
  carField.appendChild(tuneNode('span', 'field__label', 'Car'));
  const carSelect = document.createElement('select');
  carSelect.className = 'select';
  carSelect.id = 'tune-car';
  carSelect.setAttribute('aria-label', 'Car to tune');
  for (const optionSlot of slots) {
    const option = document.createElement('option');
    option.value = String(optionSlot.index);
    option.textContent = `${optionSlot.index} · ${N.carLabel(optionSlot.carType) || 'unknown'}`;
    carSelect.appendChild(option);
  }
  carSelect.value = String(slot.index);
  carField.appendChild(carSelect);
  toolbar.appendChild(carField);
  toolbar.appendChild(tuneNode(
    'span',
    'tune__meta',
    `Bay ${slot.index} · ${where} · handle ${N.hex(handle, 8)}`,
  ));
  body.appendChild(toolbar);

  const tabs = tuneNode('div', 'tune__tabs');
  tabs.setAttribute('role', 'tablist');
  N.SETUP_NAMES.forEach((name, index) => {
    const tab = tuneNode('button', `tune-tab${index === state.tuneEvent ? ' is-active' : ''}`, name);
    tab.type = 'button';
    tab.dataset.tuneEvent = String(index);
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-selected', index === state.tuneEvent ? 'true' : 'false');
    tabs.appendChild(tab);
  });
  body.appendChild(tabs);

  const info = tuneNode(
    'div',
    'tune__info',
    `Event ${state.tuneEvent + 1}/${N.SETUP_COUNT} · ${N.SETUP_SIZE} bytes · 100 = stock · range 0..${N.MAX_TUNE_BYTE}`,
  );
  body.appendChild(info);

  const readout = tuneNode('div', 'tune__readout');
  readout.appendChild(tuneNode('span', 'tune__readout-label', 'Raw'));
  const raw = tuneNode(
    'code',
    'tune-raw',
    bytes.map((b) => b.toString(16).padStart(2, '0')).join(' '),
  );
  raw.id = 'tune-raw';
  raw.title = `Car record +0x354 + ${state.tuneEvent} * ${N.SETUP_SIZE}`;
  readout.appendChild(raw);
  body.appendChild(readout);

  const groups = tuneNode('div', 'tune__groups');
  for (const group of N.TUNE_GROUPS) {
    const fields = N.TUNE_FIELDS.filter((field) => field.group === group.key);
    if (!fields.length) continue;
    const icon = GROUP_ICON[group.key] || 'generic';
    const rack = tuneNode('section', 'rack');
    const title = tuneNode('h3', 'rack__title');
    title.append(iconNode(icon), tuneNode('span', '', group.label));
    rack.appendChild(title);
    const grid = tuneNode('div', 'fader-grid');
    for (const field of fields) {
      grid.appendChild(tuneControl(field.index, field.label, bytes[field.index], icon));
    }
    rack.appendChild(grid);
    groups.appendChild(rack);
  }

  for (const curve of N.TUNE_CURVES) {
    const values = [];
    for (let i = 0; i < N.CURVE_POINTS; i++) values.push(bytes[curve.offset + i]);
    groups.appendChild(tuneCurve(curve, values, curve.key === 'ecu' ? 'ecu' : 'turbo'));
  }
  body.appendChild(groups);

  const actions = tuneNode('div', 'tune-actions');
  actions.append(
    tuneButton('event-stock', 'Stock Setup', 'All 41 bytes of this event to 100', '', 'reset'),
    tuneButton('event-max', 'Max Curve', 'ECU and turbo points of this event to 200', '', 'curve'),
    tuneButton('event-ramp', 'Ramp Curve', 'ECU and turbo rise from 100 to 200 across the 9 points', '', 'curve'),
    tuneButton('event-copy-all', 'Copy To All Events', "Write this event's 41 bytes into all five setups", '', 'copy'),
    tuneButton('all-stock', 'All Events Stock', 'Set all five 41-byte setups to 100', '', 'reset'),
    tuneButton('download-file', 'Export', 'Save the edited profile or backup zip', 'btn--primary', 'download'),
  );
  body.appendChild(actions);

  const uniqueValues = carUniques(slot.index) || [];
  const uniqueCount = uniqueValues.filter(Boolean).length;
  const uniqueRow = tuneNode('div', 'tune-row');
  uniqueRow.append(
    tuneNode('span', 'tune-row__key', 'Unique'),
    tuneNode('span', 'tune-row__value', `${uniqueCount}/${N.UNIQUE_PERF_PARTS.length}`),
  );
  for (const part of N.UNIQUE_PERF_PARTS) {
    const on = !!uniqueValues[part.index];
    const toggle = tuneNode('button', `toggle${on ? ' is-on' : ''}`);
    toggle.type = 'button';
    toggle.dataset.tuneAct = 'unique';
    toggle.dataset.uniqueIndex = String(part.index);
    toggle.setAttribute('aria-pressed', on ? 'true' : 'false');
    toggle.title = `${on ? 'Clear' : 'Set'} the ${part.label} unique performance flag for this car`;
    const track = tuneNode('span', 'toggle__track');
    track.setAttribute('aria-hidden', 'true');
    track.appendChild(tuneNode('span', 'toggle__knob'));
    toggle.append(track, iconNode(part.key), tuneNode('span', 'toggle__label', part.label));
    uniqueRow.appendChild(toggle);
  }
  body.appendChild(uniqueRow);

  const presetRow = tuneNode('div', 'tune-row');
  presetRow.appendChild(tuneNode('span', 'tune-row__key', 'Preset'));
  presetRow.appendChild(tuneButton('tune-save', 'Save', 'Store this car’s tuning block in this browser', '', 'save'));
  const presetSelect = document.createElement('select');
  presetSelect.className = 'select';
  presetSelect.id = 'tune-preset';
  const names = Object.keys(state.tunes);
  const none = document.createElement('option');
  none.value = '';
  none.textContent = names.length ? 'Apply preset…' : 'No presets yet';
  presetSelect.appendChild(none);
  for (const name of names) {
    const option = document.createElement('option');
    option.value = name;
    option.textContent = name;
    presetSelect.appendChild(option);
  }
  presetSelect.disabled = names.length === 0;
  presetRow.appendChild(presetSelect);
  body.appendChild(presetRow);

  const perf = carPerformance(slot.index);
  const unlock = carUnlock(slot.index);
  if (perf && unlock) {
    const partsRow = tuneNode('div', 'tune-row');
    partsRow.append(
      tuneNode('span', 'tune-row__key', 'Parts'),
      tuneNode('span', 'tune-row__value',
        `${perf.bought}/${perf.buyable} owned · ${unlock.total}/${unlock.size} unlocked · body ${unlock.body}/${N.UNLOCK_SIZES.body}`),
      tuneButton('unlock-all', 'Unlock All Parts',
        'Own every part, equip the extreme performance package and set all nine unique dwords', 'btn--primary', 'star'),
      tuneButton('equip-extreme', 'Equip Extreme',
        'Enable every active performance flag and set all nine uniques, leaving ownership as is', '', 'engine'),
      tuneButton('unlock-body', 'Body Kits',
        'Write 0xFF to the body-part unlock bytes: every body kit this car can take becomes bought', '', 'body'),
      tuneButton('unlock-every-car', 'All Cars',
        'Own and equip every car in use (career save + GARAGE.DAT)', '', 'grid'),
    );
    body.appendChild(partsRow);
  }

  const widebody = widebodyFor(N.carName(slot.carType));
  if (widebody) {
    const currentHash = currentWidebodyHash(slot.index);
    const currentKit = widebody.kits.find((kit) => kit.hash === currentHash);
    const row = tuneNode('div', 'tune-row');
    const key = tuneNode('span', 'tune-row__key');
    key.append(iconNode('body'), tuneNode('span', '', 'Widebody'));
    row.appendChild(key);
    const select = document.createElement('select');
    select.className = 'select';
    select.id = 'tune-widebody';
    if (!currentKit) {
      const placeholder = document.createElement('option');
      placeholder.value = '';
      placeholder.selected = true;
      placeholder.textContent = 'Not equipped';
      select.appendChild(placeholder);
    }
    for (const kit of widebody.kits) {
      const option = document.createElement('option');
      option.value = kit.name;
      option.textContent = kit.name;
      select.appendChild(option);
    }
    if (currentKit) select.value = currentKit.name;
    row.appendChild(select);
    row.appendChild(tuneNode(
      'span',
      'tune-row__value',
      currentKit ? `Equipped: ${currentKit.name}` : `${widebody.kits.length} kits available`,
    ));
    body.appendChild(row);
  }

  body.appendChild(tuneNode(
    'p',
    'tune-note',
    '0 is the low end, 100 is stock, 200 is the high end. The two 9-point curves are the ECU and turbo maps; '
    + 'the other 23 bytes are suspension, gearing, nitrous, tyres/brakes and aero. '
    + 'The Unique switches toggle the nine outrun performance categories; the parts buttons write the 420-byte '
    + 'unlock table so parts are already bought (body kits and widebody included) instead of merely fitted.',
  ));
}

/* ---------- tuning writes ---------- */
/* Garage records live in GARAGE.DAT, which has no checksums of its own. The
   career fingerprint hashes only the career save, so a garage write needs no
   re-link - it just has to travel in the rebuilt archive. */
function commitGarage(label, mutate, opts = {}) {
  if (!state.garageBytes || !state.garageEntry) {
    say('This save has no GARAGE.DAT.', 'err');
    return false;
  }
  try {
    const bytes = state.garageBytes.slice();
    mutate(bytes);
    state.garageBytes = bytes;
    say(label, 'ok');
    say('GARAGE.DAT written (that file carries no checksums).', 'dim');
    if (state.garageOriginal) {
      const changed = N.changedRanges(state.garageOriginal, bytes).reduce((n, [s, e]) => n + (e - s), 0);
      if (changed) say(`${changed} B differ in GARAGE.DAT`, 'dim');
    }
    renderReport();
    updateStatus();
    if (opts.rerenderTuning !== false && state.view === 'tuning') renderTuning();
    return true;
  } catch (err) {
    say(err.message, 'err');
    return false;
  }
}

function applyCarWrite(label, mutate, opts = {}) {
  const target = carTarget(state.tuneCar);
  if (!target) {
    say('Select a car first.', 'err');
    return false;
  }
  if (target.garage) return commitGarage(label, (bytes) => mutate(bytes, target.base), opts);
  return commit(label, (save) => mutate(save.bytes, target.base), { car: true, ...opts });
}

/* Unlock writes touch both files: run the same mutation over every car in use,
   then rebuild the career checksums once and carry the edited garage along. */
function applyEveryCar(label, mutate, opts = {}) {
  const save = state.save;
  if (!save) return false;
  try {
    const saveBefore = save.bytes.slice();
    const garageBefore = state.garageBytes ? state.garageBytes.slice() : null;
    let cars = 0;
    for (const slot of allSlots()) {
      if (!slot.used) continue;
      const target = carTarget(slot.index);
      if (!target) continue;
      mutate(target.bytes, target.base, slot);
      cars += 1;
    }
    const saveChanged = N.changedRanges(saveBefore, save.bytes).length > 0;
    if (saveChanged) save.fixChecksums();
    const checks = save.checksums();
    if (!(checks.a && checks.b && checks.h)) throw new N.SaveError('checksums failed to settle');
    const garageChanged = garageBefore
      ? N.changedRanges(garageBefore, state.garageBytes).length > 0
      : false;
    if (garageChanged) refreshGarage();
    say(label, 'ok');
    say(`${cars} car${cars === 1 ? '' : 's'} · ${N.crcText(checks)}`, 'dim');
    const parts = [];
    if (saveChanged) parts.push('career save written');
    if (garageChanged) parts.push('GARAGE.DAT written');
    if (parts.length) {
      say(`${parts.join(' · ')}${saveChanged && state.garageBytes ? ' · fingerprint re-links on export' : ''}`, 'dim');
    }
    renderReport();
    updateStatus();
    if (opts.rerenderTuning !== false && state.view === 'tuning') renderTuning();
    return true;
  } catch (err) {
    say(err.message, 'err');
    return false;
  }
}

function currentTune() {
  return state.tuneCar ? carTune(state.tuneCar) : null;
}

function currentSetupBytes() {
  const tune = currentTune();
  if (!tune) return null;
  return Uint8Array.from(tune.setups[state.tuneEvent].bytes);
}

function updateTuneRaw() {
  const raw = document.getElementById('tune-raw');
  const tune = currentTune();
  if (!raw || !tune) return;
  const bytes = tune.setups[state.tuneEvent].bytes;
  raw.textContent = bytes.map((b) => b.toString(16).padStart(2, '0')).join(' ');
}

function commitTuneField(index, value) {
  if (!state.tuneCar) return false;
  const setup = currentSetupBytes();
  if (!setup || !(index >= 0 && index < N.SETUP_SIZE)) return false;
  const byte = Math.max(0, Math.min(N.MAX_TUNE_BYTE, Math.round(Number(value) || 0)));
  if (setup[index] === byte) return true;
  setup[index] = byte;
  const label = `${N.SETUP_NAMES[state.tuneEvent]} · byte ${index} = ${byte} · bay ${state.tuneCar}`;
  const done = applyCarWrite(
    label,
    (bytes, base) => N.writeSetupAt(bytes, base, state.tuneEvent, setup),
    { rerenderTuning: false },
  );
  if (done) updateTuneRaw();
  return done;
}

function handleTuneAct(act, node) {
  if (act === 'go-editor') {
    setView('editor');
    return;
  }
  if (act === 'download-file') {
    download();
    return;
  }
  if (!state.save || !state.tuneCar) return;
  if (act === 'tune-save') {
    saveTunePreset(state.tuneCar);
    return;
  }
  if (act === 'unique') {
    const index = Number(node && node.dataset.uniqueIndex);
    const target = carTarget(state.tuneCar);
    if (!target || !(index >= 0 && index < N.UNIQUE_PERF_PARTS.length)) return;
    const wasOn = N.readUniqueAt(target.bytes, target.base, index);
    applyCarWrite(
      `Unique ${N.UNIQUE_PERF_PARTS[index].label} ${wasOn ? 'off' : 'on'} · bay ${state.tuneCar}`,
      (bytes, base) => N.setUniqueAt(bytes, base, index, !wasOn),
    );
    return;
  }
  if (act === 'unlock-every-car') {
    applyEveryCar('Unlocked and equipped every car', (bytes, base, slot) => {
      N.unlockAllAt(bytes, base);
      N.equipExtremeAt(bytes, base);
      const widebody = widebodyFor(slot.used ? N.carName(slot.carType) : null);
      if (widebody) N.equipWidebodyAt(bytes, base, widebody.kits[widebody.kits.length - 1]);
    });
    return;
  }
  if (act === 'equip-extreme') {
    let families = 0;
    const done = applyCarWrite(`Extreme package equipped · bay ${state.tuneCar}`, (bytes, base) => {
      families = N.equipExtremeAt(bytes, base);
    });
    if (done) say(`${families} active performance flags and 9 uniques equipped`, 'dim');
    return;
  }

  const slotIndex = state.tuneCar;
  const setupIndex = state.tuneEvent;
  const setup = currentSetupBytes();
  if (!setup && act !== 'unlock-all' && act !== 'unlock-body') return;

  if (act === 'event-stock') {
    setup.fill(N.NEUTRAL_BYTE);
    applyCarWrite(
      `${N.SETUP_NAMES[setupIndex]} · stock setup · bay ${slotIndex}`,
      (bytes, base) => N.writeSetupAt(bytes, base, setupIndex, setup),
    );
  } else if (act === 'event-max') {
    for (const curve of N.TUNE_CURVES) {
      for (let i = 0; i < N.CURVE_POINTS; i++) setup[curve.offset + i] = N.MAX_TUNE_BYTE;
    }
    applyCarWrite(
      `${N.SETUP_NAMES[setupIndex]} · max curve · bay ${slotIndex}`,
      (bytes, base) => N.writeSetupAt(bytes, base, setupIndex, setup),
    );
  } else if (act === 'event-ramp') {
    const step = (N.MAX_TUNE_BYTE - N.NEUTRAL_BYTE) / (N.CURVE_POINTS - 1);
    for (const curve of N.TUNE_CURVES) {
      for (let i = 0; i < N.CURVE_POINTS; i++) {
        setup[curve.offset + i] = Math.round(N.NEUTRAL_BYTE + step * i);
      }
    }
    applyCarWrite(
      `${N.SETUP_NAMES[setupIndex]} · ramp curve · bay ${slotIndex}`,
      (bytes, base) => N.writeSetupAt(bytes, base, setupIndex, setup),
    );
  } else if (act === 'event-copy-all') {
    const block = new Uint8Array(N.SETUP_COUNT * N.SETUP_SIZE);
    for (let s = 0; s < N.SETUP_COUNT; s++) block.set(setup, s * N.SETUP_SIZE);
    applyCarWrite(
      `${N.SETUP_NAMES[setupIndex]} copied to all events · bay ${slotIndex}`,
      (bytes, base) => N.writeTuneAt(bytes, base, block),
    );
  } else if (act === 'all-stock') {
    const block = new Uint8Array(N.SETUP_COUNT * N.SETUP_SIZE).fill(N.NEUTRAL_BYTE);
    applyCarWrite(
      `All event setups stock · bay ${slotIndex}`,
      (bytes, base) => N.writeTuneAt(bytes, base, block),
    );
  } else if (act === 'unlock-all') {
    let written = 0;
    let families = 0;
    let widebodyName = '';
    const done = applyCarWrite(`Unlocked and equipped all parts · bay ${slotIndex}`, (bytes, base) => {
      written = N.unlockAllAt(bytes, base);
      families = N.equipExtremeAt(bytes, base);
      const slotInfo = allSlots().find((s) => s.index === slotIndex);
      const widebody = widebodyFor(slotInfo && slotInfo.used ? N.carName(slotInfo.carType) : null);
      if (widebody) {
        const kit = widebody.kits[widebody.kits.length - 1];
        N.equipWidebodyAt(bytes, base, kit);
        widebodyName = kit.name;
      }
    });
    if (done) {
      say(`${written} unlock bytes · extreme package (${families} active flags) and 9 uniques equipped`
        + (widebodyName ? ` · widebody ${widebodyName}` : ''), 'dim');
    }
  } else if (act === 'unlock-body') {
    let written = 0;
    const done = applyCarWrite(`Unlocked body kits · bay ${slotIndex}`, (bytes, base) => {
      written = N.unlockCategoryAt(bytes, base, 'body');
    });
    if (done) say(`${written} body-part bytes set to FF · every body kit bought`, 'dim');
  }
}

function saveTunePreset(slotIndex) {
  const tune = carTune(slotIndex);
  if (!tune) return;
  const slots = [
    ...(state.save ? state.save.slots() : []),
    ...(state.garage && state.garage.slots ? state.garage.slots : []),
  ];
  const slot = slots.find((s) => s.index === slotIndex);
  if (!slot) return;
  const name = `${N.carLabel(slot.carType) || 'car'} · slot ${slotIndex}`;
  state.tunes[name] = {
    tune: bytesToHex(tune.block),
    uniques: tune.uniques.slice(),
  };
  try {
    localStorage.setItem(TUNES_KEY, JSON.stringify(state.tunes));
  } catch (err) {
    say(`Could not store the preset (${err.message}).`, 'err');
    return;
  }
  say(`Saved preset "${name}"`, 'ok');
  say('Kept in this browser · pick it from the tuning bench apply list.', 'dim');
  renderReport();
  if (state.view === 'tuning') renderTuning();
}

function applyTunePreset(name, slotIndex) {
  const preset = state.tunes[name];
  if (!preset) return;
  const block = hexToBytes(preset.tune);
  if (block.length !== N.SETUP_COUNT * N.SETUP_SIZE) {
    say(`Preset "${name}" is damaged.`, 'err');
    return;
  }
  const previous = state.tuneCar;
  state.tuneCar = slotIndex;
  applyCarWrite(`Applied preset "${name}" · bay ${slotIndex}`, (bytes, base) => {
    N.writeTuneAt(bytes, base, block);
    N.writeUniquesAt(bytes, base, preset.uniques);
  });
  state.tuneCar = previous;
}

/* ---------- download ---------- */
async function download() {
  const save = state.save;
  if (!save) return;
  try {
    if (state.kind === 'zip') {
      const replacements = new Map([[state.entry.name, save.bytes]]);
      let relinked = false;
      let garageDirty = false;
      let garageBytes = state.garageBytes;
      if (garageBytes && state.garageOriginal) {
        garageDirty = N.changedRanges(state.garageOriginal, garageBytes).length > 0;
      }
      if (garageBytes && state.garageEntry && state.garage && state.garage.fingerprint !== undefined) {
        const fingerprint = N.garageFingerprint(save.bytes);
        if (fingerprint !== state.garage.fingerprint) {
          garageBytes = N.writeGarageFingerprint(garageBytes, fingerprint);
          state.garage.fingerprint = fingerprint;
          garageDirty = true;
          relinked = true;
        }
      }
      if (garageDirty && state.garageEntry) {
        state.garageBytes = garageBytes;
        replacements.set(state.garageEntry, garageBytes);
      }
      const rename = pendingRename();
      if (rename && state.zip.entries.some((e) => e.name === rename.profile && e.name !== state.entry.name)) {
        say(`This backup already has a profile named "${rename.name}".`, 'err');
        return;
      }
      let renames = null;
      let companion = 0;
      if (rename) {
        const oldName = state.entry.name.split('/').slice(-1)[0];
        renames = new Map([[state.entry.name, rename.profile]]);
        if (state.garageEntry && rename.garage) renames.set(state.garageEntry, rename.garage);
        for (const e of state.zip.entries) {
          if (renames.has(e.name)) continue;
          const next = renamePath(e.name, oldName, rename.name);
          if (next !== e.name) renames.set(e.name, next);
        }

        /* The old name is also stored inside companion files: settings.ini's
           roam_name, autosave-profiles.txt, the mod's own text files, and
           zero-padded fields in gamefile.bin. Patch those contents too. */
        for (const e of state.zip.entries) {
          const isText = /\.(?:txt|ini|json)$/i.test(e.name);
          const isBin = /(?:^|\/)gamefile\.bin$/i.test(e.name);
          if (!isText && !isBin) continue;
          const bytes = replacements.get(e.name) || await N.entryBytes(state.zip, e);
          const next = isText
            ? N.replaceNameInText(bytes, oldName, rename.name)
            : N.replaceNameInBinary(bytes, oldName, rename.name);
          if (next) {
            replacements.set(e.name, next);
            companion += 1;
          }
        }
      }
      if (el.clearRoam.checked) {
        const settingsEntry = state.zip.entries.find((e) => /(^|\/)settings\.ini$/i.test(e.name));
        if (settingsEntry) {
          const bytes = replacements.get(settingsEntry.name) || await N.entryBytes(state.zip, settingsEntry);
          const cleared = N.clearRoamOverrides(bytes);
          if (cleared) {
            replacements.set(settingsEntry.name, cleared.bytes);
            say(`Cleared ${cleared.removed.join(', ')} from settings.ini`, 'ok');
          }
        }
      }
      const blob = N.buildZip(state.zip, replacements, renames);
      const name = state.file.name.replace(/\.zip$/i, '') + '-edited.zip';
      saveAs(blob, name);
      say(`Exported ${name}`, 'ok');
      say('Every other entry is copied through untouched.', 'dim');
      if (relinked) say('GARAGE.DAT fingerprint re-linked to the edited profile.', 'ok');
      if (garageDirty && !relinked) say('GARAGE.DAT carried through with its tuning edits.', 'ok');
      if (rename) {
        say(`Renamed ${renames.size} entr${renames.size === 1 ? 'y' : 'ies'} → ${rename.profile}`, 'ok');
        if (companion) say(`Replaced the old name inside ${companion} companion file(s).`, 'ok');
        for (const e of state.zip.entries) {
          const next = renames.get(e.name);
          if (next) e.name = next;
        }
        if (state.garageEntry && rename.garage) state.garageEntry = rename.garage;
        renderReport();
      }
    } else {
      const name = state.file.name + '-edited';
      saveAs(new Blob([save.bytes], { type: 'application/octet-stream' }), name);
      say(`Exported ${name}`, 'ok');
    }
    say(`${N.moneyText(save.money)} · ${N.crcText(save.checksums())}`, 'dim');
    updateStatus();
  } catch (err) {
    say(err.message, 'err');
  }
}

function saveAs(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/* ---------- wiring ---------- */
el.drop.addEventListener('click', () => el.file.click());
el.drop.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.file.click(); }
});
el.file.addEventListener('change', () => {
  if (el.file.files && el.file.files[0]) loadFile(el.file.files[0]);
  el.file.value = '';
});

document.addEventListener('dragenter', (e) => { e.preventDefault(); el.drop.classList.add('is-over'); });
document.addEventListener('dragover', (e) => { e.preventDefault(); el.drop.classList.add('is-over'); });
document.addEventListener('dragleave', (e) => {
  if (e.relatedTarget) return;
  el.drop.classList.remove('is-over');
});
document.addEventListener('drop', (e) => {
  e.preventDefault();
  el.drop.classList.remove('is-over');
  const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  if (file) loadFile(file);
});

el.applyMoney.addEventListener('click', () => {
  try {
    const value = N.parseMoneyInput(el.money.value);
    const done = commit(`Credits set to ${N.moneyText(value)}`, (save) => save.setMoney(value));
    if (done) {
      el.money.value = String(state.save.money);
      el.money.classList.remove('is-dirty');
    }
  } catch (err) {
    say(err.message, 'err');
  }
});
el.money.addEventListener('keydown', (e) => { if (e.key === 'Enter') el.applyMoney.click(); });
el.money.addEventListener('input', () => el.money.classList.add('is-dirty'));

el.presets.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-money]');
  if (!btn || !state.save) return;
  el.money.value = btn.dataset.money;
  el.applyMoney.click();
});

el.applyName.addEventListener('click', () => {
  const value = el.name.value;
  try {
    const done = commit(`Driver renamed to ${value}`, (save) => save.setName(value));
    if (done) {
      el.name.value = state.save.name;
      el.name.classList.remove('is-dirty');
      const rename = pendingRename();
      if (rename) say(`Profile folder becomes ${rename.profile} on export.`, 'dim');
    }
  } catch (err) {
    say(err.message, 'err');
  }
});
el.name.addEventListener('keydown', (e) => { if (e.key === 'Enter') el.applyName.click(); });
el.name.addEventListener('input', () => el.name.classList.add('is-dirty'));

el.applyStage.addEventListener('click', () => {
  const value = Number(el.stage.value);
  try {
    const done = commit(`Career stage set to ${value}`, (save) => save.setStage(value));
    if (done) {
      el.stage.value = String(state.save.stage);
      el.stage.classList.remove('is-dirty');
      syncStageScreen();
    }
  } catch (err) {
    say(err.message, 'err');
  }
});

function nudgeStage(delta) {
  const next = Math.max(0, Math.min(6, (Number(el.stage.value) || 0) + delta));
  el.stage.value = String(next);
  el.stage.classList.add('is-dirty');
  syncStageScreen();
}

el.stageUp.addEventListener('click', () => nudgeStage(1));
el.stageDown.addEventListener('click', () => nudgeStage(-1));

el.download.addEventListener('click', download);
el.backToGarage.addEventListener('click', () => setView('editor'));

el.carsBody.addEventListener('click', (e) => {
  const car = e.target.closest('.car-card[data-slot]');
  if (car) {
    openTuning(Number(car.dataset.slot));
    return;
  }
  if (e.target.closest('[data-toggle-empty]')) {
    state.showEmpty = !state.showEmpty;
    renderReport();
  }
});

el.carsBody.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const car = e.target.closest('.car-card[data-slot]');
  if (!car) return;
  e.preventDefault();
  openTuning(Number(car.dataset.slot));
});

el.tuningBody.addEventListener('click', (e) => {
  const tab = e.target.closest('button[data-tune-event]');
  if (tab) {
    state.tuneEvent = Number(tab.dataset.tuneEvent);
    renderTuning();
    return;
  }
  const act = e.target.closest('button[data-tune-act]');
  if (act) handleTuneAct(act.dataset.tuneAct, act);
});

el.tuningBody.addEventListener('input', (e) => {
  const input = e.target.closest('[data-tune-index]');
  if (!input) return;
  const field = input.closest('.tune-field');
  if (!field) return;
  const range = field.querySelector('.tune-range');
  const number = field.querySelector('.tune-num');
  const raw = input === number ? number.value : range.value;
  if (raw === '') return;
  const value = Math.max(0, Math.min(N.MAX_TUNE_BYTE, Math.round(Number(raw) || 0)));
  range.value = String(value);
  number.value = String(value);
});

el.tuningBody.addEventListener('change', (e) => {
  if (e.target.id === 'tune-car') {
    state.tuneCar = Number(e.target.value);
    renderTuning();
    return;
  }
  if (e.target.id === 'tune-preset') {
    if (e.target.value) applyTunePreset(e.target.value, state.tuneCar);
    return;
  }
  if (e.target.id === 'tune-widebody') {
    const slot = tuningSlots().find((s) => s.index === state.tuneCar);
    const widebody = slot ? widebodyFor(N.carName(slot.carType)) : null;
    const kit = widebody && widebody.kits.find((k) => k.name === e.target.value);
    if (!kit) return;
    applyCarWrite(`Widebody ${kit.name} equipped · bay ${state.tuneCar}`, (bytes, base) => {
      N.equipWidebodyAt(bytes, base, kit);
    });
    return;
  }
  const input = e.target.closest('[data-tune-index]');
  if (!input) return;
  if (input.value === '') {
    renderTuning();
    return;
  }
  const value = Number(input.value);
  if (!Number.isFinite(value)) {
    renderTuning();
    return;
  }
  commitTuneField(Number(input.dataset.tuneIndex), value);
});

el.revert.addEventListener('click', () => {
  if (!state.original) return;
  state.save = new N.CareerSave(state.original.slice());
  say('Reverted to the loaded bytes', 'ok');
  showEditor(true);
  renderReport();
});

el.reset.addEventListener('click', () => {
  resetState();
  showEditor(false);
  renderReport();
  say('Session cleared', 'ok');
  say('Load another profile or backup whenever you are ready.', 'dim');
  updateStatus();
});

/* ---------- workspace theme ---------- */
function applyTheme(theme) {
  const dark = theme === 'dark';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  el.themeToggle.classList.toggle('is-on', dark);
  el.themeToggle.setAttribute('aria-checked', dark ? 'true' : 'false');
  el.themeToggle.setAttribute('aria-label', dark ? 'Switch to light workspace' : 'Switch to dark workspace');
  if (el.themeLabel) el.themeLabel.textContent = dark ? 'Dark' : 'Light';
}

/* ---------- boot ---------- */
el.clearRoam.checked = localStorage.getItem('nfsu2save.clearRoam') !== 'off';
el.clearRoam.addEventListener('change', () => {
  localStorage.setItem('nfsu2save.clearRoam', el.clearRoam.checked ? 'on' : 'off');
});

let storedTheme = 'light';
try { storedTheme = localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light'; } catch { /* storage may be off */ }
applyTheme(storedTheme);

el.themeToggle.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  try { localStorage.setItem(THEME_KEY, next); } catch { /* storage may be off */ }
});

syncStageScreen();
applyView();
updateStatus();
