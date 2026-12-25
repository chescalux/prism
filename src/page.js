import { mount } from './kit.js';
import { tool } from './tool.js';
const root = document.documentElement, b = document.getElementById('theme'), main = document.getElementById('tool'); let room = null, last = null;
const set = (t, keep) => { root.dataset.theme = t; b.textContent = t === 'dark' ? 'Day' : 'Night'; b.setAttribute('aria-label', 'Switch to the ' + (t === 'dark' ? 'light' : 'dark') + ' version'); if (keep) try { localStorage.setItem('cl:theme', t); } catch {} room?.theme(t === 'light'); };
let saved; try { saved = localStorage.getItem('cl:theme'); } catch {}
set(saved || 'dark'); b.addEventListener('click', () => set(root.dataset.theme === 'dark' ? 'light' : 'dark', true));
mount(main, tool, { stage: (...a) => { last = a; room?.sculpt(...a); } });
import('./table.js').then(m => { room = m.table(document.getElementById('world'), document.getElementById('labels'), () => main.querySelector('.k-form').getBoundingClientRect().right + 16); if (!room) throw new Error('no 3D here'); room.theme(root.dataset.theme === 'light'); room.sculpt(...last); }).catch(() => { main.querySelector('.k-flat').open = true; });
