// The header: the logo, the project menu on the left (a folder and the open project's name; "Save as" to
// name an untitled one, rename, new project, recent projects, its folder), the stages in a row with the one the
// artist is in marked - each a button that goes there (shell.js jump), and under a hovered one that may be skipped a
// "Skip" button (stages.js skipStage) -, and on the right the install progress
// while tools are still being installed and the settings gear. (Donate is in the bottom-left corner of every
// stage's viewport: stages/common.js donateCorner.)
// There is no Save: everything is saved as it happens; naming a project is all "Save as" does.

import { api } from '../api.js';
import { h, plural, timeAgo } from '../dom.js';
import { icon } from '../icons.js';
import { STAGES, emit, on, projectId, store } from '../store.js';
import { createProject, openProject, renameProject } from '../actions.js';
import { attempt, modal } from '../ui.js';
import { shake } from './anim.js';
import { hideTip, popupMenu, showTip } from './popups.js';
import { openSettings } from './settings.js';
import { mountInstallCard } from './install.js';
import { SKIPPABLE, STAGE_INFO, skipStage, skippedStages } from './stages.js';

const RECENT = 8;
const HELD_MS = 4000;      // how long a stage clicked says why the page did not go there
const DISCORD_URL = 'https://discord.gg/Yr4x6sEDdX';
const SUPPORT_URL = 'https://sociabuzz.com/lodchong_studio/tribe';

function openSupportModal() {
  const card = (href, badge, title, desc, cls) => h('a', {
    class: `support-card ${cls}`, href, target: '_blank', rel: 'noopener',
  },
    h('span', { class: 'support-badge' }, badge),
    h('span', { class: 'support-info' },
      h('span', { class: 'support-title' }, title),
      h('span', { class: 'support-desc' }, desc),
    ),
    h('span', { class: 'support-arrow' }, '↗'),
  );
  modal({
    title: '🐱 ช่วยค่าเปียกแมว · LodChong Studio',
    body: h('div', { class: 'stack support-modal' },
      h('p', { class: 'support-lead' },
        'LodChong Studio เปิดให้ใช้งานฟรี 100% หากโปรแกรมนี้ช่วยงานคุณได้ สามารถสนับสนุนค่าอาหารเปียกแมวและค่าพัฒนาต่อได้ด้านล่างเลยครับ 💚'),
      h('div', { class: 'support-cards' },
        card(SUPPORT_URL, '🐱', 'SociaBuzz · ช่วยค่าเปียกแมว', 'รองรับพร้อมเพย์ QR (ไทย), บัตรเครดิต และ PayPal (ต่างชาติ)', 'th'),
      ),
      h('div', { class: 'support-foot' },
        'มีคำถามหรืออยากแนะนำฟีเจอร์? ',
        h('a', { href: DISCORD_URL, target: '_blank', rel: 'noopener' }, 'เข้าร่วม Discord ของเรา'),
      ),
    ),
    actions: [{ label: 'ปิด', value: true }],
  });
}

const isUntitled = () => !!(store.project?.untitled
  ?? store.projects.find((p) => p.id === projectId())?.untitled);

