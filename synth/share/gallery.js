function installSourceUI(root) {
  const {pair, arrow} = createSourceTools();
  function entry(group, number, name) {
    const file = two(number) + '-' + name + '.html';
    const url = new URL(root + group + '/' + file, document.baseURI).href;
    const signature = group === '浮光' ? '<ag-stage ' : 'window.SLIDER_DEMO=';
    return {file, name, url, signature};
  }
  const glow = names.map((name, i) => entry('浮光', i + 1, name));
  const slides = clips.map(c => entry('滑块', c.id, c.name));

  // Each row has three sibling controls. Exporting must not start a preview.
  $('catalog').classList.add('src-picker');
  const caption = document.createElement('p');
  caption.className = 'src-caption';
  caption.textContent = '点击名称预览 · 每份 HTML 均可独立运行';
  $('items').before(caption);
  items.forEach((button, i) => {
    const row = document.createElement('div');
    row.className = 'src-row';
    button.classList.add('src-preview');
    button.before(row);
    row.append(button, pair(glow[i], 'src-row-actions').node);
  });

  const dock = document.querySelector('.dock');
  const current = document.createElement('div');
  current.className = 'src-current';
  const choose = document.createElement('button');
  choose.type = 'button';
  choose.className = 'src-target';
  choose.setAttribute('aria-haspopup', 'dialog');
  choose.setAttribute('aria-controls', 'catalog');
  choose.innerHTML = '<span></span>' + arrow;
  const active = pair(glow[3]);
  current.append(choose, active.node);
  dock.append(current);
  const selected = pair(glow[0], 'src-solo-tools');
  const singleBar = document.querySelector('.singleBar');
  const singleWrap = document.createElement('div');
  singleWrap.className = 'src-solo';
  singleBar.before(singleWrap);
  singleWrap.append(singleBar, selected.node);

  // In the three composed views, the last control operated is the target.
  // Hover alone should never change which file the user is about to get.
  const remembered = [3, 12, 3];
  const targets = new Map(ids.map((id, i) => [$(id), i]));
  targets.set($('wakePlayer'), 3);
  targets.set($('hourFormat'), 2);
  targets.set($('presets'), 6);
  function pick(index) {
    const item = glow[index];
    active.set(item);
    choose.querySelector('span').textContent = item.name;
    label(choose, '选择源码 · ' + item.name);
    remembered[mode] = index;
  }
  function trackSource(event) {
    if (mode === 3) return;
    for (const node of event.composedPath()) {
      if (targets.has(node)) {
        pick(targets.get(node));
        break;
      }
    }
  }
  for (const type of ['pointerdown', 'focusin', 'change']) stage.addEventListener(type, trackSource, true);
  choose.onclick = openCatalog;

  const sliderActions = pair(slides[0], 'src-slider-actions');
  document.querySelector('.caption').append(sliderActions.node);
  // Small direct actions on the cards avoid switching away from a preview.
  thumbs.forEach((button, i) => {
    const cell = document.createElement('div');
    cell.className = 'src-tile';
    button.before(cell);
    cell.append(button, pair(slides[i], 'src-quick').node);
  });

  function board() {
    const one = mode === 3;
    dock.classList.toggle('src-composed', !one);
    singleWrap.hidden = !one;
    current.hidden = one;
    if (one) selected.set(glow[single]);
    else pick(remembered[mode]);
  }
  board();
  return {board, current: () => remembered[mode], slider: index => sliderActions.set(slides[index])};
}
