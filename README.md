# prism

Follow a list price down to what is left, for two suppliers at once.

**prism** is what splits light into its colors. Here, it splits a price into its parts.

[Open prism](https://chescalux.github.io/prism/) · [Method](docs/method.md) · [Roadmap](ROADMAP.md)

![prism comparing two fictional options](assets/preview.png)

A factory quotes $18. The product sells for $120. It is tempting to do that subtraction.

In the fictional example here, the $18 unit lands at **$35.98** once tooling, freight, duty, entry fees, packaging and unsellable units are counted. After discounts, refunds, fees, shipping and advertising, an average order leaves **$23.00**. A domestic quote of $31 leaves $18.73, and asks for $6,440 less up front.

## What it shows

- Landed cost per unit you can actually sell
- Where the list price goes, line by line
- The list price at which nothing is left
- Cash tied up in the order, and how many orders bring it back
- The result if every unit sells

Every result opens to its working. The numbers in the example are fictional.

## Run it

There is nothing to install and nothing to build.

```bash
git clone https://github.com/chescalux/prism.git
cd prism
npm start        # http://localhost:8080
npm test         # needs Node 20 or later
```

## Use the engine alone

`src/engine.js` is plain JavaScript with no dependencies. The page draws its result in 3D with a bundled copy of three.js (MIT, license in `src/`).

```js
import { analyze } from './src/engine.js';

const r = analyze({ quantity: 300, unitCost: 18, freight: 1650, dutyRate: 25, price: 120 });
r.landed.perUnit;  // cost on your shelf
r.left;            // left after an average order
r.breakEvenPrice;
```

[`examples/`](examples) has the full set of inputs.

## What it does not do

- Duty rates depend on the tariff code, the country and the date. This tool does not look them up. Confirm with a customs broker.
- No sales tax or VAT, no currency movement, no storage by the month.
- One product, one run. Freight is not split across a mixed shipment.
- Return rate and advertising are averages. A bad month is not an average.

## Privacy

prism makes no network requests after it loads. Your figures are kept in your own browser so they are there when you return. **Reset the example** clears them.

## Contributing

A wrong formula is the most useful thing you can report. [CONTRIBUTING.md](CONTRIBUTING.md) says how.

MIT license. Fonts are under the SIL Open Font License, in [`src/fonts/OFL.txt`](src/fonts/OFL.txt).
