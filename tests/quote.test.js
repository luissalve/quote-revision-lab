'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { start, compare, setQuantity, toggleReview, approve } = require('../quote.js');

function reviewAll(state) {
  return compare(state).lines.filter(line => line.changed && !line.reviewed)
    .reduce((next, line) => toggleReview(next, line.id), state);
}

test('initial comparison explains every cent of the revision', () => {
  const report = compare(start());
  assert.equal(report.original.totalCents, 90000);
  assert.equal(report.proposal.totalCents, 112500);
  assert.equal(report.deltaCents, 22500);
  assert.deepEqual(report.lines.map(line => line.deltaCents), [15000, 7500, 0]);
  assert.deepEqual(report.lines.map(line => line.changed), [true, true, false]);
  assert.deepEqual(report.lines.map(line => line.reviewed), [false, false, false]);
  assert.equal(report.canApprove, false);
});

test('every line carries its own revision, drawing feature and quantity', () => {
  const report = compare(setQuantity(start(), 75));
  for (const line of report.proposal.lines) {
    assert.deepEqual(line.source, {
      drawing: 'MP-204', revision: 'B', feature: line.id, quantity: 75
    });
    assert.equal(line.totalCents, line.unitCents * line.source.quantity);
    assert.equal(line.unitCents, line.operations * line.rateCents);
  }
  assert.equal(report.original.lines[1].operations, 4);
  assert.equal(report.proposal.lines[1].operations, 6);
  assert.equal(report.original.lines[0].source.revision, 'A');
  assert.equal(report.original.lines[0].source.quantity, 50);
});

test('a quantity change reprices all lines and leaves the original intact', () => {
  const original = start();
  const resized = setQuantity(original, 100);
  const report = compare(resized);
  assert.equal(report.original.totalCents, 90000);
  assert.equal(report.proposal.totalCents, 225000);
  assert.equal(report.deltaCents, 135000);
  assert.equal(report.lines.filter(line => line.changed).length, 3);
  assert.equal(report.lines.reduce((sum, line) => sum + line.deltaCents, 0), report.deltaCents);
  assert.equal(compare(original).proposal.quantity, 50);
});

test('approval requires every affected line and a review can be revoked', () => {
  const state = start();
  assert.throws(() => approve(state), /review/i);
  const first = toggleReview(state, 'blank');
  assert.throws(() => approve(first), /review/i);
  const ready = toggleReview(first, 'drill');
  assert.equal(compare(ready).canApprove, true);
  assert.throws(() => approve(toggleReview(ready, 'blank')), /review/i);
  assert.deepEqual(state.reviewed, []);
});

test('changing quantity clears reviews even on a round trip', () => {
  const ready = reviewAll(start());
  assert.equal(setQuantity(ready, 50), ready);
  const changed = setQuantity(ready, 75);
  assert.deepEqual(changed.reviewed, []);
  assert.throws(() => approve(changed), /review/i);
  assert.throws(() => approve(setQuantity(changed, 50)), /review/i);
});

test('approval preserves immutable history and locks the accepted values', () => {
  const pending = reviewAll(setQuantity(start(), 75));
  const final = approve(pending);
  assert.equal(pending.history.length, 1);
  assert.deepEqual(final.history.map(q => [q.revision, q.quantity, q.totalCents]),
    [['A', 50, 90000], ['B', 75, 168750]]);
  assert.deepEqual(final.history[1], compare(pending).proposal);
  assert.throws(() => { final.history[1].lines[0].source.quantity = 10; }, TypeError);
  assert.throws(() => { final.history[1].lines.pop(); }, TypeError);
  assert.throws(() => { final.history[0].totalCents = 1; }, TypeError);
  assert.equal(compare(final).canApprove, false);
  assert.throws(() => approve(final), /approved/i);
  assert.throws(() => setQuantity(final, 50), /approved/i);
  assert.throws(() => toggleReview(final, 'drill'), /approved/i);
  assert.equal(start().history.length, 1);
});

test('reject unsupported quantities and reviews outside the change set', () => {
  for (const qty of [0, -10, 60, 75.5, '50', NaN, Infinity, null]) {
    assert.throws(() => setQuantity(start(), qty), RangeError);
  }
  assert.throws(() => toggleReview(start(), 'missing'), RangeError);
  assert.throws(() => toggleReview(start(), 'finish'), RangeError);
});
