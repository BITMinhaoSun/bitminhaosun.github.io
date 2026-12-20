(() => {
  const $ = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  const menu = $('.menu');
  const navigation = $('#navigation');
  function toggleMenu(show) {
    menu.setAttribute('aria-expanded', show);
    navigation.classList.toggle('open', show);
  }
  menu.addEventListener('click', () => toggleMenu(!navigation.classList.contains('open')));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) toggleMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && navigation.classList.contains('open')) {
      toggleMenu(false);
      menu.focus();
    }
  });
  const links = all('#navigation a');
  const sections = links.map(a => $(a.hash)).sort((a,b) => a.offsetTop - b.offsetTop);
  let pending = false;
  function refresh() {
    const size = document.documentElement.scrollHeight - innerHeight;
    const end = scrollY >= size-4;
    $('.bar').style.setProperty('--reading', Math.min(1, Math.max(0, scrollY / size)));
    const visible = sections.filter(s => s.getBoundingClientRect().top < Math.max(135, innerHeight*.23));
    const current = end ? 'bibtex' : visible.at(-1)?.id;
    for (const link of links) {
      if (link.hash === '#' + current) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
    pending = false;
  }
  function update() {
    if (!pending) requestAnimationFrame(refresh);
    pending = true;
  }
  refresh();
  addEventListener('scroll', update, {passive:true});
  addEventListener('resize', update);
  new ResizeObserver(update).observe(document.body);

  // All quotations stay readable as the focus moves from evidence to replies.
  const play = $('#playback');
  const demo = $('#examples');
  const scene = $('.scene');
  const notes = [
    'The person who will reply identifies as vegan.',
    'An earlier remark confirms what the speaker means by vegan.',
    'The other speaker brings up animal protein. How will the respondent answer?',
    $('.step-note').textContent
  ];
  let step = 3, timer, manual = false, played = false;
  function setStep(index) {
    step = index;
    scene.dataset.stage = step;
    $('.step-note').textContent = notes[step];
    all('[data-step]').forEach(el => el.setAttribute('aria-pressed', Number(el.dataset.step) === step));
  }
  function playing(on) {
    clearTimeout(timer);
    timer = null;
    if (on) {
      if (step === 3) setStep(0);
      timer = setTimeout(() => {
        setStep(step+1);
        playing(step < 3);
      }, 3400);
    }
    play.querySelector('span').textContent = on ? 'Pause' : 'Play';
    play.querySelector('use').setAttribute('href', on ? '#icon-pause' : '#icon-play');
    demo.classList.toggle('running', on);
  }
  all('[data-step]').forEach(btn => btn.addEventListener('click', () => {
    manual = true;
    playing(false);
    setStep(Number(btn.dataset.step));
  }));
  play.addEventListener('click', () => { manual = true; playing(!timer); });
  $('#replay').addEventListener('click', () => { manual = true; setStep(0); playing(true); });
  setStep(step);
  const watch = new IntersectionObserver(([entry]) => {
    if (entry.intersectionRatio >= .55 && !manual && !played && !reduce.matches && !document.hidden) {
      played = true;
      playing(true);
    } else if (!entry.isIntersecting && timer) {
      playing(false);
      if (!manual) setStep(3);
    }
  }, {threshold:[0, .55]});
  watch.observe(demo);
  document.addEventListener('visibilitychange', () => { if (document.hidden) playing(false); });

  // Count up only once and retain the final figures for reduced-motion visitors.
  const metrics = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    metrics.disconnect();
    if (reduce.matches) return;
    const numbers = all('[data-value]');
    const start = performance.now();
    function tick(time) {
      const p = Math.max(0,Math.min(1, (time-start)/720));
      for (const el of numbers) el.textContent = '+' + (Number(el.dataset.value)*(1-(1-p)**3)).toFixed(2);
      if (p<1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }, {threshold:.25});
  metrics.observe($('.numbers'));

  const dialog = $('#framework');
  const zoom = $('.zoom');
  $('#original').addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || !dialog.showModal) return;
    e.preventDefault();
    zoom.setAttribute('aria-pressed','false');
    dialog.showModal();
    $('.image-scroll').scrollTo(0,0);
  });
  zoom.addEventListener('click', e => {
    const viewport = $('.image-scroll');
    const bounds = zoom.getBoundingClientRect();
    const enlarging = zoom.getAttribute('aria-pressed') === 'false';
    const x = e.detail ? (e.clientX-bounds.left)/bounds.width : .5;
    const y = e.detail ? (e.clientY-bounds.top)/bounds.height : .5;
    zoom.setAttribute('aria-pressed',enlarging);
    if (enlarging) viewport.scrollTo(zoom.clientWidth*x-viewport.clientWidth/2,zoom.clientHeight*y-viewport.clientHeight/2);
    else viewport.scrollTo(0,0);
  });
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if(e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });

  const copy = $('#copy');
  let resetCopy;
  copy.addEventListener('click', async () => {
    const code = $('#bibtex code');
    let done = false;
    try {
      await navigator.clipboard.writeText(code.textContent);
      done = true;
    } catch {
      const text = document.createRange();
      text.selectNodeContents(code);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(text);
      done = document.execCommand('copy');
      if (done) selection.removeAllRanges();
    }
    clearTimeout(resetCopy);
    copy.querySelector('span').textContent = done ? 'Copied' : 'Select & copy';
    if (done) copy.querySelector('use').setAttribute('href','#icon-check');
    resetCopy = setTimeout(() => {
      copy.querySelector('span').textContent = 'Copy BibTeX';
      copy.querySelector('use').setAttribute('href','#icon-copy');
    },2000);
  });
})();
