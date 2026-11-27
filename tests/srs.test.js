import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newCard, review, queue, parseDeck, summary, previews } from '../src/srs.js';

const DAY = 86400000, T = 1_700_000_000_000;
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} vs ${b}`);

test('first two good reviews give 1 then 6 days', () => {
  let c = review(newCard('a', 'b'), 4, T);
  assert.equal(c.interval, 1); assert.equal(c.due, T + DAY);
  c = review(c, 4, T + DAY);
  assert.equal(c.interval, 6);
});

test('third review multiplies by the ease factor', () => {
  let c = newCard('a', 'b');
  for (let i = 0; i < 3; i++) c = review(c, 4, T);
  assert.equal(c.interval, 15); // round(6 * 2.5)
});

test('ease changes by quality as in SM-2', () => {
  near(review(newCard('a', 'b'), 5, T).ease, 2.6);
  near(review(newCard('a', 'b'), 4, T).ease, 2.5);
  near(review(newCard('a', 'b'), 3, T).ease, 2.36);
});

test('ease never drops below 1.3', () => {
  let c = newCard('a', 'b');
  for (let i = 0; i < 30; i++) c = review(c, 3, T);
  assert.equal(c.ease, 1.3);
});

test('a lapse restarts the card and counts', () => {
  let c = newCard('a', 'b');
  for (let i = 0; i < 3; i++) c = review(c, 5, T);
  const before = c.ease;
  c = review(c, 1, T);
  assert.deepEqual([c.reps, c.interval, c.lapses], [0, 1, 1]);
  assert.equal(c.ease, before);
});

test('review does not mutate and rejects bad quality', () => {
  const c = newCard('a', 'b'); review(c, 5, T);
  assert.equal(c.reps, 0);
  assert.throws(() => review(c, 6, T));
  assert.throws(() => review(c, 2.5, T));
});

test('queue puts due cards first, oldest first, then limited new cards', () => {
  const a = { ...newCard('a', '1'), reps: 2, interval: 6, due: T - 2 * DAY }, b = { ...newCard('b', '2'), reps: 1, interval: 1, due: T - 5 * DAY };
  const later = { ...newCard('c', '3'), reps: 2, interval: 6, due: T + 3 * DAY };
  const n1 = newCard('n1', 'x'), n2 = newCard('n2', 'x'), n3 = newCard('n3', 'x');
  assert.deepEqual(queue([a, later, n1, b, n2, n3], T, 2).map((c) => c.id), ['b', 'a', 'n1', 'n2']);
});

test('deck parsing supports :: and comma, skips comments', () => {
  const cards = parseDeck('# colours\nrojo :: red\n\nazul, blue\nhello, world, again');
  assert.deepEqual(cards.map((c) => [c.front, c.back]), [['rojo', 'red'], ['azul', 'blue'], ['hello', 'world, again']]);
});

test('deck parsing rejects bad lines and duplicates', () => {
  assert.throws(() => parseDeck('only one side'), /line 1/);
  assert.throws(() => parseDeck('a :: '), /line 1/);
  assert.throws(() => parseDeck('a :: 1\na :: 2'), /duplicate/);
});

test('summary buckets', () => {
  let learning = review(newCard('l', '1'), 4, T);
  const mature = { ...newCard('m', '2'), reps: 5, interval: 30, due: T + 30 * DAY, ease: 2.5 };
  const s = summary([newCard('n', '0'), learning, mature], T + 2 * DAY);
  assert.deepEqual([s.total, s.fresh, s.learning, s.mature, s.dueNow], [3, 1, 1, 1, 1]);
  assert.equal(s.avgEase, 2.5);
  assert.equal(summary([], T).avgEase, null);
});

test('previews show the next interval for each button', () => {
  assert.deepEqual(previews(newCard('a', 'b')), [1, 1, 1, 1]);
  const c = { ...newCard('a', 'b'), reps: 2, interval: 6 };
  assert.deepEqual(previews(c), [1, 15, 15, 15]);
});
