'use strict';

/* =========================================================
   NgawiGarage — Tuning House
   UI shell over core.js. Save parsing, checksums and ZIP
   rebuilds stay in core.js; this file only reads and paints.
   ========================================================= */

const N = window.NFSU2;

const CAR_RECORDS = [0x5868, 0x8022];
const FINGERPRINT_RANGE = [36, 39266];

const TUNES_KEY = 'nfsu2save.tunes';
const ROAM_KEY = 'nfsu2save.clearRoam';
const RING_KEY = 'nfsu2save.ring';
const RING_LIMIT = 15;
const RING_BYTES_LIMIT = 300000;

const state = {
  file: null,
  kind: null,            // 'profile' | 'zip'
  zip: null,
  entry: null,
  garage: null,
  garageBytes: null,
  garageOriginal: null,
  garageEntry: null,
  original: null,
  save: null,
  view: 'garage',        // 'garage' | 'workbench'
  tuneCar: null,
  tuneEvent: 0,
  filter: 'all',          // 'career' | 'all'
  tunes: {},
  rawOpen: false,
  history: [],
  edits: 0,
};

try {
  state.tunes = JSON.parse(localStorage.getItem(TUNES_KEY) || '{}') || {};
} catch {
  state.tunes = {};
}

const el = {
  viewGarage: document.getElementById('view-garage'),
  viewWorkbench: document.getElementById('view-workbench'),
  idleCard: document.getElementById('idle-card'),
  sessionCard: document.getElementById('session-card'),
  rosterCard: document.getElementById('roster-card'),

  telLed: document.getElementById('tel-led'),
  telSave: document.getElementById('tel-save'),
  telSize: document.getElementById('tel-size'),
  telDirty: document.getElementById('tel-dirty'),
  exportSave: document.getElementById('export-save'),
  bannerConsole: document.querySelector('.banner__console'),

  loadBanner: document.getElementById('load-banner'),
  money: document.getElementById('money'),
  name: document.getElementById('name'),
  creditsPresets: document.getElementById('credits-presets'),
  driverNote: document.getElementById('driver-note'),
  stageValue: document.getElementById('stage-value'),
  stageName: document.getElementById('stage-name'),
  stageUp: document.getElementById('stage-up'),
  stageDown: document.getElementById('stage-down'),
  clearRoam: document.getElementById('clear-roam'),
  roamState: document.getElementById('roam-state'),

  carsHead: document.getElementById('cars-head'),
  carsCounts: document.getElementById('cars-counts'),
  carsBody: document.getElementById('cars-body'),
  filterCareer: document.getElementById('filter-career'),
  filterAll: document.getElementById('filter-all'),

  backToGarage: document.getElementById('back-to-garage'),
  carSelect: document.getElementById('car-select'),
  carPrev: document.getElementById('car-prev'),
  carNext: document.getElementById('car-next'),
  wbMeta: document.getElementById('wb-meta'),
  wbDyno: document.getElementById('wb-dyno'),

  diagnostics: document.getElementById('diagnostics'),
  diagChecksums: document.getElementById('diag-checksums'),
  diagFile: document.getElementById('diag-file'),
  diagBlocks: document.getElementById('diag-blocks'),
  diagGarage: document.getElementById('diag-garage'),
  diagEvents: document.getElementById('diag-events'),
  ringToggle: document.getElementById('ring-toggle'),
  ringDrawer: document.getElementById('ring-drawer'),
  ringList: document.getElementById('ring-list'),
  ringClear: document.getElementById('ring-clear'),

  loadModal: document.getElementById('load-modal'),
  modalClose: document.getElementById('modal-close'),
  dropzone: document.getElementById('dropzone'),
  file: document.getElementById('file'),
  dropText: document.getElementById('drop-text'),
  dropHint: document.getElementById('drop-hint'),

  toasts: document.getElementById('toasts'),
};

const WIDEBODY = window.NFSU2_WIDEBODY || {};

/* ---------- icons ---------- */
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
  parts: iconSvg('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.2 5.2l2.1 2.1M16.7 16.7l2.1 2.1M18.8 5.2l-2.1 2.1M7.3 16.7l-2.1 2.1"/>'),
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

/* ---------- blueprints ---------- */
const CAR_ART = (typeof window.NFSU2_CAR_ART === 'object' && window.NFSU2_CAR_ART) || {};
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

function carArtFor(asset) {
  const src = asset ? CAR_ART[asset] : null;
  if (!src) return blueprintFor(asset);
  return `<img class="car-art" src="${src}" alt="" draggable="false" decoding="async">`;
}

/* ---------- formatting helpers ---------- */
function num(value) {
  return Number(value).toLocaleString('en-US');
}

function b64(bytes) {
  let out = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    out += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(out);
}

