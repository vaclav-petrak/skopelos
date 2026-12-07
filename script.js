// Menu, galerie fotek se zvětšením, kalendář obsazenosti a postupné objevování karet
(() => {
  // Texty podle jazyka stránky (index.html česky, en.html anglicky)
  const en = document.documentElement.lang === 'en';
  const t = en ? {
    close: 'Close', prev: 'Previous', next: 'Next', locale: 'en-GB',
    dow: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'],
    day: (n, name) => `${n} ${name}`, free: 'free', booked: 'booked', arrival: 'arrival day', departure: 'departure day', flight: 'direct flight',
    seasons: { main: 'High season', side: 'Shoulder season', off: 'Off season' },
    price: p => `<b>€${p}</b>/night`,
    failed: 'The calendar could not be loaded right now. Email us and we will sort out the dates.'
  } : {
    close: 'Zavřít', prev: 'Předchozí', next: 'Další', locale: 'cs',
    dow: ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'],
    day: (n, name, m) => `${n}. ${m}.`, free: 'volno', booked: 'obsazeno', arrival: 'den příjezdu', departure: 'den odjezdu', flight: 'přímý let',
    seasons: { main: 'Hlavní sezona', side: 'Vedlejší sezona', off: 'Mimo sezonu' },
    price: p => `<b>${p}&nbsp;€</b>/noc`,
    failed: 'Kalendář se teď nepodařilo načíst. Napište nám a termín domluvíme.'
  };

  // --- Menu na mobilu ---
  const header = document.querySelector('header.top');
  const toggle = header.querySelector('.menu-toggle');
  const links = [...header.querySelectorAll('.menu a')];
  toggle.addEventListener('click', () => {
    const open = header.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open);
  });
  links.forEach(a => a.addEventListener('click', () => header.classList.remove('open')));

  // Zvýraznění sekce, ve které právě jste: poslední místo s id, jehož začátek je nad 40 % výšky okna.
  // Sekce s data-menu zvýrazní jinou položku (Obsazenost patří k Pronájmu).
  const targets = [...document.querySelectorAll('main section[id], main .subhead[id]')];  // ne symbol #plane
  const markActive = () => {
    const current = targets.filter(t => t.getBoundingClientRect().top <= innerHeight * 0.4).pop();
    const key = current && (current.dataset.menu || current.id);
    links.forEach(a => a.classList.toggle('active', !!key && a.hash === '#' + key));
  };
  addEventListener('scroll', markActive, { passive: true });
  markActive();

  // --- Zvětšená fotka přes celou obrazovku (po kliknutí na fotku uprostřed galerie) ---
  // Šipky, klávesy ←/→/Esc a posunutí prstem listují fotkami téže galerie.
  const lightbox = (() => {
    const el = document.createElement('div');
    el.className = 'lightbox';
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.innerHTML = `<figure><img alt=""><figcaption></figcaption></figure>
      <button class="lb-close" aria-label="${t.close}">×</button>
      <button class="lb-arrow prev" aria-label="${t.prev}">‹</button>
      <button class="lb-arrow next" aria-label="${t.next}">›</button>`;
    document.body.append(el);
    const img = el.querySelector('img'), cap = el.querySelector('figcaption');
    let slides = [], index = 0, onClose = null;
    // Větší verze fotky je v srcset (…-1600.jpg 2x)
    const big = s => { const i = s.querySelector('img'); return (i.getAttribute('srcset') || '').trim().split(/\s+/)[0] || i.src; };
    const show = n => {
      index = (n + slides.length) % slides.length;
      const s = slides[index];
      img.src = big(s);
      img.alt = s.querySelector('img').alt;
      cap.textContent = s.querySelector('figcaption')?.textContent || '';
      new Image().src = big(slides[(index + 1) % slides.length]);  // další fotku načíst předem
    };
    const close = () => {
      el.hidden = true;
      document.documentElement.classList.remove('lightbox-open');
      onClose?.(index);
    };
    el.querySelector('.lb-close').addEventListener('click', close);
    el.querySelector('.prev').addEventListener('click', () => show(index - 1));
    el.querySelector('.next').addEventListener('click', () => show(index + 1));
    el.addEventListener('click', e => { if (e.target === el || e.target.tagName === 'FIGURE') close(); });
    document.addEventListener('keydown', e => {
      if (el.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') show(index - 1);
      if (e.key === 'ArrowRight') show(index + 1);
    });
    let x0 = null;
    el.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    el.addEventListener('touchend', e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) show(index + (dx < 0 ? 1 : -1));
      x0 = null;
    });
    return {
      open(list, n, done) {
        slides = list; onClose = done;
        show(n);
        el.hidden = false;
        document.documentElement.classList.add('lightbox-open');
        el.querySelector('.lb-close').focus();
      }
    };
  })();

  // --- Galerie: aktivní fotka uprostřed, sousední zešedlé ---
  document.querySelectorAll('.gallery').forEach(g => {
    const track = g.querySelector('.track');
    const slides = [...track.children];
    const caption = g.querySelector('.caption');
    let index = Math.max(0, slides.findIndex(el => el.hasAttribute('data-start')));

    slides.forEach((slide, i) => {
      // Klik na fotku uprostřed ji zvětší, na sousední ji posune doprostřed.
      // Po zavření zvětšení zůstane uprostřed galerie naposledy prohlížená fotka.
      slide.addEventListener('click', () => i === index ? lightbox.open(slides, i, go) : go(i));
      slide.querySelector('img').addEventListener('load', () => go(index));
    });

    function go(i) {
      index = (i + slides.length) % slides.length;
      const s = slides[index];
      track.style.transform = `translateX(${g.clientWidth / 2 - (s.offsetLeft + s.offsetWidth / 2)}px)`;
      slides.forEach((el, j) => el.classList.toggle('active', j === index));
      caption.textContent = s.querySelector('figcaption')?.textContent || '';
    }

    g.querySelector('.prev').addEventListener('click', () => go(index - 1));
    g.querySelector('.next').addEventListener('click', () => go(index + 1));
    window.addEventListener('resize', () => go(index));

    let x0 = null;
    g.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    g.addEventListener('touchend', e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
      x0 = null;
    });

    go(index);
  });

  // --- Kalendář obsazenosti: dva měsíce, šipkami po jednom měsíci ---
  // Pobyty a dny přímých letů bere z data.json, který každou hodinu publikuje sledování cen letenek
  // (~/Code/flight_price_tracker). Pobyt obsazuje noci [příjezd, odjezd).
  const cal = document.querySelector('.calendar');
  if (cal) {
    const box = cal.querySelector('.months');
    const prev = cal.querySelector('.prev'), next = cal.querySelector('.next');
    prev.disabled = next.disabled = true;
    fetch(cal.dataset.src)
      .then(r => r.json())
      .then(({ season, flights, stays }) => {
        const pad = n => String(n).padStart(2, '0');
        const now = new Date();
        const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
        const flightDays = new Set(flights);
        // Noc je obsazená, když spadá do pobytu; den příjezdu a odjezdu je obsazený jen napůl
        const taken = d => stays.some(s => s.arrival <= d && d < s.departure);
        const dayBefore = (y, m, n) => new Date(Date.UTC(y, m, n - 1)).toISOString().slice(0, 10);
        const plane = '<svg class="plane"><use href="#plane"/></svg>';
        // Sezony a ceny jako v dlaždicích v sekci Pronájem (měsíce od 0 = leden)
        const seasonOf = m => m === 6 || m === 7 ? { key: 'main', price: 100 }
          : m === 5 || m === 8 ? { key: 'side', price: 80 }
          : { key: 'off', price: 40 };

        // Měsíce počítané od ledna roku 0 (rok * 12 + měsíc). Lze listovat od tohoto měsíce
        // do prosince roku sezony; začíná se květnem roku sezony, nebo dneškem, je-li později.
        // Na počítači jsou vidět dva měsíce, na mobilu jen jeden (šířka jako v style.css).
        const year = +season.from.slice(0, 4);
        const first = now.getFullYear() * 12 + now.getMonth();
        const phone = matchMedia('(max-width: 560px)');
        const count = () => phone.matches ? 1 : 2;
        const last = () => Math.max(first, year * 12 + 11 - count() + 1);  // poslední zobrazený měsíc je prosinec
        let shown = Math.min(last(), Math.max(first, year * 12 + 4));

        const month = i => {
          const y = Math.floor(i / 12), m = i % 12;
          const start = new Date(Date.UTC(y, m, 1));
          const name = start.toLocaleDateString(t.locale, { month: 'long', timeZone: 'UTC' });
          const offset = (start.getUTCDay() + 6) % 7;  // pondělí první
          const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
          let cells = t.dow.map(d => `<span class="dow">${d}</span>`).join('');
          cells += '<span class="d blank"></span>'.repeat(offset);
          for (let n = 1; n <= days; n++) {
            const d = `${y}-${pad(m + 1)}-${pad(n)}`, fly = flightDays.has(d);
            const night = taken(d), before = taken(dayBefore(y, m, n));
            // occ = celý den, in = den příjezdu (obsazeno odpoledne), out = den odjezdu (obsazeno dopoledne)
            const state = night && before ? 'occ' : night ? 'in' : before ? 'out' : '';
            const label = { occ: t.booked, in: t.arrival, out: t.departure, '': t.free }[state];
            const cls = ['d', state, d < today && 'past', d === today && 'today'].filter(Boolean).join(' ');
            cells += `<span class="${cls}" title="${t.day(n, name, m + 1)}: ${label}${fly ? ', ' + t.flight : ''}">${n}${fly ? plane : ''}</span>`;
          }
          // Vždy šest řádků týdnů, aby stránka neposkakovala u měsíců na šest týdnů
          cells += '<span class="d blank"></span>'.repeat(42 - offset - days);
          const s = seasonOf(m);
          return `<div class="month ${s.key}"><h3>${name} ${y}</h3><p class="season">${t.seasons[s.key]} · ${t.price(s.price)}</p><div class="days">${cells}</div></div>`;
        };
        const render = () => {
          shown = Math.min(shown, last());
          box.innerHTML = month(shown) + (count() === 2 ? month(shown + 1) : '');
          prev.disabled = shown <= first;
          next.disabled = shown >= last();
        };
        prev.addEventListener('click', () => { shown = Math.max(first, shown - 1); render(); });
        next.addEventListener('click', () => { shown = Math.min(last(), shown + 1); render(); });
        phone.addEventListener('change', render);
        render();
      })
      .catch(() => { box.innerHTML = `<p>${t.failed}</p>`; });
  }

  // --- Karty a dlaždice se při posunu jemně objeví, v řadě kousek po sobě ---
  // (při omezeném pohybu jen zprůhlednění bez posunu, viz style.css)
  {
    const reveal = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('visible'); reveal.unobserve(e.target); }
    }), { rootMargin: '0px 0px -10% 0px' });
    document.querySelectorAll('.card, .tile').forEach(el => {
      const i = [...el.parentNode.children].indexOf(el);
      el.style.transitionDelay = `${(i % 3) * 120}ms`;
      el.classList.add('reveal');
      reveal.observe(el);
    });
  }
})();
