(() => {
const KEY = 'orchard.v1';
const SLOTS = [[300,150],[240,190],[360,185],[190,240],[300,230],[410,240],[150,300],[250,290],[350,290],[450,300],[210,340],[390,340]];
const S = 1000, M = 60*S, D = 24*60*M;
const PRESETS = { demo:[15*S,30*S,45*S], daily:[D,3*D,7*D], relaxed:[2*D,5*D,14*D] };
const STAGES = ['leaf','blossom','apple'];
const COLORS = { leaf:['#6a9a3d','#8a5a2b'], blossom:['#f4b6c8','#8a5a2b'], apple:['#8fb84a','#c4352b'] };
const WORDS = {
  Nature:['moss|A soft green plant that grows in damp, shady places.','canopy|The upper layer of branches and leaves in a forest.','dew|Tiny drops of water that form on cool surfaces overnight.','thicket|A dense group of bushes or small trees.','meadow|A field of grass and wild flowers.','gale|A very strong wind.','brook|A small, narrow stream.','grove|A small group of trees.'],
  Food:['simmer|To cook gently just below boiling.','savory|Salty or spicy rather than sweet.','zest|The outer skin of a citrus fruit, used for flavor.','ferment|To change through the action of yeast or bacteria.','brine|Salty water used to preserve or flavor food.','knead|To press and fold dough with the hands.','marinate|To soak food in a flavored liquid before cooking.','glean|To gather bit by bit, as grain left after a harvest.'],
  Travel:['itinerary|A planned route or schedule for a journey.','voyage|A long journey, especially by sea.','layover|A short stop between two flights or trips.','nomad|A person who moves from place to place.','excursion|A short trip taken for pleasure.','landmark|A feature that makes a place easy to recognize.','detour|A longer route taken to avoid something.','wanderlust|A strong desire to travel.'],
  Emotions:['elated|Extremely happy and excited.','wistful|Sadly longing for something in the past.','apprehensive|Anxious that something bad may happen.','serene|Calm and peaceful.','resentment|Bitter feeling about being treated unfairly.','content|Quietly satisfied.','pensive|Deep in thought, often with some sadness.','jubilant|Full of joyful celebration.'],
  Science:['catalyst|A substance that speeds up a reaction without being used up.','orbit|The curved path of one object around another.','hypothesis|A proposed explanation that can be tested.','osmosis|Movement of water through a membrane toward higher solute concentration.','fossil|The preserved remains of a plant or animal from long ago.','velocity|Speed in a given direction.','organism|A living thing.','photon|A particle of light.']
};
const $ = id => document.getElementById(id);
const esc = s => s.replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let state;
try { state = JSON.parse(localStorage.getItem(KEY)); } catch {}
state = state || { items:[], learned:[], preset:'demo' };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} };
const say = t => { $('msg').textContent = t; };
const gaps = () => PRESETS[state.preset];

$('topic').innerHTML = '<option value="">Any topic</option>' + Object.keys(WORDS).map(t => `<option>${t}</option>`).join('');
$('preset').value = state.preset;
$('preset').onchange = e => { state.preset = e.target.value; save(); };

