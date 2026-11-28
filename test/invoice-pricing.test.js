'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const pricing = require('../lib/pricing');
const invoice = require('../lib/invoice');

// Match the line-item shape stored by routes/orders.js. All test data stays in memory.
function order(items, coupon) {
  return { items, coupon: coupon || '' };
}

function line(price, qty, hsn) {
  return {
    id: 1,
    sku: 'TEST-001',
    name: 'Test item',
    hsn,
    price,
    qty
  };
}

test('invoice GST breakdown and total match the billed HSN-based order', function () {
  const testOrder = order([line(1000, 1, '1006')]);
  const billed = pricing.computeTotals(testOrder.items, testOrder.coupon);
  const printed = invoice.computeInvoiceFigures(testOrder);

  assert.equal(billed.lines[0].gstPercent, 5);
  assert.equal(billed.tax, 50);
  assert.equal(billed.cgst, 25);
  assert.equal(billed.sgst, 25);
  assert.equal(billed.total, 1050);

  assert.equal(printed.rows[0].gstPercent, billed.lines[0].gstPercent);
  assert.equal(printed.rows[0].lineTax, billed.lines[0].tax);
  assert.equal(printed.tax, billed.tax);
  assert.equal(printed.cgst, billed.cgst);
  assert.equal(printed.sgst, billed.sgst);
  assert.equal(printed.total, billed.total);
});

test('invoice discount and GST breakdown match the billed discounted order', function () {
  const testOrder = order([line(3000, 1, '1006')], 'SAVE10');
  const billed = pricing.computeTotals(testOrder.items, testOrder.coupon);
  const printed = invoice.computeInvoiceFigures(testOrder);

  assert.equal(billed.discount, 150); // Coupon cap
  assert.equal(billed.tax, 142.5); // 5% GST after discount
  assert.equal(billed.cgst, 71.25);
  assert.equal(billed.sgst, 71.25);
  assert.equal(billed.total, 2992.5);

  assert.equal(printed.rows[0].gstPercent, billed.lines[0].gstPercent);
  assert.equal(printed.rows[0].lineTax, billed.lines[0].tax);
  assert.equal(printed.discount, billed.discount);
  assert.equal(printed.tax, billed.tax);
  assert.equal(printed.cgst, billed.cgst);
  assert.equal(printed.sgst, billed.sgst);
  assert.equal(printed.total, billed.total);
});
