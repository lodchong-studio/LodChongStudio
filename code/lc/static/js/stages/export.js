// "Export All", the last stage: every prop's finished model - the bake, else the clean mesh, else its Omni-Texture or
// 3D model (rules.finishedStage, the hub's exports.Exporter.save_all) - saved into its own folder of the project's
// exports folder, ready to drag into a game engine. The call to action that leads here ("Export all") moves the page
// at once and starts the saving (exportAll): the props are saved one after another (POST .../export-all
// {props: [one]}), each tile saying where its prop is and the panel how many are done; a toast says what came of it.
// The workbench shows the prop's finished model where it stands in its saved files (placed in All Pivots).
// Rigging (skeletons for characters) is to come.

import { api, projectApi } from '../api.js';
import { h, plural } from '../dom.js';
import { icon } from '../icons.js';
import { boxesOf, emit, getProp, projectId } from '../store.js';
import { placementsSaved } from '../actions.js';
import { progressBar } from '../controls.js';
import { attempt, toast } from '../ui.js';
import {
  afterMove, boxFile, boxHeading, discordCorner, donateCorner, emptyState, fadeIn, finishedModel, focusBox, thumbUrl,
} from './common.js';
import { DEFAULT_VIEW, modelPane, toastSaved } from './preview.js';
import { finishedStage } from './rules.js';

const SAVES = 'Every prop’s finished model is saved into its own folder of the project’s exports folder, ready to drag '
  + 'into your game engine: the baked clean mesh, else the clean mesh, else the 3D model. Rigging (skeletons for '
  + 'characters) is coming later.';
const NOTHING = 'Nothing to save yet: it has no 3D model';

/** Opens the project's exports folder in File Explorer (the saving never opens it). */
const openExports = () => attempt(() => api('POST', '/api/open-folder', { which: 'exports', project: projectId() }));

const FORMAT_KEY = 'lc.exportFormats';
const LOD_KEY = 'lc.exportMakeLods';
const FORMAT_OPTIONS = [
  { id: 'glb', label: '.glb', title: 'glTF Binary (.glb)' },
  { id: 'fbx', label: '.fbx', title: 'Autodesk FBX (.fbx) with embedded textures' },
  { id: 'obj', label: '.obj', title: 'Wavefront OBJ (.obj + .mtl + PNG maps)' },
  { id: 'blend', label: '.blend', title: 'Blender 5.0 (.blend + Sollumz normal_spec.sps + 3 DDS textures)' },
];
const VALID_FORMATS = new Set(FORMAT_OPTIONS.map((f) => f.id));

let makeLods = (() => {
  try { return localStorage.getItem(LOD_KEY) === '1'; } catch { return false; }
})();
const saveMakeLods = () => {
  try { localStorage.setItem(LOD_KEY, makeLods ? '1' : '0'); } catch {}
};

function loadFormats() {
  try {
    const raw = JSON.parse(localStorage.getItem(FORMAT_KEY) || 'null');
    if (Array.isArray(raw)) {
      const clean = raw.filter((f) => VALID_FORMATS.has(f));
      if (clean.length) return new Set(clean);
    }
  } catch {}
  return new Set(['glb', 'blend']);
}

const pickedFormats = loadFormats();
const saveFormats = () => {
  try { localStorage.setItem(FORMAT_KEY, JSON.stringify([...pickedFormats])); } catch {}
};
const selectedFormats = () => FORMAT_OPTIONS.map((f) => f.id).filter((id) => pickedFormats.has(id));

// The saving under way, or the one done last: {project, ids (the props, in order), at (the one being saved; null once
// all are through), results (prop id -> {saved, words}), warnings, answer (the hub's last: the folder)}.
let run = null;
const runHere = () => (run?.project === projectId() ? run : null);
const saving = () => !!runHere() && runHere().at !== null;

/** The tiles and the panel follow the saving (the shell draws the page again). */
const changed = () => emit('export');

/**
 * Saves every prop that has a finished model (or only `onlyIds` when given), one after another, each where All Pivots
 * placed it (those placements reach the hub first). Nothing while a saving runs.
 */