export function mountHeader(host) {
  const name = h('span', { class: 'pm-name' });
  const dot = h('span', { class: 'pm-dot', title: 'Not named yet. Your work is saved all the same; “Save as…” gives the project a name.' });
  const trigger = h('button', {
    type: 'button', class: 'pm-button', 'aria-haspopup': 'menu', 'aria-expanded': 'false',
    title: 'Project: name it, start a new one or open another',
    onclick: () => openMenu(),
  }, icon('folder', 'pm-folder'), h('span', { class: 'pm-label' }, name, dot), icon('chevron', 'pm-chevron'));
  const menuWrap = h('div', { class: 'project-menu' }, trigger);
  // A dot on it while Settings has a note (lodchong-studio-config.ini changed: start again; an extra model folder
  // that is not there), with the note on hover.
  const gearDot = h('span', { class: 'gear-dot', hidden: true });
  const gear = h('button', { type: 'button', class: 'icon-btn header-gear', title: 'Settings', 'aria-label': 'Settings', onclick: () => openSettings() },
    icon('gear'), gearDot);
  const syncGear = () => {
    const notes = (store.status?.settings_warnings || []).filter((w) => typeof w === 'string' && w);
    gearDot.hidden = !notes.length;
    gear.title = notes.length ? ['Settings', ...notes].join('\n') : 'Settings';
  };
  const installSlot = h('div', { class: 'install-slot' });
  // The stages, first to last, by their names, a line from each to the next: the one the artist is in stands out,
  // those before it are lit, those to come dim, a skipped one fainter still. Under a hovered stage that may be skipped:
  // its "Skip" button (no tooltip on such a stage: it would lie over the button).
  const steps = STAGES.map((stage) => h('button', {
    type: 'button', class: 'st-step', title: SKIPPABLE.includes(stage) ? null : STAGE_INFO[stage].tip,
    onclick: () => emit('goto-stage', stage),
  }, h('span', { class: 'st-name' }, STAGE_INFO[stage].title)));
  const skips = new Map(SKIPPABLE.map((stage) => {
    const button = h('button', {
      type: 'button', class: 'st-skip',
      onclick: () => {
        button.blur?.();      // (a click's focus would keep the button shown once the pointer has left)
        attempt(() => skipStage(stage, !skippedStages().includes(stage)));
      },
    });
    return [stage, button];
  }));
  const cells = STAGES.map((stage, i) => h('span', { class: 'st-cell' }, steps[i], skips.get(stage)));
  const links = steps.slice(1).map(() => h('span', { class: 'st-link' }));
  const trail = h('nav', { class: 'stage-trail', 'aria-label': 'Stages' },
    cells.flatMap((cell, i) => (i ? [links[i - 1], cell] : [cell])));
  function showStage() {
    const at = Math.max(0, STAGES.indexOf(store.project?.ui?.stage));
    const skipped = skippedStages();
    steps.forEach((step, i) => {
      const stage = STAGES[i];
      step.classList.toggle('on', i === at);
      step.classList.toggle('past', i < at);
      step.classList.toggle('skipped', skipped.includes(stage));
      if (i === at) step.setAttribute('aria-current', 'step');
      else step.removeAttribute('aria-current');
      const skip = skips.get(stage);
      if (!skip) return;
      const name = STAGE_INFO[stage].title;
      skip.textContent = skipped.includes(stage) ? 'Don’t skip' : 'Skip';
      skip.title = skipped.includes(stage)
        ? `${name} is skipped: the buttons that lead from stage to stage pass over it. Click to take it in again.`
        : `Skip ${name}: the buttons that lead from stage to stage pass over it, in every project. `
          + `${STAGE_INFO[stage].tip}.`;
    });
    links.forEach((link, i) => link.classList.toggle('past', i < at));
  }
  const gpuDot = h('span', { class: 'gpu-dot' });
  const gpuName = h('span', { class: 'gpu-name' });
  const gpuVram = h('span', { class: 'gpu-vram' });
  const gpuBarFill = h('span', { class: 'gpu-bar-fill' });
  const gpuPill = h('button', {
    type: 'button', class: 'header-gpu', hidden: true,
    onclick: () => openSettings('diagnostics'),
  }, gpuDot, gpuName, h('span', { class: 'gpu-sep' }, '·'), gpuVram, h('span', { class: 'gpu-bar' }, gpuBarFill));

  const syncGpu = () => {
    const gpu = store.status?.gpu;
    if (!gpu?.vram_total_mb) {
      gpuPill.hidden = true;
      return;
    }
    const totalGb = gpu.vram_total_mb / 1024;
    const usedGb = (gpu.vram_used_mb || 0) / 1024;
    const freeGb = Math.max(0, totalGb - usedGb);
    const pct = Math.min(100, Math.max(0, Math.round((usedGb / totalGb) * 100)));
    const shortName = String(gpu.name || 'GPU').replace(/^NVIDIA\s+GeForce\s+/i, '').replace(/^NVIDIA\s+/i, '');
    gpuPill.hidden = false;
    gpuPill.dataset.level = pct >= 90 ? 'high' : pct >= 75 ? 'mid' : 'low';
    gpuName.textContent = shortName;
    gpuVram.textContent = `VRAM เหลือ ${freeGb.toFixed(1)} / ${totalGb.toFixed(0)} GB`;
    gpuBarFill.style.width = `${pct}%`;
    gpuPill.title = `${gpu.name} · ใช้ไป ${usedGb.toFixed(1)} GB · เหลือ ${freeGb.toFixed(1)} GB จาก ${totalGb.toFixed(1)} GB (คลิกเพื่อดูรายละเอียด)`;
  };

  const discordBtn = h('a', {
    class: 'btn header-discord', href: DISCORD_URL, target: '_blank', rel: 'noopener', draggable: 'false',
    title: 'เข้าร่วม Discord ของ LodChong Studio',
  }, icon('chat'), 'Discord');
  const catBtn = h('button', {
    type: 'button', class: 'btn header-cat',
    title: 'สนับสนุนค่าเปียกแมวและค่าพัฒนา LodChong Studio',
    onclick: openSupportModal,
  }, '🐱 ช่วยค่าเปียกแมว');
  const quitBtn = h('button', {
    type: 'button', class: 'btn header-quit',
    title: 'ปิด LodChong Studio และหยุดการทำงานของ AI เพื่อคืนแรม/การ์ดจอ',
    onclick: async () => {
      quitBtn.disabled = true;
      try {
        await api('POST', '/api/shutdown');
      } catch {}
      document.body.replaceChildren(h('div', { class: 'lc-stopped-screen' },
        h('img', { src: '/static/img/logo.png', alt: '', width: 64, height: 64 }),
        h('h2', null, 'ปิด LodChong Studio เรียบร้อยแล้ว'),
        h('p', null, 'หยุดการทำงานของ AI และคืนหน่วยความจำเรียบร้อย คุณสามารถปิดหน้าต่างเบราว์เซอร์นี้ได้เลย'),
      ));
    },
  }, '⏻ ปิดแอป');
  host.append(
    h('div', { class: 'brand' },
      h('img', { src: '/static/img/logo.png', alt: '', width: 26, height: 26 }),
      h('span', null, 'LodChong ', h('b', null, 'Studio'))),
    menuWrap,
    trail,
    h('div', { class: 'spacer' }),
    gpuPill,
    installSlot,
    discordBtn,
    catBtn,
    gear,
    quitBtn);
  mountInstallCard(installSlot);

  function render() {
    const p = store.project;
    menuWrap.hidden = trail.hidden = !p;
    if (!p) return;
    showStage();
    if (!menuWrap.querySelector('.pm-edit')) name.textContent = p.name;
    trigger.setAttribute('aria-label', `Project ${p.name}`);
    dot.hidden = !isUntitled();
    document.title = `${p.name} · LodChong Studio`;
  }

  /** Turns the name in the header into a text field ("Save as…", "Rename…"). */
  function editName() {
    if (!store.project || menuWrap.querySelector('.pm-edit')) return;
    const untitled = isUntitled();
    const input = h('input', {
      class: 'input pm-edit', type: 'text', maxlength: 80, 'aria-label': 'Project name',
      value: untitled ? '' : store.project.name, placeholder: 'Name your project, e.g. Pirate tavern props',
    });
    let done = false;
    const finish = async (save) => {
      if (done) return;
      done = true;
      const value = input.value.trim();
      input.replaceWith(trigger);
      if (save && value && value !== store.project?.name) {
        name.textContent = value;
        const ok = await attempt(async () => { await renameProject(value); return true; });
        if (!ok) render();
      }
      trigger.focus();
    };
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); finish(true); }
      if (e.key === 'Escape') { e.preventDefault(); finish(false); }
    });
    input.addEventListener('blur', () => finish(true));
    trigger.replaceWith(input);
    input.focus();
    input.select();
  }

  function openMenu() {
    const untitled = isUntitled();
    const others = store.projects
      .filter((p) => p.id !== projectId())
      .sort((a, b) => String(b.updated || '').localeCompare(String(a.updated || '')))
      .slice(0, RECENT);
    popupMenu(trigger, [
      untitled
        ? { label: 'Save as…', icon: 'save', hint: 'Give this project a name', onClick: editName }
        : { label: 'Rename…', icon: 'pencil', onClick: editName },
      { label: 'New project', icon: 'plus', hint: 'Starts empty; name it whenever you like', onClick: () => attempt(() => createProject()) },
      { label: 'Open project folder', icon: 'folder', onClick: () => attempt(() => api('POST', '/api/open-folder', { which: 'project', project: projectId() })) },
      ...(others.length ? ['sep', { heading: 'Recent projects' }] : []),
      ...others.map((p) => ({
        label: p.name, icon: 'cube',
        hint: [plural(p.prop_count || 0, 'prop'), timeAgo(p.updated)].filter(Boolean).join(' · '),
        onClick: () => attempt(() => openProject(p.id)),
      })),
    ], { className: 'project-popup' });
  }

  on('project', render);
  on('projects', render);
  on('stage', showStage);
  on('settings', showStage);
  // The page did not go to the stage clicked: one on the way holds the props back (shell.js jump).
  let heldTimer = 0;
  on('stage-held', ({ stage, hint } = {}) => {
    const step = steps[STAGES.indexOf(stage)];
    if (!step || !hint) return;
    shake(step);
    showTip(step, hint, 'top', 'refusal');
    clearTimeout(heldTimer);
    heldTimer = setTimeout(() => hideTip(step), HELD_MS);
  });
  on('status', () => {
    host.classList.toggle('offline', !store.connected);
    syncGear();
    syncGpu();
  });
  syncGpu();
  render();
}
