import { analyze } from './engine.js';
const usd = (v, d = 2) => (v < 0 ? '−' : '') + '$' + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

export const make = (names, over = {}) => ({
  id: 'prism', title: 'prism', options: names,
  fields: [
    { g: 'The supplier', k: 'quantity', label: 'Units ordered', unit: '', min: 1 },
    { g: 'The supplier', k: 'unitCost', label: 'Price per unit', unit: '$' },
    { g: 'The supplier', k: 'setup', label: 'Samples and tooling', unit: '$' },
    { g: 'The supplier', k: 'packaging', label: 'Labels and packaging', help: 'per unit', unit: '$' },
    { g: 'The supplier', k: 'defectRate', label: 'Units you cannot sell', unit: '%' },
    { g: 'Getting it here', k: 'freight', label: 'Freight and insurance', help: 'whole order', unit: '$' },
    { g: 'Getting it here', k: 'dutyRate', label: 'Duty and tariffs', help: 'check your own code', unit: '%' },
    { g: 'Getting it here', k: 'entryFees', label: 'Broker, port, inspection', unit: '$' },
    { g: 'Selling it', k: 'price', label: 'List price', unit: '$', shared: true },
    { g: 'Selling it', k: 'discount', label: 'Average discount', unit: '%', shared: true },
    { g: 'Selling it', k: 'returnRate', label: 'Orders refunded', unit: '%', shared: true },
    { g: 'Selling it', k: 'resellable', label: 'Returns you can resell', unit: '%', shared: true },
    { g: 'Selling it', k: 'returnCost', label: 'Cost to handle a return', unit: '$', shared: true },
    { g: 'Selling it', k: 'fulfillment', label: 'Pick, pack and ship', help: 'per order', unit: '$', shared: true },
    { g: 'Selling it', k: 'adsPerOrder', label: 'Advertising per order', unit: '$', shared: true },
    { g: 'Selling it', k: 'paymentRate', label: 'Card fee', unit: '%', shared: true },
    { g: 'Selling it', k: 'paymentFixed', label: 'Card fee, fixed', unit: '$', shared: true },
    { g: 'Selling it', k: 'channelRate', label: 'Marketplace fee', unit: '%', shared: true },
  ],
  sample: {
    shared: { price: 120, discount: 10, returnRate: 12, resellable: 80, returnCost: 9, fulfillment: 11, adsPerOrder: 24, paymentRate: 2.9, paymentFixed: 0.3, channelRate: 0 },
    options: [
      { quantity: 300, unitCost: 18, setup: 1200, packaging: 1.5, defectRate: 3, freight: 1650, dutyRate: 25, entryFees: 420 },
      { quantity: 100, unitCost: 31, setup: 600, packaging: 1.5, defectRate: 1, freight: 180, dutyRate: 0, entryFees: 0 },
    ],
  },
  run(v) {
    const r = v.options.map(o => analyze({ ...v.shared, ...o })), [a, b] = r;
    const d = a.left - b.left, win = d >= 0 ? 0 : 1, risk = a.landed.total >= b.landed.total ? 0 : 1, gap = Math.abs(a.landed.total - b.landed.total);
    const quoted = v.options.map(o => Number(o.unitCost) || 0);
    let headline = Math.abs(d) < 0.005 ? 'Both leave the same on every order.' : `${names[win]} leaves ${usd(Math.abs(d))} more per order` + (win === risk && gap >= 1 ? `, and asks for ${usd(gap, 0)} more up front.` : gap >= 1 ? `, and costs ${usd(gap, 0)} less up front.` : '.');
    if (r.every(x => x.left < 0)) headline = 'Neither one makes money at this price.';
    return {
      headline,
      sub: r.map((x, i) => `${names[i]} was quoted at ${usd(quoted[i])}. It lands at ${usd(x.landed.perUnit ?? 0)}.`).join(' '),
      chart: { kind: 'split', caption: `Where ${usd(Number(v.shared.price) || 0, 0)} goes`, rows: [['Discount', 'discount'], ['Refunds', 'refunds'], ['Product, landed', 'product'], ['Card and marketplace fees', 'fees'], ['Shipping and returns', 'fulfillment'], ['Advertising', 'ads'], ['Left for you', 'left']].map(([label, k]) => ({ label, strong: k === 'left', values: r.map(x => x[k]) })) },
      rows: [
        { label: 'Landed cost per sellable unit', f: '$2', better: 'low', values: r.map(x => x.landed.perUnit) },
        { label: 'Left after an average order', f: '$2', better: 'high', values: r.map(x => x.left) },
        { label: 'Share of revenue kept', f: '%', better: 'high', values: r.map(x => x.margin ?? 0) },
        { label: 'List price where nothing is left', f: '$2', better: 'low', values: r.map(x => x.breakEvenPrice) },
        { label: 'Cash tied up in the order', f: '$', better: 'low', values: r.map(x => x.landed.total) },
        { label: 'Orders to get that cash back', f: 'n', better: 'low', values: r.map(x => x.recovery.orders) },
        { label: 'If every unit sells', f: '$', better: 'high', values: r.map(x => x.recovery.ifAllSell) },
      ],
      notes: r.map((x, i) => !x.recovery.recovers ? `${names[i]}: selling the whole order does not return the cash it cost.` : x.recovery.share > 0.75 ? `${names[i]}: ${Math.round(x.recovery.share * 100)}% of the order has to sell before the cash is back.` : '').filter(Boolean),
      working: r.map((x, i) => ({ title: names[i], lines: [['Goods', x.landed.parts.goods, '$'], ['Samples and tooling', x.landed.parts.setup, '$'], ['Freight', x.landed.parts.freight, '$'], ['Duty on goods', x.landed.parts.duty, '$'], ['Entry fees', x.landed.parts.entry, '$'], ['Packaging', x.landed.parts.packaging, '$'], ['Total landed', x.landed.total, '$'], ['Units you can sell', x.landed.sellable, 'n'], ['Per unit', x.landed.perUnit, '$2']] })),
    };
  },
  ...over,
});
export const tool = make(['Quote A', 'Quote B']);