// Stage 1: add words
$('random').onclick = () => {
  const topic = $('topic').value;
  const pool = (topic ? [topic] : Object.keys(WORDS)).flatMap(t => WORDS[t]).map(s => s.split('|'));
  const taken = new Set(state.items.map(i => i.word.toLowerCase()));
  const fresh = pool.filter(([w]) => !taken.has(w));
  if (!fresh.length) return say('No unused words left in that topic. Try another topic.');
  const [w, d] = fresh[Math.floor(Math.random() * fresh.length)];
  $('word').value = w; $('def').value = d; say('Random word ready. Edit it if you like, then plant it.');
};
$('lookup').onclick = async () => {
  const w = $('word').value.trim();
  if (!w) return say('Type a word first, then look up its definition.');
  const known = Object.values(WORDS).flat().find(s => s.startsWith(w.toLowerCase() + '|'));
  if (known) { $('def').value = known.split('|')[1]; return say('Definition added.'); }
  say('Looking up…');
  try {
    const r = await fetch('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(w));
    if (!r.ok) throw 0;
    $('def').value = (await r.json())[0].meanings[0].definitions[0].definition;
    say('Definition added.');
  } catch { say('No definition found. Write your own instead.'); }
};
$('add').onsubmit = e => {
  e.preventDefault();
  const word = $('word').value.trim(), def = $('def').value.trim();
  const used = new Set(state.items.map(i => i.slot));
  const slot = SLOTS.findIndex((_, i) => !used.has(i));
  if (slot < 0) return say('The tree is full. Pick up fallen items to make room.');
  state.items.push({ id:Date.now()+Math.random(), word, def:def || '(no definition)', stage:0, phase:'growing', slot, fallAt:Date.now() + gaps()[0] });
  e.target.reset(); save(); drawTree(); drawLists(); say(`“${word}” is now a leaf on the tree.`);
};

// Stages 2-3: fall and pick up
function tick() {
  let changed = false;
  for (const i of state.items) if (i.phase === 'growing' && Date.now() >= i.fallAt) {
    i.phase = 'fallen'; i.gx = 40 + Math.random() * 520; i.gy = 478 + Math.random() * 28; i.rot = Math.random() * 360; changed = true;
  }
  if (changed) { save(); drawTree(); say('Something fell. Pick it up from the ground.'); }
  drawLists();
}
function pickUp(id) {
  const i = state.items.find(x => x.id === id);
  if (!i || i.phase !== 'fallen') return;
  $('dlg-kind').textContent = `Fallen ${STAGES[i.stage]}`;
  $('dlg-word').textContent = i.word; $('dlg-def').textContent = i.def;
  if (i.stage < 2) { i.stage++; i.phase = 'growing'; i.fallAt = Date.now() + gaps()[i.stage]; delete i.gx; }
  else { // Stage 4: finished apples go to the learned list (50 most recent)
    state.items = state.items.filter(x => x !== i);
    state.learned.unshift({ word:i.word, def:i.def, at:Date.now() });
    state.learned = state.learned.slice(0, 50);
  }
  save(); drawTree(); drawLists(); $('dlg').showModal();
}
$('dlg-ok').onclick = () => $('dlg').close();

// Drawing
function shape(kind, fallen) {
  const c = COLORS[kind][fallen ? 1 : 0];
  if (kind === 'leaf') return `<path d="M0-14C12-8 12 8 0 16-12 8-12-8 0-14Z" fill="${c}"/><path d="M0-10V14" stroke="#0003" stroke-width="1.5"/>`;
  if (kind === 'blossom') return [0,72,144,216,288].map(a => `<circle cx="0" cy="-8" r="6" fill="${c}" transform="rotate(${a})"/>`).join('') + `<circle r="3.5" fill="${fallen ? '#b07a3a' : '#f0c040'}"/>`;
  return `<circle r="12" fill="${c}"/><path d="M0-11Q2-17 6-19" stroke="#4a3426" stroke-width="2" fill="none"/>`;
}
function drawTree() {
  let g = `<rect width="600" height="520" fill="#eef4ef"/><rect y="455" width="600" height="65" fill="#c9b48a"/>
  <path d="M285 455C290 380 292 320 290 240H312C310 320 312 380 318 455Z" fill="#5a4030"/>
  <g fill="#9fc08a" opacity=".5"><circle cx="300" cy="230" r="120"/><circle cx="220" cy="270" r="90"/><circle cx="380" cy="270" r="90"/><circle cx="300" cy="170" r="80"/></g>`;
  for (const i of state.items) {
    const kind = STAGES[i.stage];
    if (i.phase === 'growing') { const [x, y] = SLOTS[i.slot]; g += `<g transform="translate(${x} ${y})"><g class="pop">${shape(kind, false)}</g></g>`; }
    else g += `<g class="fallen" data-id="${i.id}" tabindex="0" role="button" aria-label="Pick up fallen ${kind}" transform="translate(${i.gx} ${i.gy}) rotate(${i.rot})">${shape(kind, true)}</g>`;
  }
  $('tree').innerHTML = g;
}
function left(ms) {
  const s = Math.max(0, Math.ceil(ms / S));
  return s < 90 ? s + 's' : s < 5400 ? Math.round(s / 60) + 'm' : s < 172800 ? Math.round(s / 3600) + 'h' : Math.round(s / 86400) + 'd';
}
function drawLists() {
  $('status').innerHTML = state.items.length ? state.items.map(i => i.phase === 'fallen'
    ? `<li><span>${STAGES[i.stage]}</span><span class="due">fallen: pick up</span></li>`
    : `<li><span>${STAGES[i.stage]}</span><span>falls in ${left(i.fallAt - Date.now())}</span></li>`).join('')
    : '<li><span>Nothing planted yet.</span></li>';
  $('learned').innerHTML = state.learned.length ? state.learned.map(l => `<li>${esc(l.word)}<small>${esc(l.def)}</small></li>`).join('') : '<li>Words you finish appear here.</li>';
}
$('tree').addEventListener('click', e => { const g = e.target.closest('.fallen'); if (g) pickUp(+g.dataset.id); });
$('tree').addEventListener('keydown', e => { const g = e.target.closest('.fallen'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pickUp(+g.dataset.id); } });

drawTree(); drawLists(); tick(); setInterval(tick, 1000);
})();
