// Measures the blind viewer. Paste in the console of a local Tampala page with a model connected (it draws on a canvas, so it needs a browser).
// Clean paintings, paintings with one planted thing, and paintings with one planted colour. 30 pictures.
(async () => {
  const { prepareScene } = await import('/ui/paint.js'), { compare } = await import('/core/audit.js'), { api } = await import('/ui/common.js');
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = a => a.splice(Math.floor(rnd() * a.length), 1)[0];
  const cell = (state, value) => ({ state, value, values: value ? [{ value, by: [{ id: 'a', quote: '' }], firm: 2 }] : [] });
  const item = (s, colour) => ({ subject: s, word: s, present: cell('painted', 'yes'), colour: colour ? cell('painted', colour) : cell('blank'), place: cell('blank'), count: cell('blank'), does: [] });
  const shot = sc => { const c = document.createElement('canvas'); c.width = 960; c.height = 540; prepareScene(sc, 960, 540, { notes: false }).draw(c.getContext('2d'), 1); return c.toDataURL('image/jpeg', 0.8); };
  const R = { clean: { n: 0, alarm: 0, what: [] }, thing: { n: 0, caught: 0, missed: [] }, colour: { n: 0, caught: 0, missed: [] }, recognised: 0, drawn: 0, failed: 0 };
  for (let i = 0; i < 10; i++) for (const kind of ['clean', 'thing', 'colour']) {
    const bag = ['umbrella', 'dog', 'bicycle', 'bench', 'tree', 'kite', 'car', 'guitar', 'balloon', 'chair', 'cat', 'cake', 'cup', 'person'], cols = ['red', 'blue', 'green', 'yellow', 'orange', 'purple'];
    const truth = [item(pick(bag), pick(cols)), item(pick(bag), pick(cols)), item(pick(bag)), item(pick(bag))]; let drawn = truth, planted = null;
    if (kind === 'thing') { planted = pick(bag); drawn = [...truth, item(planted, pick(cols))]; }
    if (kind === 'colour') { planted = truth[2].subject; drawn = truth.map((t, k) => k === 2 ? item(t.subject, pick(cols)) : t); }
    let seen = null; try { seen = (await api('look', { frame: shot(drawn) })).things; } catch {} await new Promise(r => setTimeout(r, 4200));
    if (!seen) { R.failed++; continue; }
    const c = compare(seen, truth); R[kind].n++;
    if (kind === 'clean') { R.drawn += truth.length; R.recognised += c.matched.length; if (!c.ok) { R.clean.alarm++; R.clean.what.push([...c.invented.map(x => x.thing), ...c.colour.map(x => `${x.saw} ${x.thing}`)].join('+')); } }
    else { const hit = kind === 'thing' ? c.invented.length > 0 : c.colour.some(x => x.thing === planted); if (hit) R[kind].caught++; else R[kind].missed.push(planted + ' → ' + seen.map(s => `${s.colour} ${s.thing}`).join(', ')); }
    window.__viewer = R;
  }
  window.__viewer = { ...R, done: true }; console.log(JSON.stringify(R));
})(); 'started';
