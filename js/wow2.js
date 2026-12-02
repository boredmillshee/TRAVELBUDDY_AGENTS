/* =====================================================================
   TravelBuddy · capa «wow2» (tarea 16): la Guía como objetos de viaje.
   Se carga DESPUÉS de main.js y de wow.js.
   - Envuelve renderGuia (función global de main.js): deja que main.js pinte
     y guarde como siempre y, después, repinta el marcado de #gHero (pasaporte),
     #gCheck (etiqueta de equipaje), #gAir (señalética), #gHotel (billetes) y
     #gCity (postales) con los MISMOS datos globales: user, curF(), curCode,
     GL, GA, HOTEL, ITIN. Solo los LEE; no toca datos ni localStorage.
   - #gFacts, #gReq, #tChips y #gTips no se repintan (solo CSS en wow2.css).
   - Los checkbox con data-k siguen dentro de #gCheck: el «change» que escucha
     main.js y el foco que recoloca siguen funcionando.
   - Único movimiento: el sello «Listo para volar», SOLO cuando una acción
     (marcar un punto) lleva la lista al 100 %. Se estampa en la etiqueta, en la
     fila que se acaba de marcar (donde está la persona); en el pasaporte aparece
     quieto. Nada se mueve en modo sencillo ni con movimiento reducido.
   Quitar el <script> de este archivo (y el <link> de css/wow2.css) devuelve
   la Guía exactamente al estado de la tarea 15.
   ===================================================================== */
