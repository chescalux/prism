// prism engine. Pure functions, no dependencies, no network.
// Answers two questions: what does one unit really cost to have on the shelf, and what is left after it is sold.

const n = (v, d = 0) => (Number.isFinite(Number(v)) && v !== '' && v !== null ? Number(v) : d);
const pos = v => Math.max(0, n(v));
const pct = v => Math.min(100, pos(v)) / 100;

/** Cost to get the whole order to your shelf, then per unit you can actually sell. */
export function landed(p) {
  const qty = Math.max(1, Math.round(n(p.quantity, 1)));
  const goods = pos(p.unitCost) * qty;
  const duty = goods * (pos(p.dutyRate) / 100); // duty on the price paid for the goods, freight and insurance excluded
  const parts = {
    goods,
    setup: pos(p.setup), // samples, tooling, molds, screens
    freight: pos(p.freight),
    duty,
    entry: pos(p.entryFees), // broker, port, inspection
    packaging: pos(p.packaging) * qty,
  };
  const total = Object.values(parts).reduce((a, b) => a + b, 0);
  const sellable = qty * (1 - pct(p.defectRate));
  return { qty, parts, total, sellable, perUnit: sellable > 0 ? total / sellable : null };
}

/** One average order: list price down to what is left. Returned goods that can be resold go back at landed cost. */
export function perOrder(p) {
  const l = landed(p);
  const unit = l.perUnit ?? 0;
  const list = pos(p.price);
  const paid = list * (1 - pct(p.discount));
  const r = pct(p.returnRate), resale = pct(p.resellable);
  const refunds = paid * r;
  const revenue = paid - refunds;
  const product = unit * (1 - r * resale);
  const fees = paid * (pos(p.paymentRate) / 100) + (paid > 0 ? pos(p.paymentFixed) : 0) + revenue * (pos(p.channelRate) / 100);
  const fulfillment = pos(p.fulfillment) + r * pos(p.returnCost);
  const ads = pos(p.adsPerOrder);
  const left = revenue - product - fees - fulfillment - ads;
  return { landed: l, list, discount: list - paid, paid, refunds, revenue, product, fees, fulfillment, ads, left, margin: revenue > 0 ? left / revenue : null, grossMargin: paid > 0 ? (paid - unit) / paid : null };
}

/** The list price at which an average order leaves nothing. Null when no price works. */
export function breakEvenPrice(p) {
  const o = perOrder({ ...p, price: 1 });
  const r = pct(p.returnRate);
  const keep = (1 - pct(p.discount)) * ((1 - r) * (1 - pos(p.channelRate) / 100) - pos(p.paymentRate) / 100);
  const costs = o.product + pos(p.paymentFixed) + o.fulfillment + o.ads;
  return keep > 0 ? costs / keep : null;
}

/** Orders needed before the cash spent on this production run is back. */
export function recovery(p) {
  const o = perOrder(p);
  const cashPerOrder = o.left + o.product; // the goods are already paid for
  const kept = 1 - pct(p.returnRate) * pct(p.resellable); // units that leave for good, per order
  const possible = kept > 0 ? o.landed.sellable / kept : Infinity;
  const orders = cashPerOrder > 0 ? Math.ceil(o.landed.total / cashPerOrder - 1e-9) : null;
  return { cashPerOrder, orders, possible, share: orders === null ? null : orders / possible, recovers: orders !== null && orders <= possible, ifAllSell: possible === Infinity ? null : possible * o.left };
}

export const analyze = p => ({ ...perOrder(p), breakEvenPrice: breakEvenPrice(p), recovery: recovery(p) });