export async function exportAll(onlyIds = null) {
  if (saving()) return;
  const formats = selectedFormats();
  if (!formats.length) {
    toast('Select at least one format (.glb, .fbx, .obj, or .blend) first.', 'warn');
    return;
  }
  const project = projectId();
  const eligible = boxesOf().filter(finishedStage).map((b) => b.id);
  const ids = onlyIds ? onlyIds.filter((id) => eligible.includes(id)) : eligible;
  if (!ids.length) return;
  const mine = { project, ids, at: ids[0], results: new Map(), warnings: [], answer: null };
  run = mine;
  changed();
  await placementsSaved();
  for (const id of ids) {
    if (projectId() !== project) break;           // another project opened: this one's saving stops
    mine.at = id;
    changed();
    try {
      const answer = await api('POST', `${projectApi(project)}/export-all`, { props: [id], formats, make_lods: makeLods });
      mine.answer = answer;
      mine.warnings.push(...(answer?.warnings || []));
      mine.results.set(id, { saved: true });
    } catch (e) {
      mine.results.set(id, { saved: false, words: e?.message || String(e) });
    }
  }
  mine.at = null;
  changed();
  if (projectId() === project) tell(mine);
}

/** Opens the given prop's finished model in Blender 5.0 with Sollumz normal_spec.sps + DDS textures. */
async function openInBlender(prop) {
  if (!prop || saving()) return;
  const stage = finishedStage(prop);
  if (!stage || stage === 'retopo') {
    toast('This prop needs a 3D, Omni-Texture, or Projection model to open in Blender.', 'warn');
    return;
  }
  await attempt(async () => {
    const answer = await api('POST', `${projectApi()}/props/${encodeURIComponent(prop.id)}/blender`, { stage, make_lods: makeLods });
    toastSaved(answer?.shown || '.blend', answer);
  });
}

/** The toast once a saving is through: where the props went, what was warned of, which ones failed and why. */
function tell(done) {
  const failed = done.ids.filter((id) => done.results.get(id)?.saved === false);
  const saved = done.ids.filter((id) => done.results.get(id)?.saved);
  if (saved.length) toastSaved(plural(saved.length, 'prop'), { ...done.answer, warnings: done.warnings });
  if (failed.length) {
    toast(failed.map((id) => `${getProp(id)?.name || id}: ${done.results.get(id).words}`).join(' '), 'error', 12000);
  }
}

/**
 * The panel's account of the saving: how far it is (the prop at work, a bar), or what came of the last one; with
 * "Export all" (again) and the button that opens the exports folder. -> its element, with sync().
 */