function unb64(text) {
  const raw = atob(text);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/* ---------- notifications ---------- */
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

/* =========================================================
   loading
   ========================================================= */
function openLoad() {
  el.loadModal.hidden = false;
  el.dropzone.focus();
}

function closeLoad() {
  el.loadModal.hidden = true;
}

async function loadFile(file) {
  try {
    const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
    const isZip = head[0] === 0x50 && head[1] === 0x4b;
    const isSave = head.length === 4 && N.MAGIC.every((b, i) => head[i] === b);
    if (isZip) await loadZip(file);
    else if (isSave) await loadProfile(file);
    else throw new N.SaveError('not a career save or a zip archive');
    closeLoad();
    return true;
  } catch (err) {
    say(err.message, 'err');
    return false;
  }
}

function applyProfileBytes(name, bytes) {
  const save = new N.CareerSave(bytes);
  resetState();
  state.file = { name };
  state.kind = 'profile';
  state.original = bytes.slice();
  state.save = save;
  state.view = 'garage';
  renderAll();
  addRing({ name, kind: 'profile', bytes, driver: save.name });
  say(`Loaded ${name}`, 'ok');
  say('Bare profile — keep it at NFS Underground 2/<name>/<name>.', 'dim');
}

async function loadProfile(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  applyProfileBytes(file.name, bytes);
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
  state.view = 'garage';

  renderAll();
  addRing({ name: file.name, kind: 'zip', bytes, driver: save.name });
  say(`Loaded ${file.name}`, 'ok');
  say(`${zip.entries.length} entries · profile ${pick.name}`, 'dim');

  const rename = pendingRename();
  if (rename) {
    say(`Driver "${save.name}" but the folder is "${pick.name.split('/').slice(-1)[0]}"`, 'out');
    say(`Export renames it to ${rename.profile}`, 'out');
  }
  say('Export returns the same archive with only those bytes changed.', 'dim');
}

function chooseCandidate(candidates) {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.className = 'modal';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');

    const card = document.createElement('div');
    card.className = 'modal__card';

    const head = document.createElement('header');
    head.className = 'modal__head';
    const title = document.createElement('h2');
    title.className = 'modal__title';
    title.textContent = 'Several profiles in this backup — choose one';
    head.appendChild(title);

    const row = document.createElement('div');
    row.className = 'action-row';

    const select = document.createElement('select');
    select.className = 'hw-select mono';
    select.style.maxWidth = 'none';
    select.style.flex = '1';
    for (const e of candidates) {
      const opt = document.createElement('option');
      opt.value = e.name;
      opt.textContent = e.name;
      select.appendChild(opt);
    }

    const open = document.createElement('button');
    open.className = 'hw-btn hw-btn-amber';
    open.textContent = 'Open';

    const cancel = document.createElement('button');
    cancel.className = 'hw-btn hw-btn-dark';
    cancel.textContent = 'Cancel';

    row.append(select, open, cancel);
    card.append(head, row);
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

/* =========================================================
   backup ring (local metadata + small profiles)
   ========================================================= */
function readRing() {
  try {
    const list = JSON.parse(localStorage.getItem(RING_KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function writeRing(list) {
  try {
    localStorage.setItem(RING_KEY, JSON.stringify(list));
    return true;
  } catch {
    /* quota — drop the oldest entry and retry once */
    try {
      list.pop();
      localStorage.setItem(RING_KEY, JSON.stringify(list));
      return true;
    } catch {
      return false;
    }
  }
}

function addRing({ name, kind, bytes, driver }) {
  const list = readRing();
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name,
    kind,
    driver: driver || '',
    size: bytes ? bytes.length : null,
    at: Date.now(),
    data: bytes && bytes.length <= RING_BYTES_LIMIT ? b64(bytes) : null,
  };
  list.unshift(entry);
  while (list.length > RING_LIMIT) list.pop();
  if (!writeRing(list)) say('Could not store the backup ring entry (storage full).', 'out');
  renderRing();
}

function renderRing() {
  const list = readRing();
  el.ringToggle.textContent = `Backup · ${list.length} Entr${list.length === 1 ? 'y' : 'ies'} ▾`;
  if (!list.length) {
    const empty = document.createElement('div');
    empty.className = 'ring-empty';
    empty.textContent = 'No ring backups yet — the last 15 loads land here.';
    el.ringList.replaceChildren(empty);
    return;
  }
  const rows = list.map((entry) => {
    const row = document.createElement('div');
    row.className = 'ring-item';

    const nameEl = document.createElement('span');
    nameEl.className = 'ring-item__name';
    nameEl.textContent = `${entry.driver || 'unnamed'} — ${entry.name}`;

    const meta = document.createElement('span');
    meta.className = 'ring-item__meta';
    meta.textContent = [
      entry.kind,
      entry.size ? `${num(entry.size)} B` : 'meta only',
      new Date(entry.at).toLocaleString('en-US', { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' }),
    ].join(' · ');

    const action = document.createElement('button');
    action.className = 'hw-btn hw-btn-dark hw-btn-xs';
    action.type = 'button';
    if (entry.data && entry.kind === 'profile') {
      action.textContent = 'Restore';
      action.addEventListener('click', () => {
        try {
          applyProfileBytes(entry.name, unb64(entry.data));
          closeLoad();
          say(`Restored ${entry.name} from the ring`, 'ok');
        } catch (err) {
          say(err.message, 'err');
        }
      });
    } else {
      action.textContent = 'Meta only';
      action.disabled = true;
    }

    row.append(nameEl, meta, action);
    return row;
  });
  el.ringList.replaceChildren(...rows);
}

/* =========================================================
   snapshots / undo
   ========================================================= */
function snapshot() {
  return {
    profile: state.save ? b64(state.save.bytes) : null,
    garage: state.garageBytes ? b64(state.garageBytes) : null,
  };
}

function pushHistory() {
  if (!state.save) return;
  state.history.push(snapshot());
  if (state.history.length > 30) state.history.shift();
}

function restoreSnapshot(snap) {
  state.save = new N.CareerSave(unb64(snap.profile));
  state.garageBytes = snap.garage ? unb64(snap.garage) : null;
  refreshGarage();
}

function undo() {
  if (!state.history.length) {
    say('Nothing to undo.', 'dim');
    return;
  }
  /* A focused number input fires `change` when its row is rebuilt. Blur it
     first so the pending value settles before the snapshot is restored. */
  blurActive();
  const snap = state.history.pop();
  try {
    restoreSnapshot(snap);
    state.edits = Math.max(0, state.edits - 1);
    renderAll();
    say('Undo', 'ok');
  } catch (err) {
    say(err.message, 'err');
  }
}

function blurActive() {
  const active = document.activeElement;
  if (active && active !== document.body && typeof active.blur === 'function') active.blur();
}

function diffInfo() {
  if (!state.save) return { profile: [], garage: [], dirty: false };
  const profile = N.changedRanges(state.original, state.save.bytes);
  const garage = state.garageBytes && state.garageOriginal
    ? N.changedRanges(state.garageOriginal, state.garageBytes)
    : [];
  return { profile, garage, dirty: profile.length > 0 || garage.length > 0 };
}

/* =========================================================
   chrome: top bar, session, diagnostics
   ========================================================= */
function setLed(node, ok) {
  node.classList.remove('led--ok', 'led--bad');
  node.classList.add(ok ? 'led--ok' : 'led--bad');
}

function syncTopbar() {
  const save = state.save;
  const empty = !save;
  el.exportSave.hidden = empty;
  if (el.bannerConsole) el.bannerConsole.classList.toggle('is-empty', empty);
  if (empty) {
    el.telSave.textContent = 'NFS Underground 2';
    el.telSize.textContent = 'No profile loaded';
    el.telDirty.hidden = true;
    setLed(el.telLed, false);
    el.telLed.classList.remove('led--bad');
    el.telLed.classList.add('led--ok');
    el.telLed.style.opacity = '0.35';
    return;
  }
  el.telLed.style.opacity = '';
  el.telSave.textContent = `NFS Underground 2 / ${save.name || 'unnamed'}`;
  el.telSize.textContent = `Profile · ${num(save.size)} B`;
  const { dirty } = diffInfo();
  const count = dirty ? Math.max(1, state.edits) : 0;
  el.telDirty.hidden = !dirty;
  el.telDirty.textContent = `• ${count} unsaved change${count === 1 ? '' : 's'}`;
}

function syncSession() {
  const save = state.save;
  if (!save) {
    el.sessionCard.hidden = true;
    el.rosterCard.hidden = true;
    el.idleCard.hidden = false;
    return;
  }
  el.sessionCard.hidden = false;
  el.rosterCard.hidden = false;
  el.idleCard.hidden = true;

  if (document.activeElement !== el.money) el.money.value = String(save.money);
  if (document.activeElement !== el.name) el.name.value = save.name;

  const pad = String(save.stage).padStart(2, '0');
  el.stageValue.textContent = pad;
  const stageLabel = N.STAGE_NAMES[save.stage] || 'unknown';
  el.stageName.textContent = `${pad} · ${stageLabel.charAt(0).toUpperCase()}${stageLabel.slice(1)}`;
  el.driverNote.textContent = `ASCII · ${save.name.length}/15 chars`;
}

function syncDiagnostics() {
  const save = state.save;
  if (!save) {
    el.diagnostics.hidden = true;
    return;
  }
  el.diagnostics.hidden = false;

  const c = save.checksums();
  const group = document.createElement('span');
  group.className = 'led-group';
  [['A', c.a], ['B', c.b], ['header', c.h]].forEach(([name, ok]) => {
    const item = document.createElement('span');
    item.className = `led-group__item ${ok ? 'is-ok' : 'is-bad'}`;
    const led = document.createElement('span');
    led.className = `led ${ok ? 'led--ok' : 'led--bad'}`;
    led.setAttribute('aria-hidden', 'true');
    item.append(led, document.createTextNode(`${name} ${ok ? 'ok' : 'BAD'}`));
    group.appendChild(item);
  });
  el.diagChecksums.replaceChildren(group);

  el.diagFile.textContent = `career save · ${num(save.size)} B · compat ${N.hex(save.compat, 3)}`;
  el.diagBlocks.textContent = `A ${save.lenA} · B ${save.lenB}`;
  el.diagEvents.textContent = `${save.events} active entries`;

  const garage = state.garage;
  if (garage && garage.version) {
    const paired = garage.fingerprint === N.garageFingerprint(save.bytes);
    const pairing = paired ? 'paired' : (state.garageBytes ? 're-links on export' : 'stale fingerprint');
    el.diagGarage.textContent = `v${garage.version} · ${garage.count} × ${garage.recordLength} B · ${pairing}`;
    el.diagGarage.style.color = paired ? '' : 'var(--warn)';
  } else if (garage && garage.error) {
    el.diagGarage.textContent = `unusable: ${garage.error}`;
    el.diagGarage.style.color = 'var(--warn)';
  } else {
    el.diagGarage.textContent = 'no GARAGE.DAT in this save';
    el.diagGarage.style.color = '';
  }
}

/* =========================================================
   roster
   ========================================================= */
function widebodyFor(carName) {
  return carName ? WIDEBODY[carName] || null : null;
}

function currentWidebodyHash(index) {
  const target = carTarget(index);
  return target ? N.readVisualHashAt(target.bytes, target.base, 6) : 0;
}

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
  val.textContent = String(value).padStart(3, '0');
  row.append(labelEl, bar, val);
  return row;
}

function carState(slot) {
  if (!slot.used) return 'empty';
  if (slot.locked) return 'locked';
  if (!slot.bought) return 'not bought';
  return 'owned';
}

function isGarageSlot(index) {
  return index >= N.GARAGE_FIRST_SLOT;
}

function carTune(index) {
  if (isGarageSlot(index)) {
    return state.garageBytes ? N.readTuneAt(state.garageBytes, N.garageBase(index)) : null;
  }
  return state.save ? state.save.slotTune(index) : null;
}

function carUniques(index) {
  if (isGarageSlot(index)) {
    return state.garageBytes ? N.readUniquesAt(state.garageBytes, N.garageBase(index)) : null;
  }
  return state.save ? N.readUniquesAt(state.save.bytes, N.careerBase(index)) : null;
}

function carDetail(index) {
  if (isGarageSlot(index)) {
    return state.garageBytes ? N.readDetailAt(state.garageBytes, N.garageBase(index)) : null;
  }
  return state.save ? state.save.slotDetail(index) : null;
}

function allSlots() {
  const career = state.save ? state.save.slots() : [];
  const garage = state.garage && state.garage.slots ? state.garage.slots : [];
  return career.concat(garage);
}

function carTarget(index) {
  if (isGarageSlot(index)) {
    if (!state.garageBytes) return null;
    return { index, bytes: state.garageBytes, base: N.garageBase(index), garage: true };
  }
  if (!state.save) return null;
  return { index, bytes: state.save.bytes, base: N.careerBase(index), garage: false };
}

function refreshGarage() {
  if (!state.garageBytes || !state.garage) return;
  const parsed = N.readGarage(state.garageBytes);
  if (!parsed) return;
  parsed.fingerprint = state.garage.fingerprint;
  state.garage = parsed;
}

function visibleSlots() {
  const all = allSlots();
  if (state.filter === 'career') return all.filter((slot) => slot.index <= 5);
  return all;
}

function carCard(slot) {
  const used = slot.used;
  const status = carState(slot);
  const label = used ? N.carLabel(slot.carType) : null;
  const asset = used ? N.carName(slot.carType) : null;

  const card = document.createElement('article');
  card.className = used ? 'car-card' : 'car-card car-card--empty';
  if (used) {
    card.dataset.slot = String(slot.index);
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `Open tune for ${label || 'car'} in slot ${slot.index}`);
    card.title = `${asset || 'unknown car'} · ${N.hex(slot.carType, 8)} · key ${N.hex(slot.carKey, 8)}`;
  }

  const top = document.createElement('div');
  top.className = 'car-card__top';
  const numEl = document.createElement('span');
  numEl.className = 'car-card__slot';
  numEl.textContent = `Slot ${String(slot.index).padStart(2, '0')}`;
  const stateEl = document.createElement('span');
  stateEl.className = `car-card__state ${status === 'owned' ? 'is-owned' : status === 'empty' ? 'is-empty' : 'is-warn'}`;
  stateEl.textContent = status;
  top.append(numEl, stateEl);

  const art = document.createElement('div');
  art.className = 'car-card__art';
  art.innerHTML = used ? carArtFor(asset) : BLUEPRINT_EMPTY;

  const name = document.createElement('div');
  name.className = 'car-card__name';
  name.textContent = used ? (label || 'Unknown Vehicle') : 'Empty Bay';

  const assetEl = document.createElement('div');
  assetEl.className = 'car-card__asset';
  assetEl.textContent = used ? (asset || 'Hash not in car table') : 'No car in this slot';

  card.append(top, art, name, assetEl);

  if (!used) {
    const foot = document.createElement('div');
    foot.className = 'car-card__foot';
    const scope = slot.index <= 5 ? 'Career' : 'Garage';
    foot.textContent = `Slot ${String(slot.index).padStart(2, '0')} · Empty ${scope} Slot`;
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
  const widebody = widebodyFor(asset);
  const currentKit = widebody && widebody.kits.find((kit) => kit.hash === currentWidebodyHash(slot.index));
  const summary = (detail
    ? `${detail.parts}/170 Parts · ${detail.uniques}/9 Uniques`
    : 'No Record') + (currentKit ? ` · ${currentKit.name} Widebody` : '');

  const foot = document.createElement('div');
  foot.className = 'car-card__foot';
  const summaryEl = document.createElement('span');
  summaryEl.className = 'car-card__summary';
  summaryEl.textContent = summary;
  const open = document.createElement('button');
  open.type = 'button';
  open.className = 'hw-btn hw-btn-amber car-card__open';
  open.textContent = 'Open Tune →';
  open.addEventListener('click', (event) => {
    event.stopPropagation();
    openWorkbench(slot.index);
  });
  foot.append(summaryEl, open);
  card.appendChild(foot);
  return card;
}

function renderRoster() {
  const save = state.save;
  if (!save) {
    el.carsBody.replaceChildren();
    return;
  }
  const career = save.slots();
  const garageSlots = state.garage && state.garage.slots ? state.garage.slots : [];
  const all = career.concat(garageSlots);
  const careerUsed = career.filter((s) => s.used).length;
  const garageUsed = garageSlots.filter((s) => s.used).length;
  const used = careerUsed + garageUsed;

  el.carsHead.textContent = `Cars · ${used} Of ${all.length} In Use`;
  el.carsCounts.textContent = `${careerUsed} Career · ${garageUsed} Garage`;

  el.filterCareer.classList.toggle('is-active', state.filter === 'career');
  el.filterAll.classList.toggle('is-active', state.filter === 'all');
  el.filterCareer.setAttribute('aria-pressed', state.filter === 'career' ? 'true' : 'false');
  el.filterAll.setAttribute('aria-pressed', state.filter === 'all' ? 'true' : 'false');

  const slots = visibleSlots();
  el.carsBody.replaceChildren(...slots.map(carCard));
}

/* =========================================================
   workbench rendering
   ========================================================= */
function tuningSlots() {
  return allSlots().filter((slot) => slot.used);
}

function selectedSlot() {
  return tuningSlots().find((slot) => slot.index === state.tuneCar) || null;
}

function ensureTuneCar() {
  const slots = tuningSlots();
  if (!slots.length) {
    state.tuneCar = null;
    return false;
  }
  if (!state.tuneCar || !slots.some((slot) => slot.index === state.tuneCar)) {
    state.tuneCar = slots[0].index;
  }
  if (!(state.tuneEvent >= 0 && state.tuneEvent < N.SETUP_COUNT)) state.tuneEvent = 0;
  return true;
}

function openWorkbench(index) {
  state.tuneCar = index;
  state.tuneEvent = 0;
  state.view = 'workbench';
  renderAll();
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
}

function syncWorkbenchHeader() {
  const slot = selectedSlot();
  if (!slot) {
    el.wbMeta.textContent = 'no car selected';
    el.carSelect.replaceChildren();
    return;
  }
  const target = carTarget(slot.index);
  const where = isGarageSlot(slot.index) ? 'GARAGE.DAT' : 'career save';
  const handle = target ? N.slotHandle(target.bytes, target.base) : 0;
  el.wbMeta.textContent = `Bay ${slot.index} · ${where} · handle ${N.hex(handle, 8)}`;

  const slots = tuningSlots();
  const options = slots.map((optionSlot) => {
    const o = document.createElement('option');
    o.value = String(optionSlot.index);
    o.textContent = `${String(optionSlot.index).padStart(2, '0')} · ${N.carLabel(optionSlot.carType) || 'unknown'}`;
    return o;
  });
  el.carSelect.replaceChildren(...options);
  el.carSelect.value = String(slot.index);
}

function tuneNode(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

function tuneButton(act, text, title, variant = '', iconKey = '') {
  const button = tuneNode('button', `hw-btn ${variant || 'hw-btn-dark'} hw-btn-xs`);
  button.type = 'button';
  button.dataset.tuneAct = act;
  if (title) button.title = title;
  if (iconKey) button.appendChild(iconNode(iconKey));
  button.appendChild(tuneNode('span', '', text));
  return button;
}

function renderWorkbench() {
  const save = state.save;
  if (!save) { state.view = 'garage'; applyView(); return; }

  const slots = tuningSlots();
  if (!slots.length) {
    el.wbDyno.replaceChildren(tuneNode('p', 'parts-empty', 'This save has no cars in use.'));
    el.wbMeta.textContent = 'no car selected';
    el.carSelect.replaceChildren();
    return;
  }

  ensureTuneCar();
  syncWorkbenchHeader();

  renderDyno();
}

function renderDyno() {
  const body = el.wbDyno;
  body.replaceChildren();

  const slot = selectedSlot();
  const tune = slot ? carTune(slot.index) : null;
  if (!slot || !tune) {
    body.appendChild(tuneNode('p', 'parts-empty', 'This car has no readable tuning record.'));
    return;
  }

  const setup = tune.setups[state.tuneEvent];
  const bytes = setup.bytes;

  /* ---- hero: car art + event / preset rack ---- */
  const hero = tuneNode('div', 'wb-hero');
  const art = tuneNode('div', 'wb-hero__art');
  art.innerHTML = carArtFor(N.carName(slot.carType));
  const caption = tuneNode('div', 'wb-hero__caption');
  caption.append(
    tuneNode('span', 'wb-hero__name', N.carLabel(slot.carType) || 'Unknown Vehicle'),
    tuneNode('span', 'wb-hero__asset', N.carName(slot.carType) || 'hash not in car table'),
  );
  art.appendChild(caption);
  hero.appendChild(art);

  const rack = tuneNode('div', 'wb-hero__rack');

  const rackHead = tuneNode('div', 'wb-hero__rack-head');
  rackHead.append(
    tuneNode('span', 'wb-hero__rack-kicker', 'Tuning Event'),
    tuneNode('span', 'wb-hero__rack-badge', `${String(state.tuneEvent + 1).padStart(2, '0')} / ${N.SETUP_COUNT}`),
  );
  rack.appendChild(rackHead);

  const eventStrip = tuneNode('div', 'event-strip');
  N.SETUP_NAMES.forEach((name, index) => {
    const eventSetup = tune.setups[index].bytes;
    const modified = eventSetup.some((value) => value !== N.NEUTRAL_BYTE);
    const button = tuneNode('button', `hw-btn hw-btn-dark event-btn${index === state.tuneEvent ? ' is-active' : ''}${modified ? ' is-dirty' : ''}`);
    button.type = 'button';
    button.dataset.tuneEvent = String(index);
    button.setAttribute('aria-pressed', index === state.tuneEvent ? 'true' : 'false');
    button.title = modified ? `${name} differs from stock (100)` : `${name} is stock (100)`;
    const led = tuneNode('span', 'led');
    led.setAttribute('aria-hidden', 'true');
    button.append(tuneNode('span', 'event-btn__name', name), led);
    eventStrip.appendChild(button);
  });
  rack.appendChild(eventStrip);

  const presetRow = tuneNode('div', 'wb-hero__presets');
  const presetSelect = document.createElement('select');
  presetSelect.className = 'hw-select mono';
  presetSelect.id = 'tune-preset';
  const names = Object.keys(state.tunes);
  const none = document.createElement('option');
  none.value = '';
  none.textContent = names.length ? 'Load Preset…' : 'No Presets Yet';
  presetSelect.appendChild(none);
  for (const name of names) {
    const option = document.createElement('option');
    option.value = name;
    option.textContent = name;
    presetSelect.appendChild(option);
  }
  presetSelect.disabled = names.length === 0;
  presetRow.append(
    presetSelect,
    tuneButton('tune-save', 'Save Preset', 'Store this car’s tuning block in this browser', '', 'save'),
  );
  const rawButton = tuneNode('button', 'hw-btn hw-btn-dark hw-btn-xs', state.rawOpen ? 'Raw Hex ▴' : 'Raw Hex ▾');
  rawButton.type = 'button';
  rawButton.dataset.rawToggle = '1';
  rawButton.setAttribute('aria-expanded', state.rawOpen ? 'true' : 'false');
  presetRow.appendChild(rawButton);
  rack.appendChild(presetRow);

  const foot = tuneNode('div', 'wb-hero__foot');
  const footActions = tuneNode('div', 'wb-hero__foot-actions');
  footActions.append(
    tuneButton('event-copy-all', 'Copy To All', "Write this event's 41 bytes into all five setups", '', 'copy'),
    tuneButton('event-stock', 'Reset All', 'All 41 bytes of this event back to 100 (stock)', 'hw-btn-amber', 'reset'),
  );
  foot.append(tuneNode('span', 'wb-hero__hint mono', '100 stock · 200 max'), footActions);
  rack.appendChild(foot);
  hero.appendChild(rack);
  body.appendChild(hero);

  /* raw drawer */
  const rawDrawer = tuneNode('div', 'raw-drawer');
  rawDrawer.hidden = !state.rawOpen;
  const raw = tuneNode('code', 'tune-raw', bytes.map((b) => b.toString(16).padStart(2, '0')).join(' '));
  raw.id = 'tune-raw';
  raw.title = `Car record +0x354 + ${state.tuneEvent} * ${N.SETUP_SIZE}`;
  rawDrawer.appendChild(raw);
  body.appendChild(rawDrawer);

  /* side-by-side cockpit */
  const grid = tuneNode('div', 'dyno-grid');
  const left = tuneNode('div', 'dyno-left');

  for (const group of N.TUNE_GROUPS) {
    const fields = N.TUNE_FIELDS.filter((field) => field.group === group.key);
    if (!fields.length) continue;
    const icon = GROUP_ICON[group.key] || 'generic';
    const section = document.createElement('details');
    section.className = 'hw-section';
    section.open = true;
    const summary = document.createElement('summary');
    summary.append(iconNode(icon), tuneNode('span', '', group.label));
    section.appendChild(summary);
    const sectionBody = tuneNode('div', 'hw-section__body');
    for (const field of fields) {
      sectionBody.appendChild(tuneControl(field.index, field.label, bytes[field.index]));
    }
    section.appendChild(sectionBody);
    left.appendChild(section);
  }
  grid.appendChild(left);

  const right = tuneNode('aside', 'dyno-right');
  for (const curve of N.TUNE_CURVES) {
    const values = [];
    for (let i = 0; i < N.CURVE_POINTS; i++) values.push(bytes[curve.offset + i]);
    right.appendChild(tuneCurve(curve, values, curve.key === 'ecu' ? 'ecu' : 'turbo'));
  }
  grid.appendChild(right);
  body.appendChild(grid);

  /* uniques, inventory actions and widebody stay under the car in their own
     cards; re-rendering the dyno must always rebuild them too. */
  renderParts();
}

function tuneControl(index, label, value) {
  const wrap = tuneNode('label', 'slider-row');
  const name = tuneNode('span', 'slider-row__label', label);
  name.title = `${label} — double-click to reset to ${N.NEUTRAL_BYTE}`;
  name.dataset.resetIndex = String(index);

  const range = document.createElement('input');
  range.type = 'range';
  range.min = '0';
  range.max = String(N.MAX_TUNE_BYTE);
  range.step = '1';
  range.value = String(value);
  range.dataset.tuneIndex = String(index);
  range.setAttribute('aria-label', label);

  const number = document.createElement('input');
  number.type = 'number';
  number.min = '0';
  number.max = String(N.MAX_TUNE_BYTE);
  number.step = '1';
  number.value = String(value);
  number.className = 'slider-row__num';
  number.dataset.tuneIndex = String(index);
  number.setAttribute('aria-label', `${label} value`);

  wrap.append(name, range, number);
  return wrap;
}

/* ---------- 9-point curve editor ---------- */
const SVG_NS = 'http://www.w3.org/2000/svg';

function tuneCurve(curve, values, iconKey) {
  const box = tuneNode('section', 'curve-box');
  box.dataset.curveOffset = String(curve.offset);

  const head = tuneNode('div', 'curve-box__head');
  const title = tuneNode('div', 'curve-box__title');
  title.append(iconNode(iconKey), tuneNode('span', '', curve.label));
  const patterns = tuneNode('div', 'curve-patterns');
  for (const [pattern, label, hint] of [
    ['stock', 'Stock', 'Set all nine points to 100'],
    ['ramp', 'Ramp', 'Rise from 100 to 200 across the nine points'],
    ['flat', 'Max', 'Set all nine points to 200'],
  ]) {
    const button = tuneNode('button', 'hw-btn hw-btn-dark hw-btn-xs', label);
    button.type = 'button';
    button.dataset.curvePattern = pattern;
    button.title = hint;
    patterns.appendChild(button);
  }
  head.append(title, patterns);
  box.appendChild(head);

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 360 170');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `${curve.label} graph`);
  svg.classList.add('curve-svg');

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

  const dots = [];
  const handles = [];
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
    const input = document.createElement('input');
    input.type = 'number';
    input.min = '0';
    input.max = String(N.MAX_TUNE_BYTE);
    input.step = '1';
    input.value = String(values[i]);
    input.className = 'curve__num';
    input.dataset.curveByte = String(curve.offset + i);
    input.setAttribute('aria-label', `${curve.label} point ${i + 1}`);
    cell.appendChild(input);
    valuesRow.appendChild(cell);
    inputs.push(input);
  }
  box.appendChild(valuesRow);

  const render = () => {
    line.setAttribute('points', values.map((v, i) => `${x(i)},${y(v)}`).join(' '));
    const path = [`M${x(0)},${y(values[0])}`]
      .concat(values.slice(1).map((v, i) => `L${x(i + 1)},${y(v)}`))
      .join(' ');
    area.setAttribute('d', `${path} L${x(N.CURVE_POINTS - 1)},${top + h} L${x(0)},${top + h} Z`);
    dots.forEach((dot, i) => {
      dot.setAttribute('cx', 0);
      dot.setAttribute('cy', 0);
    });
    handles.forEach((group, i) => {
      group.setAttribute('transform', `translate(${x(i)},${y(values[i])})`);
    });
    inputs.forEach((input, i) => {
      if (Number(input.value) !== values[i]) input.value = String(values[i]);
    });
  };

  const setPoint = (i, value) => {
    values[i] = Math.max(0, Math.min(N.MAX_TUNE_BYTE, Math.round(Number(value) || 0)));
    render();
  };

  const commitPoint = (i) => {
    const done = commitTuneField(curve.offset + i, values[i]);
    if (!done) renderDyno();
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

  svg.addEventListener('dblclick', (event) => {
    const handle = event.target.closest('.curve__handle');
    if (!handle) return;
    const i = Number(handle.dataset.point);
    setPoint(i, N.NEUTRAL_BYTE);
    commitPoint(i);
  });

  inputs.forEach((input, i) => {
    input.addEventListener('input', () => {
      if (input.value === '') return;
      setPoint(i, input.value);
    });
    input.addEventListener('change', () => {
      if (!input.isConnected) return;
      if (input.value === '') {
        input.value = String(values[i]);
        return;
      }
      setPoint(i, input.value);
      commitPoint(i);
    });
  });

  box.dataset.curveKey = curve.key;
  box.addEventListener('click', (event) => {
    const button = event.target.closest('[data-curve-pattern]');
    if (!button) return;
    fillCurvePattern(curve, values, button.dataset.curvePattern);
  });

  render();
  return box;
}

/* ---------- parts & uniques ---------- */
function renderParts() {
  const body = el.wbDyno;

  const slot = selectedSlot();
  if (!slot || !state.save) {
    return;
  }

  const uniqueValues = carUniques(slot.index) || [];
  const uniqueCount = uniqueValues.filter(Boolean).length;

  const layout = tuneNode('div', 'parts-layout');

  /* one card: nine vintage radio keys + four cockpit switches */
  const panel = tuneNode('section', 'hw-panel parts-panel');
  const head = tuneNode('header', 'hw-panel__head');
  const title = tuneNode('h3', 'hw-panel__title');
  title.append(iconNode('star'), tuneNode('span', '', 'Outrun Uniques & Parts'));
  head.append(
    title,
    tuneButton('unique-all', uniqueCount === N.UNIQUE_PERF_PARTS.length ? 'Clear All Uniques' : 'Toggle All Uniques',
      'Set or clear all nine unique performance categories', 'hw-btn-dark', 'star'),
  );
  panel.appendChild(head);

  const panelBody = tuneNode('div', 'hw-panel__body parts-panel__body');
  const consoleGrid = tuneNode('div', 'parts-console');

  /* one card: sliding skeuomorphic toggles for uniques + parts commands */
  const uniqueSide = tuneNode('div', 'parts-console__side');
  uniqueSide.appendChild(tuneNode('span', 'parts-console__label mono', 'Unique Performance'));

  const makeSkeuoToggle = (opts) => {
    const shell = tuneNode('label', `skeuo-toggle${opts.checked ? ' is-on' : ''}`);
    if (opts.title) shell.title = opts.title;

    const name = tuneNode('span', 'skeuo-toggle__name', opts.label);

    const wrapper = tuneNode('span', 'toggle-wrapper');

    const input = document.createElement('input');
    input.type = 'checkbox';
    input.className = 'toggle-checkbox';
    input.checked = !!opts.checked;
    input.dataset.tuneAct = opts.act;
    if (opts.uniqueIndex !== undefined) input.dataset.uniqueIndex = String(opts.uniqueIndex);
    input.setAttribute('role', 'switch');
    input.setAttribute('aria-label', opts.ariaLabel || opts.label);

    const container = tuneNode('span', 'toggle-container');
    const button = tuneNode('span', 'toggle-button');
    const circles = tuneNode('span', 'toggle-button-circles-container');
    for (let i = 0; i < 12; i++) circles.appendChild(tuneNode('span', 'toggle-button-circle'));
    button.appendChild(circles);
    container.appendChild(button);

    const bit = tuneNode('span', 'skeuo-toggle__bit');
    bit.setAttribute('aria-hidden', 'true');

    wrapper.append(input, container, bit);
    shell.append(name, wrapper);
    return shell;
  };

  const uniqueGrid = tuneNode('div', 'unique-toggle-grid');
  for (const part of N.UNIQUE_PERF_PARTS) {
    const on = !!uniqueValues[part.index];
    uniqueGrid.appendChild(makeSkeuoToggle({
      act: 'unique',
      uniqueIndex: part.index,
      checked: on,
      label: part.label,
      ariaLabel: `${part.label} unique performance`,
      title: `${on ? 'Clear' : 'Set'} the ${part.label} unique performance flag`,
    }));
  }
  uniqueSide.appendChild(uniqueGrid);
  consoleGrid.appendChild(uniqueSide);

  /* parts commands: momentary switches that fire the command */
  const actionSide = tuneNode('div', 'parts-console__side parts-console__side--actions');
  actionSide.appendChild(tuneNode('span', 'parts-console__label mono', 'Parts Commands'));

  const cockpit = tuneNode('div', 'command-toggle-grid');
  const addCommandToggle = (act, label, hint) => {
    cockpit.appendChild(makeSkeuoToggle({
      act,
      label,
      ariaLabel: label,
      title: hint,
      checked: false,
    }));
  };
  addCommandToggle('unlock-all', 'Unlock All Parts',
    'Own every part, equip the extreme performance package and set all nine unique dwords');
  addCommandToggle('equip-extreme', 'Equip Extreme',
    'Enable every active performance flag and set all nine uniques, leaving ownership as is');
  addCommandToggle('unlock-body', 'Body Kits',
    'Write 0xFF to the body-part unlock bytes');
  addCommandToggle('unlock-every-car', 'All Cars',
    'Own and equip every car in use');
  actionSide.appendChild(cockpit);
  consoleGrid.appendChild(actionSide);

  panelBody.appendChild(consoleGrid);
  panelBody.appendChild(tuneNode('p', 'parts-note parts-note--single',
    'Career writes re-link the GARAGE.DAT fingerprint on export; garage-slot writes carry the edited file.'));
  panel.appendChild(panelBody);
  layout.appendChild(panel);

  /* widebody */
  const asset = N.carName(slot.carType);
  const widebody = widebodyFor(asset);
  if (widebody) {
    const currentHash = currentWidebodyHash(slot.index);
    const currentKit = widebody.kits.find((kit) => kit.hash === currentHash);
    const wbPanel = tuneNode('section', 'hw-panel');
    const wbHead = tuneNode('header', 'hw-panel__head');
    const wbTitle = tuneNode('h3', 'hw-panel__title');
    wbTitle.append(iconNode('body'), tuneNode('span', '', 'Widebody Kit'));
    wbHead.appendChild(wbTitle);
    wbPanel.appendChild(wbHead);

    const wbBody = tuneNode('div', 'hw-panel__body');
    const row = tuneNode('div', 'widebody-row');
    const select = document.createElement('select');
    select.className = 'hw-select mono';
    select.id = 'tune-widebody';
    select.setAttribute('aria-label', 'Widebody kit');
    const stock = document.createElement('option');
    stock.value = '__none';
    stock.textContent = 'None / Stock';
    select.appendChild(stock);
    for (const kit of widebody.kits) {
      const option = document.createElement('option');
      option.value = kit.name;
      option.textContent = kit.name;
      select.appendChild(option);
    }
    select.value = currentKit ? currentKit.name : '__none';
    row.append(select, tuneNode('span', 'mono', currentKit ? `Equipped: ${currentKit.name}` : `${widebody.kits.length} kits available`));
    wbBody.appendChild(row);
    wbBody.appendChild(tuneNode('p', 'parts-note',
      'Equipping a kit writes visual slot 6, the six door/panel/sill slots, the four widebody decals and the four aero flags. '
      + 'None / Stock restores the stock descriptor and clears those slots.'));
    wbPanel.appendChild(wbBody);
    layout.appendChild(wbPanel);
  }

  body.appendChild(layout);
}

/* =========================================================
   tuning writes
   ========================================================= */
function afterWrite(opts = {}) {
  syncTopbar();
  syncDiagnostics();
  if (state.view === 'garage') {
    syncSession();
    renderRoster();
    return;
  }
  syncWorkbenchHeader();
  if (opts.render) {
    renderWorkbench();
  } else {
    updateTuneRaw();
  }
}

function commitProfile(label, apply, opts = {}) {
  const save = state.save;
  if (!save) return false;
  pushHistory();
  try {
    apply(save);
    save.fixChecksums();
    const c = save.checksums();
    if (!(c.a && c.b && c.h)) throw new N.SaveError('checksums failed to settle');
    state.edits += 1;
    say(label, 'ok');
    if (opts.car) {
      say(`Car record written${state.garageBytes ? ' · garage fingerprint re-links on export' : ''}`, 'dim');
    } else {
      const intact = N.changedRanges(
        state.original.subarray(CAR_RECORDS[0], CAR_RECORDS[1]),
        save.bytes.subarray(CAR_RECORDS[0], CAR_RECORDS[1]),
      ).length === 0;
      const fp = state.garage && state.garage.fingerprint !== undefined
        ? N.garageFingerprint(save.bytes) === state.garage.fingerprint
        : null;
      say(`Checksums settled · ${N.crcText(c)}`, 'dim');
      if (intact) {
        say(`Cars untouched${fp === null ? '' : ` · garage ${fp ? 'still paired' : 'fingerprint changed'}`}`, 'dim');
      } else {
        say('CARS CHANGED unexpectedly — do not export this file', 'err');
      }
    }
    afterWrite(opts);
    return true;
  } catch (err) {
    state.history.pop();
    say(err.message, 'err');
    return false;
  }
}

function commitGarage(label, mutate, opts = {}) {
  if (!state.garageBytes || !state.garageEntry) {
    say('This save has no GARAGE.DAT.', 'err');
    return false;
  }
  const before = state.garageBytes;
  const next = before.slice();
  pushHistory();
  try {
    mutate(next);
    state.garageBytes = next;
    refreshGarage();
    state.edits += 1;
    say(label, 'ok');
    say('GARAGE.DAT written (that file carries no checksums).', 'dim');
    const changed = state.garageOriginal
      ? N.changedRanges(state.garageOriginal, next).reduce((n, [s, e]) => n + (e - s), 0)
      : 0;
    if (changed) say(`${changed} B differ in GARAGE.DAT`, 'dim');
    afterWrite(opts);
    return true;
  } catch (err) {
    state.garageBytes = before;
    state.history.pop();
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
  return commitProfile(label, (save) => mutate(save.bytes, target.base), { car: true, ...opts });
}

function applyEveryCar(label, mutate, opts = {}) {
  const save = state.save;
  if (!save) return false;
  pushHistory();
  try {
    let cars = 0;
    for (const slot of allSlots()) {
      if (!slot.used) continue;
      const target = carTarget(slot.index);
      if (!target) continue;
      mutate(target.bytes, target.base, slot);
      cars += 1;
    }
    save.fixChecksums();
    const checks = save.checksums();
    if (!(checks.a && checks.b && checks.h)) throw new N.SaveError('checksums failed to settle');
    refreshGarage();
    state.edits += 1;
    say(label, 'ok');
    say(`${cars} car${cars === 1 ? '' : 's'} · ${N.crcText(checks)}`, 'dim');
    afterWrite({ render: true, ...opts });
    return true;
  } catch (err) {
    state.history.pop();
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
  return applyCarWrite(
    label,
    (bytes, base) => N.writeSetupAt(bytes, base, state.tuneEvent, setup),
  );
}

function fillCurvePattern(curve, values, pattern) {
  const setup = currentSetupBytes();
  if (!setup) return;
  for (let i = 0; i < N.CURVE_POINTS; i++) {
    if (pattern === 'stock') setup[curve.offset + i] = N.NEUTRAL_BYTE;
    else if (pattern === 'flat') setup[curve.offset + i] = N.MAX_TUNE_BYTE;
    else {
      const step = (N.MAX_TUNE_BYTE - N.NEUTRAL_BYTE) / (N.CURVE_POINTS - 1);
      setup[curve.offset + i] = Math.round(N.NEUTRAL_BYTE + step * i);
    }
  }
  applyCarWrite(
    `${curve.label} · ${pattern} · bay ${state.tuneCar}`,
    (bytes, base) => N.writeSetupAt(bytes, base, state.tuneEvent, setup),
    { render: true },
  );
}

function equipStockBody(bytes, base, widebody) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const setVisual = (slot, hash) => view.setUint32(base + 0x18 + slot * 4, (hash || 0) >>> 0, true);
  setVisual(6, widebody.none);
  [17, 18, 19, 20, 21, 22, 59, 60, 61, 62].forEach((slot) => setVisual(slot, 0));
  for (let i = 56; i < 68; i++) bytes[base + 0x310 + i] = 0;
}

function handleTuneAct(act, node) {
  if (!state.save || !state.tuneCar) return;

  if (act === 'tune-save') {
    saveTunePreset(state.tuneCar);
    return;
  }

  if (act === 'unique-all') {
    const values = carUniques(state.tuneCar) || [];
    const allOn = values.every(Boolean);
    const target = carTarget(state.tuneCar);
    if (!target) return;
    applyCarWrite(`${allOn ? 'Cleared' : 'Set'} all nine uniques · bay ${state.tuneCar}`,
      (bytes, base) => N.writeUniquesAt(bytes, base, N.UNIQUE_PERF_PARTS.map(() => !allOn)),
      { render: true });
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
      { render: true },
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
    }, { render: true });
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
      { render: true },
    );
  } else if (act === 'event-max') {
    for (const curve of N.TUNE_CURVES) {
      for (let i = 0; i < N.CURVE_POINTS; i++) setup[curve.offset + i] = N.MAX_TUNE_BYTE;
    }
    applyCarWrite(
      `${N.SETUP_NAMES[setupIndex]} · max curve · bay ${slotIndex}`,
      (bytes, base) => N.writeSetupAt(bytes, base, setupIndex, setup),
      { render: true },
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
      { render: true },
    );
  } else if (act === 'event-copy-all') {
    const block = new Uint8Array(N.SETUP_COUNT * N.SETUP_SIZE);
    for (let s = 0; s < N.SETUP_COUNT; s++) block.set(setup, s * N.SETUP_SIZE);
    applyCarWrite(
      `${N.SETUP_NAMES[setupIndex]} copied to all events · bay ${slotIndex}`,
      (bytes, base) => N.writeTuneAt(bytes, base, block),
      { render: true },
    );
  } else if (act === 'all-stock') {
    const block = new Uint8Array(N.SETUP_COUNT * N.SETUP_SIZE).fill(N.NEUTRAL_BYTE);
    applyCarWrite(
      `All event setups stock · bay ${slotIndex}`,
      (bytes, base) => N.writeTuneAt(bytes, base, block),
      { render: true },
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
    }, { render: true });
    if (done) {
      say(`${written} unlock bytes · extreme package (${families} active flags) and 9 uniques equipped`
        + (widebodyName ? ` · widebody ${widebodyName}` : ''), 'dim');
    }
  } else if (act === 'unlock-body') {
    let written = 0;
    const done = applyCarWrite(`Unlocked body kits · bay ${slotIndex}`, (bytes, base) => {
      written = N.unlockCategoryAt(bytes, base, 'body');
    }, { render: true });
    if (done) say(`${written} body-part bytes set to FF · every body kit bought`, 'dim');
  }
}

function saveTunePreset(slotIndex) {
  const tune = carTune(slotIndex);
  if (!tune) return;
  const slots = allSlots();
  const slot = slots.find((s) => s.index === slotIndex);
  if (!slot) return;
  const name = `${N.carLabel(slot.carType) || 'car'} · slot ${slotIndex}`;
  state.tunes[name] = {
    tune: Array.from(tune.block).map((b) => b.toString(16).padStart(2, '0')).join(''),
    uniques: tune.uniques.slice(),
  };
  try {
    localStorage.setItem(TUNES_KEY, JSON.stringify(state.tunes));
  } catch (err) {
    say(`Could not store the preset (${err.message}).`, 'err');
    return;
  }
  say(`Saved preset "${name}"`, 'ok');
  say('Kept in this browser · pick it from the preset list.', 'dim');
  renderDyno();
}

function hexToBytes(hex) {
  const out = new Uint8Array(hex.length >> 1);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
  return out;
}

function applyTunePreset(name, slotIndex) {
  const preset = state.tunes[name];
  if (!preset) return;
  const block = hexToBytes(preset.tune);
  if (block.length !== N.SETUP_COUNT * N.SETUP_SIZE) {
    say(`Preset "${name}" is damaged.`, 'err');
    return;
  }
  applyCarWrite(`Applied preset "${name}" · bay ${slotIndex}`, (bytes, base) => {
    N.writeTuneAt(bytes, base, block);
    N.writeUniquesAt(bytes, base, preset.uniques);
  }, { render: true });
}

/* =========================================================
   export / revert
   ========================================================= */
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
      }
    } else {
      const name = `${(save.name || 'profile').replace(/[\\/:*?"<>|]/g, '_')}.profile`;
      saveAs(new Blob([save.bytes], { type: 'application/octet-stream' }), name);
      say(`Exported ${name}`, 'ok');
    }

    markExported();
    say(`${N.moneyText(save.money)} · ${N.crcText(save.checksums())}`, 'dim');
  } catch (err) {
    say(err.message, 'err');
  }
}