(function () {
  'use strict';
  const d = document, root = d.documentElement;
  const q = (sel, r = d) => r.querySelector(sel);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const calm = () => reducedMotion.matches || root.dataset.acc === 'sencillo';
  const h = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const iata = s => (String(s).match(/\(([A-Z]{3})\)/) || ['', ''])[1];     // 'Madrid (MAD)' -> 'MAD'
  const city = s => String(s).replace(/\s*\(.*$/, '');                        // 'Madrid (MAD)' -> 'Madrid'
  const ISO = { Francia: 'FRA', Portugal: 'PRT', 'España': 'ESP' };
  /* Zona de lectura mecánica del visado: mayúsculas sin tildes (Ñ -> N), «<» como separador y relleno (44 caracteres).
     Solo quedan A-Z, 0-9 y «<»: cualquier HTML del nombre desaparece aquí (y además se escapa en mrz). */
  const mrzTxt = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()
    .replace(/[^A-Z0-9]+/g, '<').replace(/^<+|<+$/g, '');
  const mrz = s => h((s + '<'.repeat(44)).slice(0, 44));   // escapado: «<» no debe leerse como etiqueta
  const MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];

  /* ---------- Pictogramas (SVG en línea, decorativos) ---------- */
  const I = {
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.2V12l3.2 2.1"/>',
    bag: '<rect x="4.5" y="7.5" width="15" height="11.5" rx="2"/><path d="M9 7.5V5.6c0-.9.7-1.6 1.6-1.6h2.8c.9 0 1.6.7 1.6 1.6v1.9M8.6 7.5V19M15.4 7.5V19M7 21h.01M17 21h.01"/>',
    security: '<path d="M4.5 20.5V6.2c0-1.2.9-2.1 2.1-2.1h10.8c1.2 0 2.1.9 2.1 2.1v14.3"/><circle cx="12" cy="8.6" r="1.7"/><path d="M12 10.9v4.4M9.6 20.5l2.4-5.2 2.4 5.2M9.2 12.6h5.6"/>',
    depart: '<path d="M3.5 20.5h17"/><path d="M5.2 14.8l1.6-.9 2.5 1.2 3.6-2-5.3-4 1.9-1 6.8 2.6 3.1-1.7c.9-.5 2-.2 2.4.6.4.8.1 1.7-.7 2.2L8.6 17.4z" class="fill"/>',
    train: '<rect x="6" y="3.5" width="12" height="13" rx="3"/><path d="M6 10h12M9.2 20.5l1.6-4M14.8 20.5l-1.6-4"/><path d="M9 13.4h.01M15 13.4h.01"/>',
    metro: '<circle cx="12" cy="12" r="8.5"/><path d="M8.2 16V8.4l3.8 4.6 3.8-4.6V16"/>',
    taxi: '<path d="M3.8 16.3v-3.1l1.9-4.3c.3-.7 1-1.1 1.8-1.1h9c.8 0 1.5.4 1.8 1.1l1.9 4.3v3.1z"/><path d="M10 7.8l.5-2.2h3l.5 2.2M3.8 13.2h16.4"/><circle cx="7.6" cy="16.4" r="1.7"/><circle cx="16.4" cy="16.4" r="1.7"/>',
    bus: '<rect x="5" y="3.5" width="14" height="14" rx="2.5"/><path d="M5 11h14M9 6.3h6M8 20.5v-3M16 20.5v-3M8.2 14.3h.01M15.8 14.3h.01"/>',
    arrow: '<path class="fill" d="M3.5 10.6h11.3l-4-4L12.8 4.6 20.2 12l-7.4 7.4-2-2 4-4H3.5z"/>'
  };
  const ico = (name, cls) => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${I[name] || ''}</svg>`;
  const AIR_ICO = { '🕑': 'clock', '🧳': 'bag', '🛂': 'security', '✈️': 'depart', '✈': 'depart' };
  const HOTEL_ICO = { '🚆': ['train', 'Billete de tren'], '🚇': ['metro', 'Billete de metro'], '🚕': ['taxi', 'Trayecto en taxi'], '🚌': ['bus', 'Billete de autobús'] };

  /* Ilustraciones de los sellos de correos de las postales (Mañana / Tarde / Noche) */
  const POST = {
    'Mañana': { t: 'm', svg: '<path d="M4 33h32"/><path d="M11 33a9 9 0 0 1 18 0"/><path d="M20 17v-4M10.5 22.5l-2.8-2.8M29.5 22.5l2.8-2.8M6 28.5H2.5M37.5 28.5H34"/>' },
    'Tarde': { t: 't', svg: '<circle cx="20" cy="17" r="6"/><path d="M20 5.5v2.6M20 25.9v2.6M8.5 17h2.6M28.9 17h2.6M11.9 8.9l1.8 1.8M26.3 23.3l1.8 1.8M11.9 25.1l1.8-1.8M26.3 10.7l1.8-1.8"/><path d="M3 38c6-4 11-5 17-2.5 6-2.5 11-1.5 17 2.5"/>' },
    'Noche': { t: 'n', svg: '<path d="M25 9a11 11 0 1 0 7 19A9 9 0 0 1 25 9z"/><path d="M9 11v4M7 13h4M12 27v2.6M10.7 28.3h2.6"/>' }
  };

  /* ---------- Sello «Listo para volar» ----------
     Tinta con textura: ruido (feTurbulence) que abre poros en el trazo y un leve desplazamiento del borde.
     Es decorativo (aria-hidden): el texto «¡Todo listo para volar!» está en la página.
     Hay dos sellos: el del pasaporte (siempre quieto) y el de la etiqueta (el que se estampa, junto a la casilla que
     se acaba de marcar). Cada uno lleva su propio id de filtro para no repetir id en la página. */
  function stampSVG(port, cls, fid) {
    const t = new Date(), date = `${t.getDate()} ${MESES[t.getMonth()]} ${t.getFullYear()}`;
    return `<svg class="${cls}" viewBox="0 0 248 140" aria-hidden="true" focusable="false">`
      + `<defs><filter id="${fid}" x="-4%" y="-4%" width="108%" height="108%">`
      + '<feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="11" result="n"/>'
      + '<feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -5 0 0 0 3.55" result="pores"/>'
      + '<feComposite in="SourceGraphic" in2="pores" operator="in" result="ink"/>'
      + '<feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="4" result="w"/>'
      + '<feDisplacementMap in="ink" in2="w" scale="3" xChannelSelector="R" yChannelSelector="G"/></filter></defs>'
      + `<g filter="url(#${fid})">`
      + '<rect x="6" y="6" width="236" height="128" rx="16" fill="none" stroke="currentColor" stroke-width="6"/>'
      + '<rect x="16" y="16" width="216" height="108" rx="9" fill="none" stroke="currentColor" stroke-width="1.8"/>'
      + '<text x="124" y="58" text-anchor="middle" font-size="25" font-weight="800" textLength="192" lengthAdjust="spacingAndGlyphs" fill="currentColor">LISTO PARA VOLAR</text>'
      + '<path d="M34 76h66M148 76h66" stroke="currentColor" stroke-width="1.8"/>'
      + '<path fill="currentColor" transform="translate(112 64) scale(1) rotate(90 12 12)" d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/>'
      + `<text x="124" y="107" text-anchor="middle" font-size="16" font-weight="800" letter-spacing="1.6" fill="currentColor">${h(port)}  ${date}</text>`
      + '</g></svg>';
  }

  /* ---------- Plantillas ---------- */
  function passport(u, has, f, code, tot, done, pct) {
    const c = f.country, dest = city(f.to), full = done >= tot;
    const field = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
    const visa = has
      ? `<p class="pp-head"><span>Visado de viaje</span><span>TravelBuddy</span></p>`
        + `<div class="pp-place"><h3 class="pp-city">${h(dest)}</h3><p class="pp-country">${h(c)}</p></div>`
        + `<dl class="pp-fields">${field('Titular', h(u.name))}${field('Vuelo', h(code))}`
        + `${field('Desde', `${h(city(f.from))} <span class="pp-iata">${iata(f.from)}</span>`)}${field('Llegada a', `${h(dest)} <span class="pp-iata">${iata(f.to)}</span>`)}`
        + `${field('Salida', h(f.dep))}${field('Terminal', h(f.terminal))}</dl>`
        + `<p class="pp-mrz" aria-hidden="true"><span>${mrz('V<' + (ISO[c] || mrzTxt(c).slice(0, 3)) + mrzTxt(dest) + '<<' + mrzTxt(u.name))}</span>`
        + `<span>${mrz(mrzTxt(code) + '<<' + iata(f.from) + iata(f.to) + '<' + f.dep.replace(':', '') + '<' + mrzTxt(f.terminal) + '<' + mrzTxt(f.gate))}</span></p>`
      : `<p class="pp-head"><span>Visado de viaje</span><span>TravelBuddy</span></p>`
        + `<div class="pp-place"><h3 class="pp-city pp-city--empty">Sin vuelo registrado</h3>`
        + `<p class="pp-country">Registra tu vuelo en Mi viaje para ver tu destino.</p></div>`
        + `<dl class="pp-fields" aria-hidden="true">${field('Titular', h(u.name))}${field('Vuelo', '– –')}${field('Desde', '– –')}${field('Llegada a', '– –')}${field('Salida', '– –')}${field('Terminal', '– –')}</dl>`;
    const R = 44, L = 2 * Math.PI * R;
    const ring = `<div class="ring pp-ring${full ? ' sr' : ''}" style="--p:${pct}"><svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">`
      + `<circle class="pp-ring-bg" cx="50" cy="50" r="${R}"/><circle class="pp-ring-fg" cx="50" cy="50" r="${R}" stroke-dasharray="${(L * pct / 100).toFixed(1)} ${L.toFixed(1)}"/></svg><b>${pct}%</b></div>`;
    const msg = full
      ? `<p class="pp-msg">¡Todo listo para volar!</p><p class="pp-note">Has preparado los ${tot} puntos de la lista.</p>`
      : (tot - done === 1
        ? '<p class="pp-msg">Te falta <strong>1</strong> punto por preparar.</p>'
        : `<p class="pp-msg">Te ${tot - done === 1 ? 'falta' : 'faltan'} <strong>${tot - done}</strong> ${tot - done === 1 ? 'punto' : 'puntos'} por preparar.</p>`) + '<p class="pp-note">Completa la lista y sellaremos tu pasaporte.</p>';
    return `<div class="pp${full ? ' is-done' : ''}${has ? '' : ' is-empty'}">`
      + `<div class="pp-page pp-pv"><div class="pp-visa">${visa}</div></div>`
      /* «Tu preparación» no es un encabezado: el encabezado «Antes de salir» es el de la lista (#gCheck) */
      + `<div class="pp-page pp-ps"><p class="pp-k">Tu preparación</p>`
      + `<div class="pp-prog">${ring}${full ? stampSVG(has ? iata(f.to) : 'TRAVELBUDDY', 'pp-stamp', 'w2InkP') : ''}<div class="pp-txt">${msg}</div></div>`
      + `<div class="row pp-act"><button class="btn sm" data-go="mapa">Ver el aeropuerto</button><button class="btn sm outline" data-go="viaje">${has ? 'Mi viaje' : 'Registrar vuelo'}</button></div>`
      + `</div></div>`;
  }

  /* La barra va en ranuras (una por punto): el relleno usa la fracción exacta (1/8 = 12,5 %), no el «pct» redondeado,
     que se saldría de la ranura (13 %) y asomaría tras el hueco.
     st = { k, dir, isNew } coloca el sello «Listo para volar» dentro de la fila k (solo al 100 %); null, sin sello. */
  function luggageTag(u, has, f, code, tot, done, justK, st) {
    let n = 0;
    const port = has ? iata(f.to) : 'TRAVELBUDDY';
    const groups = GL.map(([g, , its]) => `<h4 class="tg-g">${h(g)}</h4><ul class="check tg-list">${its.map(t => {
      const i = n++, on = u.checked.includes(i);
      const stamp = st && st.k === i ? stampSVG(port, `tg-stamp tg-stamp--${st.dir}${st.isNew ? ' is-new' : ''}`, 'w2InkT') : '';
      return `<li class="${on ? 'on' : ''}${i === justK && on ? ' just' : ''}"><label><input type="checkbox" data-k="${i}" ${on ? 'checked' : ''}><span>${h(t)}</span></label>${stamp}</li>`;
    }).join('')}</ul>`).join('');
    return `<div class="tg"><svg class="tg-cord" viewBox="0 0 120 70" aria-hidden="true" focusable="false"><path d="M60 58C52 40 30 34 18 22 10 14 9 6 10 0"/><path d="M60 58c9-17 30-24 41-35 8-8 10-15 9-23"/></svg>`
      + `<div class="tg-body"><p class="tg-head" aria-hidden="true"><span class="tg-code">${has ? iata(f.to) : '– – –'}</span>`
      + `<span class="tg-meta"><span>${has ? h(code) : 'Sin vuelo'}</span><span>${has ? h(city(f.to)) : 'Destino'}</span></span></p>`
      + `<div class="tg-paper"><h3>Antes de salir</h3>`
      + `<div class="bar-i tg-bar" role="progressbar" aria-label="Preparación del viaje" aria-valuemin="0" aria-valuemax="${tot}" aria-valuenow="${done}" aria-valuetext="${done} de ${tot}" style="--n:${tot}"><i style="width:${(done / tot * 100).toFixed(2)}%"></i></div>`
      + `<p class="muted sm tg-count">${done} de ${tot} completados</p>${groups}</div></div></div>`;
  }

  function sign(has, f) {
    const rows = GA.map(([e, t, de], k) => {
      const last = k === GA.length - 1;
      const end = last && has
        ? `<span class="ap-gate"><span class="ap-gk" aria-hidden="true">Puerta</span><span class="sr">Tu puerta: ${h(f.gate)}.</span><span class="flaps" aria-hidden="true">${[...f.gate].map(ch => `<span class="flap"><span class="ch">${h(ch)}</span></span>`).join('')}</span></span>`
        : ico('arrow', 'ap-arrow');
      return `<li><span class="ap-tile">${AIR_ICO[e] ? ico(AIR_ICO[e], 'ap-ico') : `<span aria-hidden="true">${e}</span>`}</span>`
        + `<span class="ap-txt"><strong>${h(t)}</strong><span>${h(de)}</span></span>${end}</li>`;
    }).join('');
    return `<h3 class="ap-h">En el aeropuerto</h3><ol class="ap">${rows}</ol><button class="btn sm ap-btn" data-go="mapa">Recorrerlo en el mapa 3D</button>`;
  }

  const EMPTY_TK = `<article class="tk tk--empty"><div class="tk-in"><div class="tk-main"><h4 class="tk-t">Registra tu vuelo</h4>`
    + `<p class="tk-d">Añádelo en <strong>Mi viaje</strong> para ver aquí cómo llegar a tu hotel.</p></div><div class="tk-stub" aria-hidden="true"><span>Ida</span></div></div></article>`;
  const EMPTY_PC = `<article class="pc pc--empty"><div class="pc-in"><div class="pc-addr" aria-hidden="true"><span class="pc-sw"><span class="pc-stamp"></span></span><span class="pc-lines"><i></i><i></i><i></i></span></div>`
    + `<div class="pc-msg"><h4 class="pc-t">Registra tu vuelo</h4><p class="pc-d">Añádelo en <strong>Mi viaje</strong> para ver aquí qué visitar en tu destino.</p></div></div></article>`;

  function tickets(f) {
    const code = iata(f.to);
    return HOTEL[f.country].map(([e, t, de]) => {
      const [k, kind] = HOTEL_ICO[e] || ['', 'Billete'];
      return `<article class="tk"><div class="tk-in"><div class="tk-main"><p class="tk-k">${kind}</p><h4 class="tk-t">${h(t)}</h4><p class="tk-d">${h(de)}</p></div>`
        + `<div class="tk-stub" aria-hidden="true">${k ? ico(k, 'tk-ico') : e}<span>Ida</span><small>${code}</small></div></div></article>`;
    }).join('');
  }

  function postcards(f) {
    const c = f.country, dest = city(f.to);
    /* el id del trazado del matasellos va por posición: único aunque dos sitios compartan momento del día */
    return ITIN[c].filter(x => x[2] === 'Sitio').slice(0, 4).map((x, i) => {
      const p = POST[x[0]] || POST['Mañana'];
      return `<article class="pc" data-t="${p.t}"><div class="pc-in">`
        + `<div class="pc-addr" aria-hidden="true"><span class="pc-sw"><span class="pc-stamp"><small>${h(c)}</small><svg viewBox="0 0 40 44" focusable="false">${p.svg}</svg></span></span>`
        + `<svg class="pc-mark" viewBox="0 0 120 64" focusable="false"><defs><path id="w2pm${i}" d="M10 32a21 21 0 1 1 42 0a21 21 0 1 1 -42 0"/></defs>`
        + `<circle cx="31" cy="32" r="27"/><circle cx="31" cy="32" r="15.5"/>`
        + `<text font-size="7.4" font-weight="800" letter-spacing="1.4"><textPath href="#w2pm${i}" startOffset="2%">${h(mrzTxt(dest).replace(/</g, ' '))} ✦ ${h(mrzTxt(c).replace(/</g, ' '))} ✦</textPath></text>`
        + `<text x="31" y="34.6" text-anchor="middle" font-size="7.6" font-weight="800">${h(x[0].toUpperCase())}</text>`
        + `<path d="M62 18q6-4 12 0t12 0 12 0 12 0 12 0M62 28q6-4 12 0t12 0 12 0 12 0 12 0M62 38q6-4 12 0t12 0 12 0 12 0 12 0M62 48q6-4 12 0t12 0 12 0 12 0 12 0"/></svg>`
        + `<span class="pc-lines"><i></i><i></i><i></i></span></div><div class="pc-msg"><p class="pc-k">${h(x[0])}</p><h4 class="pc-t">${h(x[1])}</h4>`
        + `<p class="pc-d">${h(x[4])}</p><p class="pc-dur">Duración: ${h(x[3])}</p></div></div></article>`;
    }).join('');
  }

  /* ---------- Región viva educada (una sola, fuera de lo que se repinta) ---------- */
  /* say('texto') anuncia una vez; say('') vacía en silencio. Un solo temporizador pendiente: si llega otro cambio antes
     de los 120 ms (marcar y desmarcar deprisa), se cancela y no se anuncia un «¡Todo listo!» que ya no es verdad.
     Se vacía también al repintar sin sello, para que el texto no se quede ahí y se relea al volver a la Guía. */
  let live = null, sayT = 0;
  function say(t) {
    const page = q('[data-page="guia"]');
    if (!page) return;
    if (!live || !live.isConnected) {
      live = q('#w2Live') || d.createElement('p');
      live.className = 'sr'; live.id = 'w2Live';
      live.setAttribute('aria-live', 'polite'); live.setAttribute('aria-atomic', 'true');
      if (!live.isConnected) page.append(live);
    }
    clearTimeout(sayT);
    live.textContent = '';
    if (t) sayT = setTimeout(() => { live.textContent = t; }, 120);
  }

  /* ---------- Dónde se estampa el sello de la etiqueta ----------
     El estampado tiene que verse donde está la persona: dentro de la fila que acaba de marcar, a la derecha (sin tapar
     la casilla). Si la fila está en la mitad baja de la zona visible, el sello crece hacia arriba; si está en la alta,
     hacia abajo. No se hace scroll. La zona visible es .main recortada a la ventana (en la vista 📱, el «teléfono»),
     sin la cabecera que flota encima (móvil) ni la barra de navegación de abajo (móvil). */
  function stampDir(k) {
    const li = q(`#gCheck [data-k="${k}"]`), m = q('.main');
    if (!li || !m) return 'up';
    const a = m.getBoundingClientRect();
    let top = Math.max(0, a.top), bot = Math.min(innerHeight, a.bottom);
    const hb = q('header.bar'), sd = q('.side');
    if (hb && getComputedStyle(hb).position !== 'static') { const r = hb.getBoundingClientRect(); if (r.bottom > top && r.top < top + 120) top = r.bottom; }
    if (sd) { const r = sd.getBoundingClientRect(); if (r.top > (top + bot) / 2 && r.top < bot) bot = r.top; }
    const r = li.closest('li').getBoundingClientRect();
    return r.top + r.height / 2 > (top + bot) / 2 ? 'up' : 'down';
  }

  /* ---------- Pintado ---------- */
  let lastKey = null, lastPct = null;
  /* Fila y sentido del último sello de la etiqueta, para que al volver a la Guía siga en el mismo sitio.
     Tras recargar no se sabe: se pone quieto en la última fila, hacia arriba. */
  let tagStamp = null;
  function paint(focusK, keep) {
    if (typeof user === 'undefined' || !user || !q('#gHero')) return;
    const u = user, has = !!u.flight, f = curF(), code = curCode;
    const tot = GL.reduce((n, g) => n + g[2].length, 0), done = u.checked.length, pct = Math.round(done / tot * 100);
    const acted = focusK !== undefined && focusK !== null;
    const key = u.email || u.uid || '';
    /* El sello se estampa SOLO si una acción lleva la lista al 100 % (antes estaba por debajo). Si ya estaba al
       100 % al entrar, se ve quieto. */
    const stampNow = acted && pct === 100 && lastKey === key && lastPct !== null && lastPct < 100;
    lastKey = key; lastPct = pct;
    if (pct < 100) tagStamp = null;
    else if (stampNow) tagStamp = { key, k: +focusK, dir: 'up' };
    else if (!tagStamp || tagStamp.key !== key) tagStamp = { key, k: tot - 1, dir: 'up' };
    const st = tagStamp && { k: tagStamp.k, dir: tagStamp.dir, isNew: stampNow && !calm() };

    /* Primero se montan las 5 piezas y después se colocan: si una plantilla fallara, no queda la Guía a medias
       (mitad wow2, mitad main.js), sino entera la de main.js. */
    const html = {
      '#gHero': passport(u, has, f, code, tot, done, pct),
      '#gCheck': luggageTag(u, has, f, code, tot, done, acted && !calm() ? +focusK : -1, st),
      '#gAir': sign(has, f),
      '#gHotel': has ? tickets(f) : EMPTY_TK,
      '#gCity': has ? postcards(f) : EMPTY_PC
    };
    Object.keys(html).forEach(sel => { q(sel).innerHTML = html[sel]; });
    if (keep) keep();
    /* El sentido se mide ya con la etiqueta pintada y antes del primer fotograma: la animación no salta */
    if (stampNow) {
      tagStamp.dir = stampDir(focusK);
      const el = q('#gCheck .tg-stamp');
      if (el && tagStamp.dir !== 'up') el.classList.replace('tg-stamp--up', 'tg-stamp--' + tagStamp.dir);
    }

    if (acted) {
      const el = q(`#gCheck [data-k="${focusK}"]`);
      if (el) el.focus({ preventScroll: true });
    }
    say(stampNow ? `¡Todo listo para volar! Has completado los ${tot} puntos de la lista.` : '');
  }

  /* ---------- Enganche a main.js (sin modificarlo) ----------
     renderGuia es una declaración «function» global: main.js la llama por su nombre (go('guia') y el «change»
     de #gCheck), así que también pasa por esta versión envuelta. Si wow2.js falla, la Guía de main.js se queda. */
  const original = window.renderGuia;
  /* Si este archivo se cargara dos veces, no se envuelve otra vez (la Guía se pintaría dos veces en cada cambio) */
  if (typeof original === 'function' && !original.w2) {
    /* Al marcar, main.js pinta su versión (más corta) y enfoca su casilla, y el navegador desplaza la página hacia ella.
       Se guarda el scroll antes y se repone después de repintar: la fila marcada no se mueve de debajo del dedo. */
    window.renderGuia = function (focusK) {
      const acted = focusK !== undefined && focusK !== null, m = q('.main');
      const y = scrollY, my = m ? m.scrollTop : 0;
      const keep = acted ? () => { if (m) m.scrollTop = my; scrollTo(scrollX, y); } : null;
      const r = original.apply(this, arguments);
      try { paint(focusK, keep); } catch (e) { console.error('[wow2]', e); }
      return r;
    };
    window.renderGuia.w2 = true;
    /* Por si la Guía ya estaba pintada antes de cargar este archivo */
    try { if (typeof user !== 'undefined' && user && q('#gHero') && q('#gHero').children.length) paint(); } catch (e) { console.error('[wow2]', e); }
  }
})();
