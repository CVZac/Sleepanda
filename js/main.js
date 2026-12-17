(() => {
  const nav = document.getElementById('nav');
  const burger = document.getElementById('burger');
  const CONTACT = 'hello@sleepanda.com'; // TODO: replace with the live enquiry inbox / form endpoint

  // Nav: solid once past the hero top
  const onScroll = () => nav.classList.toggle('is-solid', window.scrollY > 40);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // Mobile menu
  const setMenu = open => {
    nav.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', open);
    document.body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  document.querySelectorAll('#menu a').forEach(a => a.addEventListener('click', () => setMenu(false)));

  // Scroll reveal, staggered within each row
  const items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.filter(e => e.isIntersecting).forEach((e, i) => {
        e.target.style.setProperty('--d', `${i * 0.09}s`);
        e.target.classList.add('in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach(el => io.observe(el));
  } else items.forEach(el => el.classList.add('in'));

  // Clips play only while on screen, and not at all for visitors who prefer reduced motion
  const clips = document.querySelectorAll('video');
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const vo = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) e.target.play().catch(() => {});
      else e.target.pause();
    }), { rootMargin: '10% 0px' });
    clips.forEach(v => vo.observe(v));
  }

  // Hero word changes on each cut of the montage, read from the video clock so it never drifts
  const word = document.querySelector('.hero__word [data-words]');
  const film = document.querySelector('.hero__bg');
  if (word && film) {
    const words = word.dataset.words.split(',');
    const cut = parseFloat(word.dataset.cut);
    let shown = 0;
    const sync = () => {
      const i = Math.floor((film.currentTime + 0.02) / cut) % words.length;
      if (i !== shown) { shown = i; word.textContent = words[i]; }
      if (film.requestVideoFrameCallback) film.requestVideoFrameCallback(sync);
      else requestAnimationFrame(sync);
    };
    sync();
  }

  document.querySelectorAll('.dot--lg').forEach((d, i) => d.style.setProperty('--i', i));

  // "Explore Journey" preselects that journey in the enquiry form
  const form = document.getElementById('form');
  document.querySelectorAll('[data-journey]').forEach(b => b.addEventListener('click', () => {
    form.elements.journey.value = b.dataset.journey;
  }));

  // Enquiry: no backend yet, so hand off to the visitor's mail client
  const note = document.getElementById('form-note');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const f = form.elements;
    if (!f.name.value.trim() || !f.email.value || !f.email.checkValidity()) {
      note.textContent = 'Please add your name and a valid email so we can reply.';
      note.classList.add('ok');
      (f.name.value.trim() ? f.email : f.name).focus();
      return;
    }
    const body = [`Name: ${f.name.value}`, `Email: ${f.email.value}`, `Journey: ${f.journey.value}`,
      `Travel window: ${f.when.value || '-'}`, '', f.message.value].join('\n');
    location.href = `mailto:${CONTACT}?subject=${encodeURIComponent('Journey enquiry: ' + f.journey.value)}&body=${encodeURIComponent(body)}`;
    note.textContent = 'Your email app should now open with the enquiry ready to send.';
    note.classList.add('ok');
  });

  document.getElementById('year').textContent = new Date().getFullYear();
})();
