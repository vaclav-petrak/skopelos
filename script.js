// Menu a galerie fotek
(() => {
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
  // Sekce, které v menu nejsou (Kdy přijet), nezvýrazní nic.
  const targets = [...document.querySelectorAll('main [id]')];
  const markActive = () => {
    const current = targets.filter(t => t.getBoundingClientRect().top <= innerHeight * 0.4).pop();
    links.forEach(a => a.classList.toggle('active', !!current && a.hash === '#' + current.id));
  };
  addEventListener('scroll', markActive, { passive: true });
  markActive();

  // --- Galerie: aktivní fotka uprostřed, sousední zešedlé ---
  document.querySelectorAll('.gallery').forEach(g => {
    const track = g.querySelector('.track');
    const slides = [...track.children];
    const caption = g.querySelector('.caption');
    let index = Math.max(0, slides.findIndex(el => el.hasAttribute('data-start')));

    slides.forEach((slide, i) => {
      slide.addEventListener('click', () => go(i));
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
        // Den je obsazený, když je obsazená noc, která v něm začíná
        const taken = d => stays.some(s => s.arrival <= d && d < s.departure);
        const plane = '<svg class="plane"><use href="#plane"/></svg>';
        // Sezony a ceny jako v dlaždicích v sekci Kdy přijet (měsíce od 0 = leden)
        const seasonOf = m => m === 6 || m === 7 ? { key: 'main', name: 'Hlavní sezona', price: 100 }
          : m === 5 || m === 8 ? { key: 'side', name: 'Vedlejší sezona', price: 80 }
          : { key: 'off', name: 'Mimo sezonu', price: 40 };

        // Měsíce počítané od ledna roku 0 (rok * 12 + měsíc). Lze listovat od tohoto měsíce
        // do prosince roku sezony; začíná se květnem roku sezony, nebo dneškem, je-li později.
        const year = +season.from.slice(0, 4);
        const first = now.getFullYear() * 12 + now.getMonth();
        const last = Math.max(first, year * 12 + 10);   // listopad, aby druhý měsíc byl prosinec
        let shown = Math.min(last, Math.max(first, year * 12 + 4));

        const month = i => {
          const y = Math.floor(i / 12), m = i % 12;
          const start = new Date(Date.UTC(y, m, 1));
          const name = start.toLocaleDateString('cs', { month: 'long', timeZone: 'UTC' });
          const offset = (start.getUTCDay() + 6) % 7;  // pondělí první
          const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
          let cells = ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'].map(d => `<span class="dow">${d}</span>`).join('');
          cells += '<span class="d blank"></span>'.repeat(offset);
          for (let n = 1; n <= days; n++) {
            const d = `${y}-${pad(m + 1)}-${pad(n)}`, occ = taken(d), fly = flightDays.has(d);
            const cls = ['d', occ && 'occ', d < today && 'past', d === today && 'today'].filter(Boolean).join(' ');
            cells += `<span class="${cls}" title="${n}. ${m + 1}.: ${occ ? 'obsazeno' : 'volno'}${fly ? ', přímý let' : ''}">${n}${fly ? plane : ''}</span>`;
          }
          // Vždy šest řádků týdnů, aby stránka neposkakovala u měsíců na šest týdnů
          cells += '<span class="d blank"></span>'.repeat(42 - offset - days);
          const s = seasonOf(m);
          return `<div class="month ${s.key}"><h3>${name} ${y}</h3><p class="season">${s.name} · <b>${s.price}&nbsp;€</b>/noc</p><div class="days">${cells}</div></div>`;
        };
        const render = () => {
          box.innerHTML = month(shown) + month(shown + 1);
          prev.disabled = shown <= first;
          next.disabled = shown >= last;
        };
        prev.addEventListener('click', () => { shown = Math.max(first, shown - 1); render(); });
        next.addEventListener('click', () => { shown = Math.min(last, shown + 1); render(); });
        render();
      })
      .catch(() => { box.innerHTML = '<p>Kalendář se teď nepodařilo načíst. Napište nám a termín domluvíme.</p>'; });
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
