(() => {
  document.documentElement.classList.add('js');
  const daten = JSON.parse(document.getElementById('daten').textContent);
  const $ = (s) => document.querySelector(s);
  const euro = (n) => n.toFixed(2).replace('.', ',');
  const TAGE = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];

  // Geöffnet? Heute offen / gerade offen / nächster Öffnungstag
  const o = daten.oeffnung, jetzt = new Date(), wt = jetzt.getDay(), std = jetzt.getHours() + jetzt.getMinutes() / 60;
  const heuteTag = o.tage.includes(wt);
  const offenJetzt = heuteTag && std >= o.von && std < o.bis;
  const vorher = heuteTag && std < o.von;
  let naechster = null;
  for (let i = 1; i <= 7 && naechster === null; i++) if (o.tage.includes((wt + i) % 7)) naechster = (wt + i) % 7;
  const nTag = naechster === (wt + 1) % 7 ? 'Morgen' : TAGE[naechster];

  $('[data-offen-kurz]').textContent = offenJetzt ? `Jetzt geöffnet · bis ${o.bis} Uhr`
    : vorher ? `Heute ab ${o.von} Uhr geöffnet` : `${nTag} ab ${o.von} Uhr wieder da`;
  if (!offenJetzt) $('[data-offen-punkt]').classList.add('zu');
  $('[data-offen-label]').textContent = offenJetzt ? 'Jetzt geöffnet – der Ofen ist heiß'
    : vorher ? 'Heute haben wir geöffnet' : heuteTag ? 'Für heute ist Feierabend' : 'Heute ist Ruhetag';
  $('[data-offen-gross]').innerHTML = (offenJetzt || vorher)
    ? `${o.von} – ${o.bis} Uhr<br><em>${offenJetzt ? 'Jetzt bestellen.' : 'Heute ab ' + o.von + ' Uhr.'}</em>`
    : `${nTag}<br><em>ab ${o.von} Uhr wieder.</em>`;
  $('[data-zeiten-kurz]').textContent = o.text;
  if (offenJetzt) $('[data-leiste-tel]').textContent = 'Jetzt bestellen';

  // Öffnungszeiten-Liste (Mo zuerst)
  $('[data-zeiten]').innerHTML = [1, 2, 3, 4, 5, 6, 0].map((t) =>
    `<li class="${t === wt ? 'heute' : ''}"><span>${TAGE[t]}</span><span>${o.tage.includes(t) ? `${o.von} – ${o.bis} Uhr` : 'Ruhetag'}</span></li>`).join('');

  // Liefer-Prüfer
  const orteBox = $('[data-orte]'), ergebnis = $('[data-liefer-ergebnis]');
  const alle = daten.liefer.flatMap((z) => z.orte.map((ort) => ({ ort, z })));
  orteBox.innerHTML = alle.map((x, i) => `<button type="button" data-i="${i}" aria-pressed="false">${x.ort}</button>`).join('');
  const zeige = (i) => {
    const { ort, z } = alle[i];
    orteBox.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.i == i));
    const zeile = z.gratisAb !== null
      ? `<span class="gruen">Gratis ab ${z.gratisAb} €</span> Bestellwert – darunter ${euro(z.zuschlag)} € Liefergebühr.`
      : `Mindestbestellwert ${z.mindest} € · plus ${euro(z.zuschlag)} € Lieferzuschlag.`;
    ergebnis.innerHTML = `<strong>Ja, wir liefern nach ${ort}.</strong>${zeile}`;
  };
  orteBox.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) zeige(+b.dataset.i); });
  zeige(0);

  // Speisekarte mit Reitern
  const reiter = $('[data-reiter]'), tafel = $('[data-karte-tafel]');
  tafel.classList.add('liste');
  reiter.innerHTML = daten.karte.map((k, i) =>
    `<button type="button" role="tab" data-kat="${k.kat}" aria-selected="${i === 2}"><svg class="icon" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><use href="#${k.icon}"/></svg>${k.kat}</button>`).join('');
  const marker = (p) => (p.haus ? '<span class="marker haus">Haus</span>' : '') + (p.scharf ? '<span class="marker scharf">scharf</span>' : '') + (p.veggie ? '<span class="marker veggie">veggie</span>' : '');
  const zeigeKat = (kat) => {
    const k = daten.karte.find((x) => x.kat === kat);
    reiter.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', b.dataset.kat === kat));
    tafel.innerHTML = k.posten.map((p, i) => `<div class="posten" style="animation-delay:${Math.min(i, 12) * 30}ms">
      <span class="pnr">${String(p.nr).padStart(2, '0')}</span>
      <h4>${p.name}${p.z ? `<sup>${p.z}</sup>` : ''}${marker(p)}</h4>
      <span class="ppreis">${euro(p.preis)} €</span>
      <p>${p.info}</p></div>`).join('');
  };
  reiter.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) zeigeKat(b.dataset.kat); });
  document.querySelectorAll('[data-kat-link]').forEach((a) => a.addEventListener('click', () => zeigeKat(a.dataset.katLink)));
  zeigeKat('Pizza');
  $('[data-zusatz]').textContent = Object.entries(daten.zusatz).map(([n, t]) => `${n} ${t}`).join(' · ');

  // Stempelkarte
  $('[data-stempel]').innerHTML = Array.from({ length: 10 }, (_, i) =>
    `<span class="${i < 9 ? (i < 6 ? 'voll' : '') : 'gratis'}" style="--v:${i * 70}ms">${i === 9 ? 'gratis' : i + 1}</span>`).join('');
  const stempelZahl = daten.liefer.reduce((n, z) => n + z.orte.length, 0);
  document.querySelectorAll('[data-zaehle="10"]').forEach((el) => { el.dataset.zaehle = String(stempelZahl); el.textContent = stempelZahl; });

  const lb = daten.laufband.map((t) => `<span>${t}</span>`).join('');
  $('[data-laufband]').innerHTML = lb + lb;
  $('[data-jahr]').textContent = new Date().getFullYear();

  // Kopf beim Scrollen
  const kopf = document.getElementById('kopf');
  const scroll = () => kopf.classList.toggle('gescrollt', scrollY > 40);
  addEventListener('scroll', scroll, { passive: true }); scroll();

  // Einblenden beim Scrollen
  const io = new IntersectionObserver((e) => e.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('sichtbar'); io.unobserve(x.target); } }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.enthuellen').forEach((el) => io.observe(el));
  // Safari meldet beim Scrollen nicht zuverlässig – zusätzlich selbst prüfen
  const pruefe = () => document.querySelectorAll('.enthuellen:not(.sichtbar)').forEach((el) => {
    if (el.getBoundingClientRect().top < innerHeight - 40) { el.classList.add('sichtbar'); io.unobserve(el); }
  });
  addEventListener('scroll', pruefe, { passive: true }); addEventListener('load', pruefe); pruefe();

  // Menü markiert den aktuellen Abschnitt
  const links = [...document.querySelectorAll('.pille a[data-spy]')];
  const spy = new IntersectionObserver((e) => e.forEach((x) => {
    if (x.isIntersecting) links.forEach((l) => l.classList.toggle('aktiv', l.dataset.spy === x.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  links.forEach((l) => { const s = document.getElementById(l.dataset.spy); if (s) spy.observe(s); });

  // Aufklapp-Karten: Maus drüber = aufklappen
  const karten = document.querySelectorAll('.aufklapp-karte');
  karten.forEach((k) => k.addEventListener('mouseenter', () => { karten.forEach((x) => x.classList.remove('offen')); k.classList.add('offen'); }));

  // Zahlen hochzählen
  const zahl = new IntersectionObserver((e) => e.forEach((x) => {
    if (!x.isIntersecting) return; zahl.unobserve(x.target);
    const roh = x.target.dataset.zaehle, wert = parseFloat(roh.replace(',', '.'));
    const stellen = roh.includes(',') ? roh.split(',')[1].length : 0; let t0;
    const schritt = (t) => { t0 = t0 || t; const p = Math.min((t - t0) / 1400, 1), v = wert * (1 - Math.pow(1 - p, 3));
      x.target.textContent = v.toFixed(stellen).replace('.', ',');
      if (p < 1) requestAnimationFrame(schritt); };
    requestAnimationFrame(schritt);
  }), { threshold: 0.6 });
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) document.querySelectorAll('[data-zaehle]').forEach((el) => zahl.observe(el));
})();