function markExported() {
  state.original = state.save.bytes.slice();
  state.garageOriginal = state.garageBytes ? state.garageBytes.slice() : null;
  state.history = [];
  state.edits = 0;
  syncTopbar();
  syncDiagnostics();
  syncSession();
  renderRoster();
  syncWorkbenchHeader();
}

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

function renamePath(path, from, to) {
  return path.split('/').map((segment) => {
    if (segment === from) return to;
    if (segment.startsWith(`${from}.`)) return `${to}${segment.slice(from.length)}`;
    return segment;
  }).join('/');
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
  state.view = 'garage';
  state.tuneCar = null;
  state.tuneEvent = 0;
  state.filter = 'all';
  state.history = [];
  state.edits = 0;
  state.rawOpen = false;
}

/* =========================================================
   views
   ========================================================= */
function applyView() {
  const ready = !!state.save;
  const workbench = ready && state.view === 'workbench';
  el.viewGarage.hidden = workbench;
  el.viewWorkbench.hidden = !workbench;
  el.idleCard.hidden = ready;
  el.sessionCard.hidden = !ready;
  el.rosterCard.hidden = !ready;
  el.diagnostics.hidden = !ready;
}

function renderAll() {
  ensureTuneCar();
  applyView();
  syncTopbar();
  syncSession();
  syncDiagnostics();
  renderRoster();
  syncRoam();
  renderRing();
  if (state.view === 'workbench') renderWorkbench();
}