function savingBox(getCurrentProp) {
  const title = h('div', { class: 'ex-title' });
  const now = h('div', { class: 'hint' });
  const bar = progressBar(0);
  const problems = h('ul', { class: 'ex-problems' });

  const fmtButtons = FORMAT_OPTIONS.map((opt) => {
    const btn = h('button', {
      type: 'button',
      class: 'ex-fmt',
      title: opt.title,
      onclick: () => {
        if (pickedFormats.has(opt.id)) pickedFormats.delete(opt.id);
        else pickedFormats.add(opt.id);
        saveFormats();
        el.sync();
      },
    }, opt.label);
    return { id: opt.id, btn };
  });
  const lodToggle = h('button', {
    type: 'button',
    class: 'ex-fmt',
    title: 'สร้าง _LOD1 (50%), _LOD2 (25%), _LOD3 (12.5%) อัตโนมัติในไฟล์ .blend สำหรับ FiveM',
    onclick: () => {
      makeLods = !makeLods;
      saveMakeLods();
      el.sync();
    },
  }, 'Auto-LOD (LOD1–3)');

  const qaBadge = h('div', {
    class: 'hint',
    style: 'padding: 8px 10px; border-radius: 8px; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); font-size: 12px; line-height: 1.45;',
  });

  const formatsBox = h('div', { class: 'ex-formats' },
    h('div', { class: 'ex-formats-label' }, 'Export formats'),
    h('div', { class: 'ex-formats-row' }, ...fmtButtons.map((f) => f.btn), lodToggle),
  );

  const exportOne = h('button', {
    class: 'btn primary',
    onclick: () => {
      const p = getCurrentProp();
      if (p) exportAll([p.id]);
    },
  }, icon('download'), 'Export this prop');
  const againWords = h('span', null, 'Export all');
  const again = h('button', { class: 'btn', onclick: () => exportAll() }, icon('folder'), againWords);
  const blenderBtn = h('button', {
    class: 'btn',
    title: 'Export .blend + 3 DDS textures (Sollumz normal_spec.sps) and open in Blender 5.0',
    onclick: async () => {
      blenderBtn.disabled = true;
      try { await openInBlender(getCurrentProp()); } finally { el.sync(); }
    },
  }, icon('cube'), 'Open in Blender');
  const open = h('button', { class: 'btn ghost', onclick: openExports }, icon('folder'), 'Open the exports folder');
  const el = h('div', { class: 'ex-box' }, formatsBox, qaBadge, title, now, bar, problems,
    h('div', { class: 'ex-buttons' }, exportOne, again, blenderBtn, open), h('p', { class: 'hint' }, SAVES));
  el.sync = () => {
    const mine = runHere();
    const through = mine ? mine.results.size : 0;
    const failed = mine ? mine.ids.filter((id) => mine.results.get(id)?.saved === false) : [];
    const working = saving();
    const hasFormats = selectedFormats().length > 0;
    const current = getCurrentProp();
    const currentStage = current ? finishedStage(current) : null;

    for (const { id, btn } of fmtButtons) {
      btn.classList.toggle('on', pickedFormats.has(id));
      btn.disabled = working;
    }
    lodToggle.classList.toggle('on', makeLods);
    lodToggle.disabled = working;

    // Pre-Export QA Summary Badge
    if (!current || !currentStage) {
      qaBadge.hidden = true;
    } else {
      qaBadge.hidden = false;
      const retopo = current.retopo || {};
      const picked = retopo.picked && retopo.results ? retopo.results[retopo.picked] : null;
      const warns = [];
      const okParts = [];
      if (currentStage === 'projection') okParts.push('Baked Low-Poly ✅');
      else if (currentStage === 'retopo') warns.push('ยังไม่ได้ Projection/Bake เท็กซ์เจอร์');
      else warns.push('ส่งออกตัว High-Poly (ยังไม่ได้ Retopo)');
      if (picked) {
        const verts = picked.vertices || picked.verts;
        if (verts) okParts.push(`${Number(verts).toLocaleString()} verts`);
        const openEdges = Number(picked.open_edges ?? picked.openEdges ?? 0);
        if (openEdges > 0) warns.push(`พบขอบเปิด ${openEdges} เส้น (แนะนำเปิด Fill Holes ใน Retopo)`);
        else okParts.push('Watertight ✅');
      }
      if (pickedFormats.has('blend')) {
        okParts.push(makeLods ? 'DDS + LOD1–3 ✅' : 'DDS-Only (.blend) ✅');
      }
      qaBadge.style.borderColor = warns.length ? 'rgba(255, 193, 7, 0.35)' : 'rgba(80, 220, 140, 0.35)';
      qaBadge.textContent = warns.length
        ? `🔍 QA: ${okParts.join(' · ')} | ⚠️ ${warns.join(' · ')}`
        : `🔍 QA ผ่านพร้อมส่งออก: ${okParts.join(' · ')}`;
    }

    bar.hidden = !working;
    bar.set(working ? through / mine.ids.length : 0);
    const saved = through - failed.length;
    title.textContent = working ? `Saving ${Math.min(through + 1, mine.ids.length)} of ${mine.ids.length} props…`
      : !mine ? 'Ready to export'
        : saved ? `Saved ${plural(saved, 'prop')} into ${String(mine.answer?.folder || 'the exports folder').replace(/\//g, '\\')}`
          : 'Nothing was saved';
    now.textContent = working ? getProp(mine.at)?.name || '' : '';
    now.hidden = !working;
    const notes = mine && !working ? [...mine.warnings, ...failed.map((id) => `${getProp(id)?.name || id}: ${mine.results.get(id).words}`)] : [];
    problems.replaceChildren(...notes.map((words) => h('li', null, words)));
    problems.hidden = !notes.length;
    exportOne.disabled = working || !hasFormats || !currentStage;
    again.disabled = working || !hasFormats || !boxesOf().some(finishedStage);
    againWords.textContent = mine ? 'Export all again' : 'Export all';
    blenderBtn.disabled = working || !currentStage || currentStage === 'retopo';
  };
  return el;
}

