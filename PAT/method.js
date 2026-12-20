(() => {
  const root = document.querySelector('[data-method]');
  if (!root) return;

  const tabs = [...root.querySelectorAll('[role="tab"]')];
  const activate = active => {
    for (const tab of tabs) {
      const selected = tab === active;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !selected;
    }
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activate(tab));
    tab.addEventListener('keydown', e => {
      const next = {
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        Home: 0, End: tabs.length - 1
      }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      activate(tabs[next]);
      tabs[next].focus();
    });
  });

  // A single illustrative row. The first two keys belong to the user and bot.
  const [before, after] = root.querySelectorAll('.pm-heat tbody tr');
  const weights = Array.from(before.querySelectorAll('td'), cell => Number(cell.textContent));
  const slider = root.querySelector('#pm-alpha');
  const display = root.querySelector('.pm-adjust output');
  function paint(row, values) {
    row.querySelectorAll('td').forEach((cell, i) => {
      const v = values[i];
      const strength = Math.min(v * 1.75, 1);
      cell.style.backgroundColor = 'rgba(157, 60, 4, ' + strength + ')';
      cell.style.color = strength >= 0.75 ? 'white' : '#29190e';
      cell.textContent = v.toFixed(2);
    });
  }
  function steer() {
    // Log scale covers both small steering coefficients and the unsteered case.
    const alpha = Number((10 ** slider.valueAsNumber).toPrecision(2));
    const adjusted = weights.map((w, i) => (i < 2 ? w : w * alpha));
    const total = adjusted.reduce((sum, w) => sum + w, 0);
    paint(after, adjusted.map(w => w / total));
    display.value = 'α = ' + alpha;
    slider.setAttribute('aria-valuetext', String(alpha));
  }
  slider.addEventListener('input', steer);
  paint(before, weights);
  steer();
})();
