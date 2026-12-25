# How prism calculates

The code is in [`src/engine.js`](../src/engine.js). Each rule below has a test in [`tests/engine.test.js`](../tests/engine.test.js).

## Landed cost
`goods + samples and tooling + freight and insurance + duty + entry fees + packaging`, divided by units ordered less the ones you cannot sell.

Duty is charged on the price paid for the goods, without freight or insurance. That matches how US customs value is usually set for goods bought FOB. Other countries charge duty on the value including freight. Enter a higher rate to compensate.

## An average order
Discount comes off the list price. Refunds are the share of orders refunded times the price paid. Returned units you can resell go back at landed cost. Card fees are charged on the price paid and are not returned on a refund. The marketplace fee is charged on revenue after refunds.

The lines always add up to the list price. A test checks it.

## Orders to get the cash back
The goods are already paid for, so cash per order is what is left plus the product cost. Orders needed is the cost of the whole run divided by that.

## Break-even price
The list price where an average order leaves zero, holding every rate fixed.

## Limits

- Duty rates depend on the tariff code, the country and the date. This tool does not look them up. Confirm with a customs broker.
- No sales tax or VAT, no currency movement, no storage by the month.
- One product, one run. Freight is not split across a mixed shipment.
- Return rate and advertising are averages. A bad month is not an average.