/* =========================================================
   live session fields
   ========================================================= */
let moneyTimer = 0;
let nameTimer = 0;

function commitMoney(text) {
  if (!state.save) return;
  if (!String(text).trim()) return;
  try {
    const value = N.parseMoneyInput(text);
    if (value === state.save.money) return;
    commitProfile(`Credits set to ${N.moneyText(value)}`, (save) => save.setMoney(value));
    if (document.activeElement !== el.money) el.money.value = String(state.save.money);
  } catch (err) {
    say(err.message, 'err');
  }
}

function commitName(text) {
  if (!state.save) return;
  if (!text) return;
  if (text === state.save.name) return;
  try {
    commitProfile(`Driver renamed to ${text}`, (save) => save.setName(text));
    const rename = pendingRename();
    if (rename) say(`Profile folder becomes ${rename.profile} on export.`, 'dim');
  } catch (err) {
    say(err.message, 'err');
    if (document.activeElement !== el.name) el.name.value = state.save.name;
  }
}

function nudgeStage(delta) {
  if (!state.save) return;
  const next = Math.max(0, Math.min(6, state.save.stage + delta));
  if (next === state.save.stage) return;
  commitProfile(`Career stage set to ${next}`, (save) => save.setStage(next));
}

/* =========================================================
   wiring
   ========================================================= */
