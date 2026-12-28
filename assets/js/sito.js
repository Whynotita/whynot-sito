(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement, BASE = new URL('..', document.currentScript.src).href, EN = root.lang === 'en', L = (it, en) => EN ? en : it;

  // Menu su telefono
  const testata = $('#testata'), tasto = $('.apri-menu');
  const menu = v => { testata.classList.toggle('aperta', v); tasto.setAttribute('aria-expanded', v); $('.ico', tasto).className = 'ico i-' + (v ? 'x' : 'list'); };
  tasto.onclick = () => menu(!testata.classList.contains('aperta'));
  $('#menu').onclick = e => e.target.closest('a') && menu(false);
  addEventListener('keydown', e => { if (e.key === 'Escape' && testata.classList.contains('aperta')) { menu(false); tasto.focus(); } });
  new IntersectionObserver(([e]) => testata.classList.toggle('piena', !e.isIntersecting)).observe($('.film'));

  // Dati strutturati delle FAQ, sempre uguali al testo visibile
  const ld = document.createElement('script'); ld.type = 'application/ld+json';
  ld.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: $$('.faq details').map(d => ({ '@type': 'Question', name: $('summary', d).textContent, acceptedAnswer: { '@type': 'Answer', text: $('p', d).textContent } })) });
  document.head.append(ld);

  // Ogni invito porta al modulo con l'argomento già scelto
  $$('[data-tema]').forEach(a => a.addEventListener('click', () => { $('#tema').value = a.dataset.tema; }));

  // Articoli del blog, privacy e cookie: si aprono in una finestra; senza JS li mostra :target
  root.classList.add('js');
  const apri = id => { const d = document.getElementById(id); if (d?.matches('dialog.articolo') && !d.open) { d.showModal(); d.scrollTop = 0; } };
  $$('a[href^="#"]').forEach(a => { const id = a.hash.slice(1); if (document.getElementById(id)?.matches('dialog.articolo')) a.addEventListener('click', e => { e.preventDefault(); a.closest('dialog')?.close(); apri(id); }); });
  $$('dialog.articolo').forEach(d => d.addEventListener('click', e => { if (e.target === d || e.target.closest('.chiudi,.btn')) d.close(); }));
  apri(location.hash.slice(1));

  // Modulo: controlla i campi e prepara l'email di chi scrive. Il sito non riceve e non salva nulla
  const modulo = $('#modulo'), testi = { nome: L('Scrivi il tuo nome.', 'Enter your name.'), email: L('Controlla l\'indirizzo email.', 'Check the email address.'), messaggio: L('Bastano due righe per capire da dove partire.', 'Two lines are enough to see where to start.') };
  const verifica = c => { const ok = c.checkValidity(), p = $('#e-' + c.id); c.setAttribute('aria-invalid', !ok); p.textContent = ok ? '' : testi[c.id]; ok ? c.removeAttribute('aria-describedby') : c.setAttribute('aria-describedby', p.id); return ok; };
  const campi = Object.keys(testi).map(id => $('#' + id));
  campi.forEach(c => c.addEventListener('input', () => c.getAttribute('aria-invalid') === 'true' && verifica(c)));
  const copia = $('.copia'); let testo = '';
  modulo.addEventListener('submit', e => { e.preventDefault(); const ko = campi.filter(c => !verifica(c)); $('.esito').textContent = ''; copia.hidden = true; if (ko.length) return ko[0].focus();
    const v = id => $('#' + id).value.trim(); testo = `${L('Nome', 'Name')}: ${v('nome')}\n${v('azienda') ? `${L('Azienda', 'Company')}: ${v('azienda')}\n` : ''}Email: ${v('email')}\n${L('Argomento', 'Topic')}: ${v('tema')}\n\n${v('messaggio')}`;
    const a = document.createElement('a'); a.href = `mailto:matteo.cappelli@whynotdigitalagency.com?subject=${encodeURIComponent(L('Consulenza gratuita: ', 'Free consultation: ') + v('tema'))}&body=${encodeURIComponent(testo.replace(/\n/g, '\r\n'))}`; a.click();
    $('.esito').textContent = L('La richiesta è pronta nella tua email: premi Invia per spedirla. Se non si è aperto nulla, copia il messaggio e scrivici a matteo.cappelli@whynotdigitalagency.com.', 'Your request is ready in your email app: press Send to submit it. If nothing opened, copy the message and write to matteo.cappelli@whynotdigitalagency.com.'); copia.hidden = false; copia.textContent = L('Copia il messaggio', 'Copy the message'); });
  copia.onclick = async () => { try { await navigator.clipboard.writeText(testo); copia.textContent = L('Messaggio copiato', 'Message copied'); } catch { copia.textContent = L('Copia non riuscita', 'Copy failed'); } };

  // Video: partono solo quando si vedono. Senza JS o con movimento ridotto restano i comandi del browser
  const video = $$('video'), ferma = $('.ferma'); let fermi = false;
  if (root.classList.contains('moto')) {
    const visti = new Set(), parti = v => { v.play().catch(() => { v.controls = true; }); };
    const guarda = new IntersectionObserver(l => l.forEach(({ target: v, isIntersecting: i }) => { i ? visti.add(v) : visti.delete(v); i && !fermi ? parti(v) : v.pause(); }), { threshold: .2 });
    video.forEach(v => { v.controls = false; guarda.observe(v); });
    ferma.hidden = false;
    ferma.onclick = () => { fermi = !fermi; root.classList.toggle('loghi-fermi', fermi); ferma.setAttribute('aria-pressed', fermi); ferma.textContent = fermi ? L('Riavvia i video', 'Play videos') : L('Ferma i video', 'Pause videos'); visti.forEach(v => fermi ? v.pause() : parti(v)); };
  }

  // Loghi: la lista si ripete finche riempie lo schermo, le copie sono nascoste ai lettori di schermo
  if (root.classList.contains('moto')) {
    $$('.nastro').forEach(n => { const l = $('ul', n); for (let i = 0; i < 2; i++) { const c = l.cloneNode(true); c.setAttribute('aria-hidden', 'true'); $$('img', c).forEach(x => { x.alt = ''; }); n.append(c); } });
    const b = $('.ferma-loghi'); b.hidden = false;
    b.onclick = () => { const f = root.classList.toggle('loghi-fermi'); b.setAttribute('aria-pressed', f); b.textContent = f ? L('Riavvia i loghi', 'Play logos') : L('Ferma i loghi', 'Pause logos'); };
  }

  if (!root.classList.contains('moto')) return;
  if (!window.gsap || !window.ScrollTrigger) { root.classList.remove('moto'); return; }
  gsap.registerPlugin(ScrollTrigger); ScrollTrigger.config({ ignoreMobileResize: true });

  // Pellicola: un fotogramma per ogni punto dello scroll
  const tela = $('#pellicola'), ctx = tela.getContext('2d'), scena = $('.scena'), stato = { p: 0 };
  const SERIE = { d: 300, m: 180 }; let tipo, foto = [], ultimo = -1, giro = 0;
  const url = i => `${BASE}film/${tipo}/f_${String(i + 1).padStart(3, '0')}.webp`;
  const disegna = forza => {
    const n = SERIE[tipo], v = Math.round(stato.p * (n - 1)); let k = -1;
    for (let d = 0; d < n && k < 0; d++) k = foto[v - d] ? v - d : foto[v + d] ? v + d : -1;
    if (k < 0 || (k === ultimo && !forza)) return; ultimo = k;
    const im = foto[k], W = tela.width, H = tela.height, s = Math.max(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s;
    ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
  };
  // Prima un fotogramma ogni 16, poi si infittisce: la scena scorre subito anche con rete lenta
  const carica = async () => {
    const io = ++giro, n = SERIE[tipo], fatti = new Set(), coda = []; foto = []; ultimo = -1;
    for (const passo of navigator.connection?.saveData ? [16, 8] : [16, 8, 4, 2, 1]) for (let i = 0; i < n; i += passo) if (!fatti.has(i)) { fatti.add(i); coda.push(i); }
    // Il titolo ha la precedenza: il film parte quando la sua entrata è finita (al massimo dopo 2,5 s)
    if (io === 1) await Promise.race([Promise.allSettled($$('.t-apre *').flatMap(e => e.getAnimations()).map(x => x.finished)), new Promise(r => setTimeout(r, 2500))]);
    const operaio = async () => { while (coda.length && io === giro) { const i = coda.shift(), im = new Image(); im.src = url(i); try { await im.decode(); if (io === giro) { foto[i] = im; disegna(); } } catch { /* fotogramma saltato: si usa il più vicino */ } } };
    await Promise.all(Array.from({ length: 6 }, operaio)); if (io === giro) root.dataset.film = foto.filter(Boolean).length;
  };
  const misura = () => {
    const r = scena.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 1.5), t = r.width < r.height ? 'm' : 'd';
    tela.width = r.width * dpr; tela.height = r.height * dpr; ctx.imageSmoothingQuality = 'high';
    if (t !== tipo) { tipo = t; carica(); } else disegna(true);
  };
  new ResizeObserver(misura).observe(scena); misura();

  const spezza = el => { el.innerHTML = el.textContent.trim().split(/\s+/).map(w => `<span class="w" style="display:inline-block">${w}</span>`).join(' '); return $$('.w', el); };
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.film', start: 'top top', end: 'bottom bottom', scrub: .5 } });
  tl.to(stato, { p: 1, duration: .94, onUpdate: () => disegna() }, 0).to({}, { duration: .06 }, .94);
  const entra = (sel, a, b, el) => { const parole = el && spezza($(el)); tl.set(sel, { autoAlpha: 1 }, a);
    tl.fromTo(parole || $$(sel + '>*'), { opacity: 0, y: 46 }, { opacity: 1, y: 0, duration: .05, stagger: parole ? .05 / parole.length : .015, ease: 'power2.out' }, a);
    if (b) tl.to(sel, { autoAlpha: 0, y: -50, duration: .035, ease: 'power1.in' }, b); };
  tl.to('.t-apre', { autoAlpha: 0, y: -70, duration: .06, ease: 'power1.in' }, .05).to('.loghi', { autoAlpha: 0, y: 40, duration: .045, ease: 'power1.in' }, .03);
  entra('.t-cima', .13, .27, '.t-cima p');
  tl.set('.t-entra', { autoAlpha: 1 }, .30).fromTo('.enorme', { scale: .55, opacity: 0 }, { scale: 1, opacity: 1, duration: .04, ease: 'power2.out' }, .30).to('.enorme', { scale: 3.4, opacity: 0, duration: .045, ease: 'power2.in' }, .355).set('.t-entra', { autoAlpha: 0 }, .41);
  entra('.t-tunnel', .43, .57, '.t-tunnel p');
  entra('.t-fondo', .62, .76, '.t-fondo p');
  entra('.t-cuore', .87);
  gsap.fromTo('.largo-video video', { scale: 1.12 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.largo-video', start: 'top bottom', end: 'bottom bottom', scrub: true } });

  // Le parole del manifesto si accendono leggendo
  $$('[data-accendi]').forEach(el => gsap.fromTo(spezza(el), { opacity: .22 }, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 78%', end: 'bottom 48%', scrub: true } }));
  // Ogni caso arretra quando arriva il successivo
  $$('.caso').forEach((c, i, tutti) => tutti[i + 1] && gsap.to(c, { scale: .94, ease: 'none', scrollTrigger: { trigger: tutti[i + 1], start: 'top bottom', end: 'top 96px', scrub: true } }));
  gsap.fromTo('.sfondo', { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: '.squadra', scrub: true } });
  $$('.griglia article,.vendite>h2,.percorso>*,.piattaforme,.elenco article,.steso,.blog li,.servizi>h2,.lavori>h2,.racconto,.reel figure,.domande>h2,.blog>h2,.invito').forEach(el => gsap.from(el, { opacity: 0, y: 44, duration: .9, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } }));
  document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
