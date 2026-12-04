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

  // --- Kalendář obsazenosti ---
  // Pobyty a dny přímých letů bere z data.json, který každou hodinu publikuje sledování cen letenek
  // (~/Code/flight_price_tracker). Pobyt obsazuje noci [příjezd, odjezd).
  const cal = document.querySelector('.calendar');
  if (cal) {
    fetch(cal.dataset.src)
      .then(r => r.json())
      .then(({ season, flights, stays }) => {
        const pad = n => String(n).padStart(2, '0');
        const now = new Date();
        const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
        const flightDays = new Set(flights);
        const state = d => {
          let arr = false, dep = false;
          for (const s of stays) {
            if (d > s.arrival && d < s.departure) return 'occ';
            if (d === s.arrival) arr = true;
            if (d === s.departure) dep = true;
          }
          return arr && dep ? 'occ' : arr ? 'arr' : dep ? 'dep' : 'free';
        };
        const label = { occ: 'obsazeno', arr: 'odpoledne přijíždějí jiní hosté', dep: 'dopoledne odjíždějí jiní hosté', free: 'volno' };
        const year = +season.from.slice(0, 4);
        let html = '';
        for (let m = 4; m <= 9; m++) {               // květen až říjen
          const first = new Date(Date.UTC(year, m, 1));
          const name = first.toLocaleDateString('cs', { month: 'long', timeZone: 'UTC' });
          const offset = (first.getUTCDay() + 6) % 7;  // pondělí první
          const days = new Date(Date.UTC(year, m + 1, 0)).getUTCDate();
          let cells = ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'].map(d => `<span class="dow">${d}</span>`).join('');
          cells += '<span class="d blank"></span>'.repeat(offset);
          for (let n = 1; n <= days; n++) {
            const d = `${year}-${pad(m + 1)}-${pad(n)}`, st = state(d);
            const cls = ['d', st !== 'free' && st, flightDays.has(d) && 'fly', d < today && 'past', d === today && 'today'].filter(Boolean).join(' ');
            cells += `<span class="${cls}" title="${n}. ${m + 1}.: ${label[st]}${flightDays.has(d) ? ', přímý let' : ''}">${n}</span>`;
          }
          html += `<div class="month"><h3>${name} ${year}</h3><div class="days">${cells}</div></div>`;
        }
        cal.innerHTML = html;
      })
      .catch(() => { cal.innerHTML = '<p>Kalendář se teď nepodařilo načíst. Napište nám a termín domluvíme.</p>'; });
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