el.loadBanner.addEventListener('click', openLoad);
el.modalClose.addEventListener('click', closeLoad);
el.loadModal.addEventListener('click', (event) => { if (event.target === el.loadModal) closeLoad(); });

el.dropzone.addEventListener('click', () => el.file.click());
el.dropzone.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); el.file.click(); }
});

el.file.addEventListener('change', () => {
  const file = el.file.files && el.file.files[0];
  el.file.value = '';
  if (!file) return;
  closeLoad();
  loadFile(file);
});

/* Drag & drop: accept a dropped save anywhere on the page. The modal is only
   closed once the file has actually loaded, so a drop never leaves the loader
   sitting on top of an already-open save. */
let dragDepth = 0;

function dragHasFiles(event) {
  const types = event.dataTransfer && event.dataTransfer.types;
  return !!types && Array.from(types).includes('Files');
}

document.addEventListener('dragenter', (event) => {
  if (!dragHasFiles(event)) return;
  event.preventDefault();
  dragDepth += 1;
  el.dropzone.classList.add('is-over');
});

document.addEventListener('dragover', (event) => {
  if (!dragHasFiles(event)) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = 'copy';
});

document.addEventListener('dragleave', (event) => {
  if (!dragHasFiles(event)) return;
  dragDepth = Math.max(0, dragDepth - 1);
  if (dragDepth === 0) el.dropzone.classList.remove('is-over');
});

