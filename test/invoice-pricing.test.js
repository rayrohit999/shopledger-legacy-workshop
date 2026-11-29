const test = require('node:test');
const assert = require('node:assert/strict');
const pricing = require('../lib/pricing');
const invoice = require('../lib/invoice');

test('CURRENT BEHAVIOUR: checkout applies HSN GST to post-discount line value', () => {
  const items = [{ id: 1, name: 'Rice', sku: 'RICE', hsn: '1006', price: 100, qty: 2 }];
  const totals = pricing.computeTotals(items, '');

  assert.deepEqual({
    subtotal: totals.subtotal,
    discount: totals.discount,
    taxable: totals.taxable,
    tax: totals.tax,
    cgst: totals.cgst,
    sgst: totals.sgst,
    total: totals.total,
    line: totals.lines[0]
  }, {
    subtotal: 200,
    discount: 0,
    taxable: 200,
    tax: 10,
    cgst: 5,
    sgst: 5,
    total: 210,
    line: { id: 1, name: 'Rice', hsn: '1006', gstPercent: 5, gross: 200, discount: 0, taxable: 200, tax: 10, net: 210 }
  });
});

test('invoice resolves GST from the item HSN like checkout', () => {
  const order = { items: [{ name: 'Rice', sku: 'RICE', hsn: '1006', price: 100, qty: 2 }] };
  const figures = invoice.computeInvoiceFigures(order);

  assert.deepEqual({ subtotal: figures.subtotal, tax: figures.tax, cgst: figures.cgst, sgst: figures.sgst, total: figures.total, gstPercent: figures.rows[0].gstPercent }, {
    subtotal: 200, tax: 10, cgst: 5, sgst: 5, total: 210, gstPercent: 5
  });
});

test('invoice total and GST breakdown match the values charged at checkout', () => {
  const items = [{ id: 1, name: 'Rice', sku: 'RICE', hsn: '1006', price: 100, qty: 2 }];
  const order = { coupon: '', items };
  const checkout = pricing.computeTotals(items, order.coupon);
  const printed = invoice.computeInvoiceFigures(order);

  assert.deepEqual(
    [printed.subtotal, printed.discount, printed.tax, printed.cgst, printed.sgst, printed.total],
    [checkout.subtotal, checkout.discount, checkout.tax, checkout.cgst, checkout.sgst, checkout.total]
  );
});

test('CURRENT BEHAVIOUR: checkout applies SAVE10 to subtotal and caps the discount', () => {
  const items = [{ hsn: '1006', price: 100, qty: 10 }];
  const totals = pricing.computeTotals(items, 'SAVE10');
  assert.deepEqual({ subtotal: totals.subtotal, discount: totals.discount, tax: totals.tax, total: totals.total }, {
    subtotal: 1000, discount: 100, tax: 45, total: 945
  });
});

test('invoice applies SAVE10 using checkout subtotal and discount cap', () => {
  const order = { coupon: 'SAVE10', items: [{ hsn: '1006', price: 100, qty: 10 }] };
  const figures = invoice.computeInvoiceFigures(order);
  assert.deepEqual({ subtotal: figures.subtotal, discount: figures.discount, tax: figures.tax, total: figures.total }, {
    subtotal: 1000, discount: 100, tax: 45, total: 945
  });
});

test('invoice flat coupon GST and total match checkout', () => {
  const items = [{ hsn: '1006', price: 100, qty: 4 }];
  const checkout = pricing.computeTotals(items, 'FLAT50');
  const printed = invoice.computeInvoiceFigures({ coupon: 'FLAT50', items });

  assert.deepEqual([checkout.subtotal, checkout.discount, checkout.tax, checkout.total], [400, 50, 17.5, 367.5]);
  assert.deepEqual([printed.subtotal, printed.discount, printed.tax, printed.total], [400, 50, 17.5, 367.5]);
});
