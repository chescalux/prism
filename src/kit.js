// plasma: draws a calculator from a plain description. No dependencies. Everything stays in this browser.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (v, d = 0) => (v < 0 ? '−' : '') + '$' + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
export const fmt = (v, f = 'n') => {
  if (v === null || v === undefined || (typeof v === 'number' && !Number.isFinite(v))) return 'never';
  if (typeof v === 'string') return v;
  if (f === '$') return money(Math.abs(v) < 0.5 ? 0 : v);
  if (f === '$2') return money(Math.abs(v) < 0.005 ? 0 : v, 2);
  if (f === '%') return (v < 0 ? '−' : '') + Math.abs(v * 100).toFixed(1) + '%';
  if (f === 'mo') return 'month ' + v;
  if (f === 'days') return Math.round(v).toLocaleString('en-US') + ' days';
  return Math.round(v).toLocaleString('en-US');
};
const short = v => { const a = Math.abs(v), s = v < 0 ? '−$' : '$'; return a >= 1e6 ? s + (a / 1e6).toFixed(a >= 1e7 ? 0 : 1) + 'M' : a >= 1000 ? s + Math.round(a / 1000) + 'k' : s + Math.round(a); };
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }, del(k) { try { localStorage.removeItem(k); } catch {} } };
const copyOf = o => JSON.parse(JSON.stringify(o));

