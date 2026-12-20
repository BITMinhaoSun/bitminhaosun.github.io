(() => {
  const root = document.querySelector('.pat-results');
  if (!root) return;

  const controls = root.querySelector('.res-models');
  const chart = root.querySelector('.res-plot');
  const table = root.querySelector('.res-msc');
  const metrics = Array.from(table.tHead.rows[0].cells).slice(2);
  const difference = (a, b) => {
    const change = Number(b) - Number(a);
    const delta = document.createElement('em');
    delta.textContent = (change < 0 ? '−' : '+') + Math.abs(change).toFixed(2);
    if (change < 0) delta.className = 'res-negative';
    return delta;
  };

  // Table 1 is the single source for all five comparisons.
  function compare(model) {
    const baseline = table.querySelector(`[data-baseline="${model}"]`).cells;
    const pat = table.querySelector(`[data-pat="${model}"]`).cells;
    const label = baseline[0].firstChild.textContent;
    root.querySelector('[data-reference]').textContent = label;
    controls.querySelectorAll('button').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.model === model));
    });

    const plots = metrics.map((header, index) => {
      const scores = [baseline[index + 2].textContent, pat[index + 2].textContent];
      // Keep one common axis for overlap metrics, with a separate 1–5 G-Eval axis.
      const rating = header.textContent === 'G-Eval';
      const [min, max] = rating ? [1, 5] : [0, 25];
      const plot = document.createElement('div');
      plot.className = 'res-metric' + (rating ? ' res-score' : '');
      plot.setAttribute('role', 'img');
      plot.setAttribute('aria-label', `${header.textContent}, ${pat[1].textContent}. ${label} ${scores[0]}, PAT ${scores[1]}.`);
      const graph = document.createElement('div');
      graph.className = 'res-bars';
      graph.dataset.min = min;
      graph.dataset.max = max;
      for (const score of scores) {
        const bar = document.createElement('b');
        bar.style.setProperty('--value', (Number(score) - min) / (max - min));
        const number = document.createElement('span');
        number.textContent = score;
        bar.append(number);
        graph.append(bar);
      }
      const name = document.createElement('span');
      name.textContent = header.textContent;
      plot.append(graph, name, difference(...scores));
      return plot;
    });
    chart.replaceChildren(...plots);
  }

  compare('qwen');
  controls.hidden = false;
  root.querySelector('.res-main').hidden = false;
  controls.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button && button.getAttribute('aria-pressed') !== 'true') compare(button.dataset.model);
  });

  for (const row of root.querySelectorAll('.res-ratings > div')) {
    const scores = Array.from(row.querySelectorAll('b'), bar => {
      bar.style.setProperty('--value', Number(bar.textContent) / 5);
      return bar.textContent;
    });
    row.append(difference(...scores));
    row.setAttribute('role', 'img');
    row.setAttribute('aria-label', `${row.firstElementChild.textContent}. PALACE ${scores[0]}, PAT ${scores[1]}.`);
  }
})();
