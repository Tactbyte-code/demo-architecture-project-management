import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatINR,
  formatDateIN,
  formatTime12h,
  calculateEstimateTotals,
  calculateInvoiceTotals,
  calculateProjectProgress,
  filterAndSort,
  validateEntity,
} from './formatters.js';

test('formatINR formats Indian rupee numbers accurately', () => {
  assert.equal(formatINR(15000), '₹15,000');
  assert.equal(formatINR(125000), '₹1,25,000');
  assert.equal(formatINR(550000), '₹5,50,000');
  assert.equal(formatINR(1250000), '₹12,50,000');
  assert.equal(formatINR(12500000), '₹1,25,00,000');
  assert.equal(formatINR(-45000), '-₹45,000');
  assert.equal(formatINR(0), '₹0');
});

test('formatDateIN formats ISO dates as DD MMM YYYY', () => {
  assert.equal(formatDateIN('2026-12-15'), '15 Dec 2026');
  assert.equal(formatDateIN('2026-01-05'), '05 Jan 2026');
  assert.equal(formatDateIN(''), '—');
});

test('formatTime12h converts 24h time to 12-hour Indian format', () => {
  assert.equal(formatTime12h('09:30'), '09:30 AM');
  assert.equal(formatTime12h('14:15'), '02:15 PM');
  assert.equal(formatTime12h('00:05'), '12:05 AM');
  assert.equal(formatTime12h('12:00'), '12:00 PM');
});

test('calculateEstimateTotals computes fees, GST, profit, markup and margin', () => {
  const estimate = {
    gstRate: 18,
    lineItems: [
      {
        description: 'Architectural Consultancy',
        quantity: 1,
        rate: 200000,
        costType: 'professional',
        internalCost: 80000,
        costings: [{ label: 'Site Survey', amount: 25000 }],
      },
      {
        description: '3D Visualization',
        quantity: 2,
        rate: 37500,
        costType: 'additional',
        internalCost: 20000,
        costings: [],
      },
    ],
  };

  const result = calculateEstimateTotals(estimate);
  assert.equal(result.professionalFees, 225000);
  assert.equal(result.additionalCosts, 75000);
  assert.equal(result.taxableSubtotal, 300000);
  assert.equal(result.gstAmount, 54000);
  assert.equal(result.grandTotal, 354000);
  assert.equal(result.internalCostTotal, 100000);
  assert.equal(result.estimatedProfit, 200000);
  assert.equal(result.markupPercent, 200);
  assert.equal(result.marginPercent, 67);
});

test('calculateInvoiceTotals derives payment status and balance due', () => {
  const unpaidOverdue = calculateInvoiceTotals(
    {
      status: 'Unpaid',
      dueDate: '2026-11-01',
      gstRate: 18,
      items: [{ quantity: 1, rate: 100000 }],
      payments: [],
    },
    '2026-12-15'
  );
  assert.equal(unpaidOverdue.total, 118000);
  assert.equal(unpaidOverdue.balanceDue, 118000);
  assert.equal(unpaidOverdue.derivedStatus, 'Overdue');

  const partial = calculateInvoiceTotals(
    {
      status: 'Unpaid',
      dueDate: '2026-12-30',
      gstRate: 18,
      items: [{ quantity: 1, rate: 100000 }],
      payments: [{ amount: 50000 }],
    },
    '2026-12-15'
  );
  assert.equal(partial.balanceDue, 68000);
  assert.equal(partial.derivedStatus, 'Partially Paid');

  const paid = calculateInvoiceTotals(
    {
      status: 'Unpaid',
      dueDate: '2026-12-30',
      gstRate: 18,
      items: [{ quantity: 1, rate: 100000 }],
      payments: [{ amount: 118000 }],
    },
    '2026-12-15'
  );
  assert.equal(paid.balanceDue, 0);
  assert.equal(paid.derivedStatus, 'Paid');
});

test('calculateProjectProgress weights completed and active tasks', () => {
  const tasks = [
    { status: 'Completed' },
    { status: 'Completed' },
    { status: 'To Do' },
    { status: 'To Do' },
  ];
  assert.equal(calculateProjectProgress(tasks, 10), 50);
  assert.equal(calculateProjectProgress([], 65), 65);
});

test('filterAndSort filters by search query, status, and sorts cleanly', () => {
  const rows = [
    { name: 'Duplex Residence – Jorhat', status: 'In Progress', budget: 4500000 },
    { name: 'Boutique Hotel – Shillong', status: 'Planning', budget: 18000000 },
    { name: 'Modern Residential House – Beltola', status: 'In Progress', budget: 6200000 },
  ];
  const filtered = filterAndSort(rows, {
    query: 'beltola',
    searchFields: ['name'],
    filters: { status: 'In Progress' },
  });
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].name, 'Modern Residential House – Beltola');

  const sorted = filterAndSort(rows, { sortKey: 'budget', sortDir: 'desc' });
  assert.equal(sorted[0].budget, 18000000);
  assert.equal(sorted[2].budget, 4500000);
});

test('validateEntity catches missing required fields and bad email', () => {
  const clientErrs = validateEntity('client', { name: '', phone: '', email: 'invalid', location: '' });
  assert.ok(clientErrs.name);
  assert.ok(clientErrs.phone);
  assert.ok(clientErrs.email);
  assert.ok(clientErrs.location);

  const validClient = validateEntity('client', {
    name: 'Rishav Saikia',
    phone: '+91 98640 11223',
    email: 'rishav@example.in',
    location: 'Beltola, Guwahati, Assam – 781028',
  });
  assert.deepEqual(validClient, {});
});