document.addEventListener('drop', (event) => {
  event.preventDefault();
  dragDepth = 0;
  el.dropzone.classList.remove('is-over');
  const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
  if (!file) return;
  loadFile(file);
});

/* credits */
el.money.addEventListener('input', () => {
  window.clearTimeout(moneyTimer);
  moneyTimer = window.setTimeout(() => commitMoney(el.money.value), 320);
});
el.money.addEventListener('change', () => {
  window.clearTimeout(moneyTimer);
  commitMoney(el.money.value);
});
el.money.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    window.clearTimeout(moneyTimer);
    commitMoney(el.money.value);
  }
});

el.creditsPresets.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-money]');
  if (!button || !state.save) return;
  el.money.value = button.dataset.money;
  window.clearTimeout(moneyTimer);
  commitMoney(button.dataset.money);
});

/* driver */
el.name.addEventListener('input', () => {
  window.clearTimeout(nameTimer);
  nameTimer = window.setTimeout(() => commitName(el.name.value.trim()), 420);
});
el.name.addEventListener('change', () => {
  window.clearTimeout(nameTimer);
  commitName(el.name.value.trim());
});
el.name.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    window.clearTimeout(nameTimer);
    commitName(el.name.value.trim());
  }
});

/* stage */
el.stageUp.addEventListener('click', () => nudgeStage(1));
el.stageDown.addEventListener('click', () => nudgeStage(-1));

