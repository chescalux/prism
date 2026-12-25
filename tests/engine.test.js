import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze, landed, perOrder, breakEvenPrice, recovery } from '../src/engine.js';

const near = (a, b, e = 0.01) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);
const plain = { quantity: 100, unitCost: 10, price: 40 };
const full = { quantity: 300, unitCost: 18, setup: 900, freight: 1500, dutyRate: 16.5, entryFees: 350, packaging: 1.4, defectRate: 2, price: 120, discount: 10, returnRate: 15, resellable: 80, returnCost: 9, paymentRate: 2.9, paymentFixed: 0.3, channelRate: 0, fulfillment: 11, adsPerOrder: 22 };

test('landed cost is every line divided by units you can sell', () => {
  const l = landed({ quantity: 100, unitCost: 10, setup: 100, freight: 200, dutyRate: 10, entryFees: 50, packaging: 1, defectRate: 5 });
  near(l.total, 1000 + 100 + 200 + 100 + 50 + 100);
  near(l.perUnit, 1550 / 95);
});

test('duty is charged on goods, not on freight', () => near(landed({ ...plain, freight: 5000, dutyRate: 10 }).parts.duty, 100));

test('with no fees, returns or ads, what is left is price minus cost', () => {
  const o = perOrder(plain);
  near(o.left, 30);
  near(o.margin, 0.75);
});

test('the lines of an order always add up to the list price', () => {
  const o = perOrder(full);
  near(o.discount + o.refunds + o.product + o.fees + o.fulfillment + o.ads + o.left, full.price);
});

test('a refund costs the sale, the payment fee and the handling', () => {
  const p = { ...plain, returnRate: 100, resellable: 100, returnCost: 5, paymentRate: 3, paymentFixed: 0.3 };
  near(perOrder(p).left, -(40 * 0.03 + 0.3 + 5));
});

test('at the break-even price nothing is left', () => near(perOrder({ ...full, price: breakEvenPrice(full) }).left, 0, 1e-6));

test('no break-even price exists when fees and refunds take everything', () => assert.equal(breakEvenPrice({ ...full, returnRate: 100 }), null));

test('recovery: cash per order excludes goods already paid for', () => {
  const r = recovery(plain);
  near(r.cashPerOrder, 40);
  assert.equal(r.orders, 25);
  assert.equal(r.recovers, true);
  near(r.ifAllSell, 3000);
});

test('selling the whole run for less than it cost never recovers', () => {
  const r = recovery({ ...plain, price: 9 });
  assert.equal(r.recovers, false);
  assert.ok(r.ifAllSell < 0);
});

test('if every unit sells, total profit equals cash in minus the run cost', () => {
  const r = recovery(full), l = landed(full);
  near(r.ifAllSell, r.possible * r.cashPerOrder - l.total, 0.01);
});

test('empty and broken input never produces NaN', () => {
  for (const bad of [{}, { quantity: 0 }, { ...full, price: 'x' }, { ...full, defectRate: 100 }]) {
    const walk = o => { for (const v of Object.values(o)) { if (typeof v === 'number') assert.ok(!Number.isNaN(v)); else if (v && typeof v === 'object') walk(v); } };
    walk(analyze(bad));
  }
});