/** spec: { id, options:[names]|null, fields:[{k,label,g,unit,help,type,choices,shared,slide:[min,max,step],when}], sample:{shared,options:[{},{}]}, run(v) } */
export function mount(root, spec, { stage } = {}) {
  const opts = spec.options || [''], key = 'cl:' + spec.id, uid = spec.id + '-';
  const only = spec.only, fields = spec.fields.filter(f => !only || only.includes(f.k));
  const known = saved => { const v = copyOf(spec.sample); if (saved) { for (const f of fields) { if (f.shared || !spec.options) { if (saved.shared && f.k in saved.shared) v.shared[f.k] = saved.shared[f.k]; } else opts.forEach((_, i) => { if (saved.options?.[i] && f.k in saved.options[i]) v.options[i][f.k] = saved.options[i][f.k]; }); } } return v; };
  let v = known(store.get(key));
  const groups = [...new Set(fields.map(f => f.g))];
  const isShared = f => f.shared || !spec.options;
  const at = (f, i) => (isShared(f) ? v.shared : v.options[i]);
  const control = (f, i) => {
    const id = uid + f.k + (isShared(f) ? '' : i), name = esc(f.label + (isShared(f) ? '' : ', ' + opts[i])), val = at(f, i)[f.k];
    if (f.type === 'choice') return `<span class="k-in"><select id="${id}" data-k="${f.k}" data-i="${i}" aria-label="${name}">${f.choices.map(([c, l]) => `<option value="${c}"${c === val ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></span>`;
    const pre = f.unit?.startsWith('$') ? '$' : '', suf = f.unit && f.unit !== '$' ? f.unit.replace('$', '') : '';
    return `<span class="k-in">${pre ? `<i aria-hidden="true">${pre}</i>` : ''}<input id="${id}" data-k="${f.k}" data-i="${i}" type="number" inputmode="decimal" min="${f.min ?? 0}" step="any" value="${esc(val)}" aria-label="${name}${suf ? ' (' + esc(suf) + ')' : ''}">${suf ? `<i aria-hidden="true">${esc(suf)}</i>` : ''}</span>` +
      (f.slide ? `<input class="k-range" id="${id}-r" data-r="${id}" type="range" min="${f.slide[0]}" max="${f.slide[1]}" step="${f.slide[2]}" value="${esc(val)}" aria-label="${name}, slider">` : '');
  };
  root.classList.add('k');
  root.innerHTML = `
    <form class="k-form" autocomplete="off">${groups.map((g, gi) => { const fs = fields.filter(f => f.g === g), split = fs.some(f => !isShared(f));
      return `<fieldset><legend>${esc(g)}</legend>${split ? `<div class="k-row k-heads" aria-hidden="true"><span></span>${opts.map(o => `<b>${esc(o)}</b>`).join('')}</div>` : ''}${fs.map(f => `<div class="k-row${isShared(f) ? ' one' : ''}${f.slide ? ' slide' : ''}" data-row="${f.k}"><span class="k-l">${esc(f.label)}${f.help ? `<small>${esc(f.help)}</small>` : ''}</span>${isShared(f) ? control(f, 0) : opts.map((_, i) => control(f, i)).join('')}</div>`).join('')}</fieldset>`; }).join('')}
      <p class="k-actions"><button type="button" data-do="reset">Reset the example</button><button type="button" data-do="copy">Copy the result</button><span class="k-said" role="status"></span></p>
      <p class="k-local">Fictional figures. Yours stay in this browser.</p></form>
    <div class="k-out"><div><p class="k-head" aria-live="polite"></p><p class="k-sub"></p></div><div class="k-strip" aria-hidden="true"></div></div>
    <div class="k-more"><div class="k-table"></div><ul class="k-notes"></ul><details class="k-flat"${stage ? '' : ' open'}><summary>Flat chart</summary><div class="k-chart"></div></details><details class="k-work"><summary>See the working</summary><div></div></details></div>`; root.classList.toggle('staged', !!stage);
  const $ = s => root.querySelector(s), out = { head: $('.k-head'), sub: $('.k-sub'), chart: $('.k-chart'), table: $('.k-table'), notes: $('.k-notes'), work: $('.k-work div') };
  let result;
  const bestOf = r => { if (!r.better || r.values.length < 2) return -1; const val = r.values.map(x => (typeof x === 'number' && Number.isFinite(x) ? x : r.better === 'low' ? Infinity : -Infinity)); const b = r.better === 'low' ? Math.min(...val) : Math.max(...val); return val.filter(x => Math.abs(x - b) < 0.005 || x === b).length === 1 ? val.indexOf(b) : -1; };
  function draw() {
    for (const f of fields) if (f.when) { const row = root.querySelector(`[data-row="${f.k}"]`); const need = isShared(f) ? [f.when(v.shared, v.shared)] : opts.map((_, i) => f.when(v.options[i], v.shared)); row.hidden = !need.some(Boolean); row.querySelectorAll('.k-in').forEach((e, i) => { e.classList.toggle('off', !need[i]); e.querySelector('input,select').disabled = !need[i]; }); }
    result = spec.run(v);
    if (out.head.textContent !== result.headline) out.head.textContent = result.headline;
    out.sub.textContent = result.sub || '';
    out.table.innerHTML = `<table><thead><tr><th scope="col"><span class="k-vh">Result</span></th>${opts.map(o => `<th scope="col">${esc(o) || '<span class="k-vh">Value</span>'}</th>`).join('')}</tr></thead><tbody>${result.rows.map(r => { const b = bestOf(r); return `<tr><th scope="row">${esc(r.label)}${r.help ? `<small>${esc(r.help)}</small>` : ''}</th>${r.values.map((x, i) => `<td${i === b ? ' class="best"' : ''}>${esc(fmt(x, r.f))}${i === b ? '<span class="k-vh"> (better)</span>' : ''}</td>`).join('')}</tr>`; }).join('')}</tbody></table>`;
    out.notes.innerHTML = (result.notes || []).map(t => `<li>${esc(t)}</li>`).join(''); out.notes.hidden = !result.notes?.length;
    out.work.innerHTML = (result.working || []).map(w => `<section><h4>${esc(w.title)}</h4><dl>${w.lines.map(([l, x, f]) => `<div><dt>${esc(l)}</dt><dd>${esc(fmt(x, f))}</dd></div>`).join('')}</dl></section>`).join('');
    if (stage) { $('.k-strip').innerHTML = result.rows.filter(r => r.values.every(x => typeof x === 'number' || x === null)).slice(0, 4).map(r => `<div><span>${esc(r.label)}</span>${r.values.map((x, i) => `<b class="${bestOf(r) === i || r.values.length === 1 ? 'best' : ''}">${esc(fmt(x, r.f))}</b>`).join('')}</div>`).join(''); stage(result, opts, fmt); }
    chart();
  }
  function chart() {
    const c = result.chart; if (!c) { out.chart.innerHTML = ''; return; }
    if (c.kind === 'split') {
      const max = Math.max(...c.rows.flatMap(r => r.values.map(Math.abs)), 1);
      out.chart.innerHTML = `<figure><figcaption>${esc(c.caption)}</figcaption><div class="k-split">${c.rows.map(r => `<div class="${r.strong ? 'strong' : ''}"><span>${esc(r.label)}</span><div>${r.values.map((x, i) => `<p class="s${i}"><i style="width:calc((100% - 76px) * ${(Math.abs(x) / max).toFixed(4)})"${x < 0 ? ' class="neg"' : ''}></i><b>${esc(fmt(x, r.f || '$2'))}</b></p>`).join('')}</div></div>`).join('')}</div>${opts.length > 1 ? `<p class="k-key">${opts.map((o, i) => `<span class="s${i}">${esc(o)}</span>`).join('')}</p>` : ''}</figure>`;
      return;
    }
    const W = Math.max(280, out.chart.clientWidth || 560), H = Math.round(Math.min(320, Math.max(220, W * 0.46))), L = 54, R = 14, T = 16, B = 30;
    const pts = c.series.flatMap(s => s.points), x1 = Math.max(...pts.map(p => p[0]), 1), x0 = Math.min(...pts.map(p => p[0]));
    let y0 = Math.min(0, ...pts.map(p => p[1])), y1 = Math.max(0, ...pts.map(p => p[1])); if (y1 === y0) y1 = y0 + 1;
    const raw = (y1 - y0) / 4, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= raw); y0 = Math.floor(y0 / step) * step; y1 = Math.ceil(y1 / step) * step;
    const X = x => L + (x - x0) / (x1 - x0 || 1) * (W - L - R), Y = y => T + (y1 - y) / (y1 - y0) * (H - T - B);
    const ticks = []; for (let y = y0; y <= y1 + step / 2; y += step) ticks.push(Math.abs(y) < step / 1e6 ? 0 : y);
    const xs = c.xTicks || [0, .25, .5, .75, 1].map(t => Math.round(x0 + t * (x1 - x0)));
    const path = s => s.points.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('');
    const xl = c.xf || (x => x);
    out.chart.innerHTML = `<figure><figcaption>${esc(c.caption)}</figcaption><div class="k-plot"><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(c.caption)}. The table below gives the figures.">${ticks.map(t => `<line class="${t === 0 ? 'zero' : 'grid'}" x1="${L}" x2="${W - R}" y1="${Y(t)}" y2="${Y(t)}"/><text x="${L - 8}" y="${Y(t) + 4}" text-anchor="end">${short(t)}</text>`).join('')}${xs.map((t, i) => `<text x="${X(t)}" y="${H - 8}" text-anchor="${i === 0 ? 'start' : i === xs.length - 1 ? 'end' : 'middle'}">${esc(xl(t))}</text>`).join('')}${c.series.map((s, i) => `<path class="line s${i}" d="${path(s)}"/>`).join('')}<line class="cross" y1="${T}" y2="${H - B}" x1="-9" x2="-9"/></svg><output class="k-read" hidden></output></div>${c.series.length > 1 ? `<p class="k-key">${c.series.map((s, i) => `<span class="s${i}">${esc(s.label)}</span>`).join('')}</p>` : ''}</figure>`;
    const svg = out.chart.querySelector('svg'), read = out.chart.querySelector('.k-read'), cross = svg.querySelector('.cross');
    svg.addEventListener('pointermove', e => { const b = svg.getBoundingClientRect(), x = x0 + ((e.clientX - b.left) * (W / b.width) - L) / (W - L - R) * (x1 - x0); if (x < x0 - 1 || x > x1 + 1) return; const at = c.series.map(s => s.points.reduce((q, p) => (Math.abs(p[0] - x) < Math.abs(q[0] - x) ? p : q))); const px = X(at[0][0]); cross.setAttribute('x1', px); cross.setAttribute('x2', px); read.hidden = false; read.textContent = xl(at[0][0]) + '  ' + at.map((p, i) => (c.series.length > 1 ? c.series[i].label + ' ' : '') + fmt(p[1], '$')).join('  ·  '); });
    svg.addEventListener('pointerleave', () => { read.hidden = true; cross.setAttribute('x1', -9); cross.setAttribute('x2', -9); });
  }
  const put = (k, i, val) => { const f = fields.find(f => f.k === k); at(f, i)[k] = f.type === 'choice' ? val : val === '' ? '' : Number(val); };
  root.addEventListener('input', e => {
    const t = e.target; if (t.dataset.r) { const box = root.querySelector('#' + CSS.escape(t.dataset.r)); box.value = t.value; put(box.dataset.k, +box.dataset.i, t.value); }
    else if (t.dataset.k) { put(t.dataset.k, +t.dataset.i, t.value); const r = root.querySelector('#' + CSS.escape(t.id + '-r')); if (r) r.value = t.value; } else return;
    store.set(key, v); draw();
  });
  const said = $('.k-said'); let timer;
  const say = t => { said.textContent = t; clearTimeout(timer); timer = setTimeout(() => (said.textContent = ''), 2600); };
  root.addEventListener('click', async e => {
    const d = e.target.closest('[data-do]')?.dataset.do;
    if (d === 'reset') { v = copyOf(spec.sample); store.del(key); root.querySelectorAll('[data-k]').forEach(x => { x.value = at(fields.find(f => f.k === x.dataset.k), +x.dataset.i)[x.dataset.k]; const r = root.querySelector('#' + CSS.escape(x.id + '-r')); if (r) r.value = x.value; }); draw(); say('Back to the example.'); }
    if (d === 'copy') { const text = [spec.title, result.headline, result.sub, '', ...result.rows.map(r => r.label + ': ' + r.values.map((x, i) => (opts[i] ? opts[i] + ' ' : '') + fmt(x, r.f)).join(' | '))].filter(x => x !== undefined).join('\n'); try { await navigator.clipboard.writeText(text); say('Copied.'); } catch { say('This browser blocked copying.'); } }
  });
  root.querySelector('form').addEventListener('submit', e => e.preventDefault());
  let w = 0; new ResizeObserver(() => { const nw = out.chart.clientWidth; if (nw && Math.abs(nw - w) > 2) { w = nw; chart(); } }).observe(out.chart);
  draw();
  return { values: () => copyOf(v), result: () => result };
}
