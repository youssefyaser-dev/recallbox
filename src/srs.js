const DAY = 86400000;

export const newCard = (front, back, id = front) => ({ id, front, back, ease: 2.5, interval: 0, reps: 0, due: 0, lapses: 0 });

// SM-2. quality is 0 to 5; below 3 counts as a lapse and restarts the card.
export function review(card, quality, now) {
  if (quality < 0 || quality > 5 || !Number.isInteger(quality)) throw new Error('quality must be an integer from 0 to 5');
  const c = { ...card };
  if (quality < 3) { c.reps = 0; c.interval = 1; c.lapses++; }
  else {
    c.reps++;
    c.interval = c.reps === 1 ? 1 : c.reps === 2 ? 6 : Math.round(card.interval * card.ease);
    c.ease = Math.max(1.3, card.ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));
  }
  c.due = now + c.interval * DAY;
  return c;
}

export const isDue = (c, now) => c.reps === 0 && c.due === 0 ? true : c.due <= now;

export function queue(cards, now, limitNew = 10) {
  const due = cards.filter((c) => (c.due !== 0 || c.reps > 0) && c.due <= now).sort((a, b) => a.due - b.due);
  const fresh = cards.filter((c) => c.due === 0 && c.reps === 0).slice(0, limitNew);
  return [...due, ...fresh];
}

// One card per line: "front :: back", or "front,back" for CSV. Blank lines and # comments are skipped.
export function parseDeck(text) {
  const cards = [];
  text.split('\n').forEach((raw, n) => {
    const line = raw.trim();
    if (!line || line.startsWith('#')) return;
    const sep = line.includes('::') ? '::' : ',';
    const at = line.indexOf(sep);
    if (at < 1 || at + sep.length >= line.length) throw new Error(`line ${n + 1}: need a front and a back`);
    cards.push(newCard(line.slice(0, at).trim(), line.slice(at + sep.length).trim()));
  });
  const seen = new Set();
  for (const c of cards) { if (seen.has(c.id)) throw new Error(`duplicate card: ${c.id}`); seen.add(c.id); }
  return cards;
}

export function summary(cards, now) {
  const learned = cards.filter((c) => c.reps > 0), mature = cards.filter((c) => c.interval >= 21);
  return {
    total: cards.length, fresh: cards.filter((c) => c.reps === 0 && c.due === 0).length, learning: learned.length - mature.length, mature: mature.length,
    dueNow: queue(cards, now, 0).length, lapses: cards.reduce((s, c) => s + c.lapses, 0),
    avgEase: learned.length ? Math.round((learned.reduce((s, c) => s + c.ease, 0) / learned.length) * 100) / 100 : null,
  };
}

// Preview the next interval, in days, for each answer button.
export function previews(card) { return [1, 3, 4, 5].map((q) => review(card, q, 0).interval); }
