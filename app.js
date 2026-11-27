import { parseDeck, review, queue, summary, previews } from './src/srs.js';

const $ = (id) => document.getElementById(id), KEY = 'recallbox-v1';
const SAMPLE = `# Spanish basics
el gato :: the cat
la casa :: the house
el agua :: the water
buenos días :: good morning
¿cómo estás? :: how are you?
gracias :: thank you
la ventana :: the window
el libro :: the book
la ciudad :: the city
el amigo :: the friend`;
let cards, shown = false, now = () => Date.now();
const save = () => localStorage.setItem(KEY, JSON.stringify({ text: $('deck').value, cards }));
function init() {
  const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
  $('deck').value = saved?.text ?? SAMPLE; cards = saved?.cards ?? parseDeck($('deck').value); draw();
}
function draw() {
  const q = queue(cards, now()), s = summary(cards, now()), c = q[0];
  $('stats').innerHTML = [['due', q.length], ['new', s.fresh], ['learning', s.learning], ['mature', s.mature], ['avg ease', s.avgEase ?? '-']].map(([k, v]) => `<span><b>${v}</b> ${k}</span>`).join('');
  if (!c) { $('card').innerHTML = '<small>all done</small>Nothing due right now'; $('btns').innerHTML = ''; return; }
  $('card').innerHTML = `<small>${shown ? 'answer' : 'question'}</small>${c.front}${shown ? `<div class="back">${c.back}</div>` : '<div class="hint">click or press space to show</div>'}`;
  const p = previews(c);
  $('btns').innerHTML = shown ? ['Again', 'Hard', 'Good', 'Easy'].map((l, i) => `<button data-q="${[1, 3, 4, 5][i]}">${l}<small>${p[i]} day${p[i] > 1 ? 's' : ''}</small></button>`).join('') : '';
}
function answer(qv) { const c = queue(cards, now())[0]; cards = cards.map((x) => (x.id === c.id ? review(x, qv, now()) : x)); shown = false; save(); draw(); }
$('card').onclick = () => { shown = true; draw(); };
$('btns').onclick = (e) => { const b = e.target.closest('button'); if (b) answer(+b.dataset.q); };
document.onkeydown = (e) => { if (e.target.tagName === 'TEXTAREA') return; if (e.key === ' ') { e.preventDefault(); shown = true; draw(); } else if (shown && '1234'.includes(e.key) && e.key) answer([1, 3, 4, 5][+e.key - 1]); };
$('load').onclick = () => { try { cards = parseDeck($('deck').value); shown = false; save(); draw(); } catch (e) { alert(e.message); } };
$('theme').onclick = () => { const d = document.documentElement; d.dataset.theme = d.dataset.theme === 'dark' ? '' : 'dark'; };
init(); window.__ready = true;
window.__demo = () => { for (let i = 0; i < 3; i++) { shown = true; const c = queue(cards, now())[0]; cards = cards.map((x) => (x.id === c.id ? review(x, 4, now()) : x)); } shown = true; draw(); };
