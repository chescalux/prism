import { mount } from './kit.js';
import { tool } from './tool.js';
import { sound } from './sound.js';
const root = document.documentElement, b = document.getElementById('theme'), main = document.getElementById('tool'); let room = null, last = null;
const set = (t, keep) => { root.dataset.theme = t; b.textContent = t === 'dark' ? 'Day' : 'Night'; b.setAttribute('aria-label', 'Switch to the ' + (t === 'dark' ? 'light' : 'dark') + ' version'); if (keep) try { localStorage.setItem('cl:theme', t); } catch {} room?.theme(t === 'light'); };
let saved; try { saved = localStorage.getItem('cl:theme'); } catch {}
set(saved || 'dark'); b.addEventListener('click', () => set(root.dataset.theme === 'dark' ? 'light' : 'dark', true));
// sound starts only when someone presses the button
const S = sound(), sb = document.getElementById('sound'); let was = null; if (!S.available) sb.hidden = true; S.changed(on => sb.setAttribute('aria-pressed', on)); sb.addEventListener('click', () => { S.on ? S.stop() : S.start(); S.play('press'); });
mount(main, tool, { stage: (...a) => { const v = a[0].rows.find(r => typeof r.values[0] === 'number')?.values[0]; if (was !== null && v !== was) S.play('result', v >= was); was = v; last = a; room?.sculpt(...a); } });
import('./table.js').then(m => { room = m.table(document.getElementById('world'), document.getElementById('labels'), () => main.querySelector('.k-form').getBoundingClientRect().right + 16); if (!room) throw new Error('no 3D here'); room.theme(root.dataset.theme === 'light'); room.sculpt(...last); }).catch(() => { main.querySelector('.k-flat').open = true; });
