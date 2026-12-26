// Filters the list of tests. Everything else works without JavaScript.
window.initTests = q => {
  const list = document.getElementById('list'); if (!list) return;
  const $ = i => document.getElementById(i), cards = [...list.children];
  const run = () => {
    const words = $('q').value.toLowerCase().split(/\s+/).filter(Boolean);
    // Prefer whole words, so that "lead" does not also find "leading".
    const whole = c => { const t = c.dataset.t.split(/[^a-z0-9.-]+/); return words.every(w => t.includes(w)); };
    const exact = words.length > 0 && cards.some(whole);
    let n = 0;
    for (const c of cards) {
      const ok = (exact ? whole(c) : words.every(w => c.dataset.t.includes(w))) && (!$('cat').value || c.dataset.c === $('cat').value) && (!$('where').value || c.dataset.w.includes($('where').value)) && (!$('sample').value || c.dataset.s === $('sample').value);
      c.hidden = !ok; n += ok;
    }
    $('count').textContent = n ? `${n} test${n === 1 ? '' : 's'}` : 'No tests match. Try a shorter word or clear a filter.';
  };
  if (q) $('q').value = q;
  for (const i of ['q', 'cat', 'where', 'sample']) $(i).addEventListener('input', run);
  document.getElementById('filters').addEventListener('submit', e => e.preventDefault());
  run();
};
if (!window.PREVIEW) initTests(new URLSearchParams(location.search).get('q'));