let host = null;
let ctx = null;
let view = null;         // the prop view on screen: {key, el, update(prop), destroy()}
let shownId = null;      // the prop shown last, kept while nobody picks another
let lastView = DEFAULT_VIEW;   // the map view picked last, kept from prop to prop

function buildProp(prop) {
  const pane = modelPane({ discord: true, onView: (mode) => { lastView = mode; }, groundLights: true });
  const heading = boxHeading();
  let currentProp = prop;
  const box = savingBox(() => currentProp);
  const el = h('div', { class: 'sv sv-exporting' }, h('div', { class: 'sv-media' }, pane.el),
    h('div', { class: 'sv-side' }, h('div', { class: 'sv-side-scroll' }, heading, box)));

  let shown = null;
  const update = (p) => {
    currentProp = p;
    heading.set(p, '', thumbUrl(p, 'projection') || thumbUrl(p, 'mesh')
      || (p.images?.chosen ? thumbUrl(p, 'images') || boxFile(p, p.images.chosen, 'images') : null));
    box.sync();
    const model = finishedModel(p);
    const key = model ? `${model.url}|${JSON.stringify(p.placement || null)}` : 'none';
    if (key === shown) return;
    shown = key;
    if (!model) {
      pane.message(emptyState('cube', 'No 3D model yet', 'This prop becomes 3D in the 3D stage first.'));
      return;
    }
    pane.show(model.url, model.kind, { view: lastView, placement: p.placement || null, ...afterMove(ctx, model.snapshot) });
  };
  return { key: prop.id, el, update, destroy: () => pane.destroy() };
}

function buildEmpty() {
  const el = h('div', { class: 'sv sv-exporting sv-single' },
    h('div', { class: 'sv-stagebox' }, emptyState('folder', 'Nothing to export yet', 'Make some 3D models in the 3D stage first.'),
      donateCorner(), discordCorner()));
  return { key: 'empty', el, update() {}, destroy() {} };
}

function render() {
  if (!host) return;
  const { box: prop } = focusBox(ctx, 'export', { previousId: shownId });
  shownId = prop?.id ?? null;
  if (view?.key !== (prop ? prop.id : 'empty')) {
    view?.destroy();
    view = prop ? buildProp(prop) : buildEmpty();
    host.replaceChildren(view.el);
    fadeIn(view.el);
  }
  if (prop) view.update(prop);
}

export default {
  id: 'export',
  title: 'Export',
  // The call to action that leads here starts the saving and moves on at once: the page shows how far it is.
  enter: {
    label: 'Export all',
    hover: 'Saves every prop’s finished model, each prop in its own folder of the project’s exports folder, ready to drag into your game engine.',
    gate: () => (boxesOf().some(finishedStage) ? { enabled: true }
      : { enabled: false, hint: 'Nothing to export yet: make a 3D model first.' }),
    run() {
      exportAll();
    },
  },
  plus: null,

  mount(el, c) {
    host = el;
    ctx = c;
    render();
  },

  update(c) {
    ctx = c;
    render();
  },

  unmount() {
    view?.destroy();
    view = null;
    host = null;
  },

  /** A prop's tile: waiting, being saved, saved or why not, while a saving runs and after it. */
  status(prop) {
    const mine = runHere();
    const result = mine?.results.get(prop.id);
    if (result) return result.saved ? { state: 'done', message: 'Saved into the exports folder' } : { state: 'error', message: result.words };
    if (mine && mine.at !== null && mine.ids.includes(prop.id)) {
      return mine.at === prop.id ? { state: 'processing', message: 'Being saved…' } : { state: 'waiting', message: 'Waits to be saved' };
    }
    return finishedStage(prop) ? null : { state: 'unreachable', message: NOTHING };
  },

  /** The prop the workbench shows. */
  shownId: () => shownId,

  ctaEnabled: () => ({ enabled: false, hint: 'This is the last stage.' }),
};