/* roam */
function syncRoam() {
  const on = el.clearRoam.checked;
  const label = el.clearRoam.closest('.rocker');
  if (label) {
    label.classList.toggle('is-on', on);
    label.setAttribute('aria-checked', on ? 'true' : 'false');
  }
  el.roamState.textContent = on ? 'ENABLED' : 'DISABLED';
}
el.clearRoam.addEventListener('change', () => {
  localStorage.setItem(ROAM_KEY, el.clearRoam.checked ? 'on' : 'off');
  syncRoam();
});

/* roster */
el.filterCareer.addEventListener('click', () => {
  state.filter = 'career';
  renderRoster();
});
el.filterAll.addEventListener('click', () => {
  state.filter = 'all';
  renderRoster();
});

el.carsBody.addEventListener('click', (event) => {
  const card = event.target.closest('.car-card[data-slot]');
  if (!card) return;
  openWorkbench(Number(card.dataset.slot));
});
el.carsBody.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  const card = event.target.closest('.car-card[data-slot]');
  if (!card) return;
  event.preventDefault();
  openWorkbench(Number(card.dataset.slot));
});

/* workbench nav */
el.backToGarage.addEventListener('click', () => {
  state.view = 'garage';
  renderAll();
  window.scrollTo({ top: 0, behavior: 'auto' });
});

el.carSelect.addEventListener('change', () => {
  state.tuneCar = Number(el.carSelect.value);
  state.tuneEvent = 0;
  renderWorkbench();
});

function cycleCar(delta) {
  const slots = tuningSlots();
  if (slots.length < 2) return;
  const at = slots.findIndex((slot) => slot.index === state.tuneCar);
  const next = slots[(at + delta + slots.length) % slots.length];
  state.tuneCar = next.index;
  state.tuneEvent = 0;
  renderWorkbench();
}
el.carPrev.addEventListener('click', () => cycleCar(-1));
el.carNext.addEventListener('click', () => cycleCar(1));

/* dyno interactions */
el.wbDyno.addEventListener('click', (event) => {
  const rawToggle = event.target.closest('[data-raw-toggle]');
  if (rawToggle) {
    state.rawOpen = !state.rawOpen;
    renderDyno();
    return;
  }
  const tab = event.target.closest('button[data-tune-event]');
  if (tab) {
    state.tuneEvent = Number(tab.dataset.tuneEvent);
    renderDyno();
    return;
  }
  const act = event.target.closest('[data-tune-act]');
  if (!act) return;

  const name = act.dataset.tuneAct;
  const commands = ['unlock-all', 'equip-extreme', 'unlock-body', 'unlock-every-car'];
  if (act.classList.contains('toggle-checkbox') && commands.includes(name)) {
    if (act.dataset.busy) return;
    act.dataset.busy = '1';
    /* let the momentary switch visibly throw to 1 before the write re-renders it */
    window.setTimeout(() => {
      handleTuneAct(name, act);
      if (act.isConnected) {
        act.checked = false;
        delete act.dataset.busy;
      }
    }, 650);
    return;
  }

  handleTuneAct(name, act);
});

el.wbDyno.addEventListener('dblclick', (event) => {
  const label = event.target.closest('[data-reset-index]');
  if (!label) return;
  const index = Number(label.dataset.resetIndex);
  commitTuneField(index, N.NEUTRAL_BYTE);
});

el.wbDyno.addEventListener('input', (event) => {
  const input = event.target.closest('[data-tune-index]');
  if (!input) return;
  const field = input.closest('.slider-row');
  if (!field) return;
  const range = field.querySelector('input[type="range"]');
  const number = field.querySelector('.slider-row__num');
  const raw = input === number ? number.value : range.value;
  if (raw === '') return;
  const value = Math.max(0, Math.min(N.MAX_TUNE_BYTE, Math.round(Number(raw) || 0)));
  range.value = String(value);
  number.value = String(value);
});

el.wbDyno.addEventListener('change', (event) => {
  if (event.target.id === 'tune-preset') {
    if (event.target.value) applyTunePreset(event.target.value, state.tuneCar);
    return;
  }
  if (event.target.id === 'tune-widebody') {
    const slot = selectedSlot();
    const widebody = slot ? widebodyFor(N.carName(slot.carType)) : null;
    if (!slot || !widebody) return;
    if (event.target.value === '__none') {
      applyCarWrite(`Stock body restored · bay ${state.tuneCar}`, (bytes, base) => {
        equipStockBody(bytes, base, widebody);
      }, { render: true });
      return;
    }
    const kit = widebody.kits.find((k) => k.name === event.target.value);
    if (!kit) return;
    applyCarWrite(`Widebody ${kit.name} equipped · bay ${state.tuneCar}`, (bytes, base) => {
      N.equipWidebodyAt(bytes, base, kit);
    }, { render: true });
    return;
  }
  const input = event.target.closest('[data-tune-index]');
  if (!input || !input.isConnected) return;
  if (input.value === '') {
    renderDyno();
    return;
  }
  const value = Number(input.value);
  if (!Number.isFinite(value)) {
    renderDyno();
    return;
  }
  commitTuneField(Number(input.dataset.tuneIndex), value);
});

/* ring drawer */
el.ringToggle.addEventListener('click', () => {
  const open = el.ringDrawer.hidden;
  el.ringDrawer.hidden = !open;
  el.ringToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
});
el.ringClear.addEventListener('click', () => {
  writeRing([]);
  renderRing();
  say('Backup ring cleared', 'ok');
});

/* global actions */
el.exportSave.addEventListener('click', download);

document.addEventListener('keydown', (event) => {
  const mod = event.ctrlKey || event.metaKey;
  if (mod && event.key.toLowerCase() === 's') {
    event.preventDefault();
    download();
    return;
  }
  if (mod && event.key.toLowerCase() === 'z') {
    event.preventDefault();
    undo();
    return;
  }
  if (event.key === 'Escape' && !el.loadModal.hidden) closeLoad();
}, true);

/* boot */
el.clearRoam.checked = localStorage.getItem(ROAM_KEY) !== 'off';
syncRoam();
el.clearRoam.addEventListener('change', syncRoam);

renderRing();
applyView();
syncTopbar();
