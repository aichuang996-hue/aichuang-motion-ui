// The hosted pages share the same native download link and copy the same HTML.
// Never serialize the running DOM. It contains live canvas state and user input.
function createSourceTools() {
  const svg = path => '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" ' +
    'stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' + path + '</svg>';
  const icons = {
    copy: svg('<rect x="8" y="8" width="12.5" height="13" rx="3"/><path d="M15.5 5V4.5a2 2 0 0 0-2-2h-9a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2H5"/>'),
    download: svg('<path d="M12 3v12m-5-5 5 5 5-5M3.5 15.5V18a3 3 0 0 0 3 3h11a3 3 0 0 0 3-3v-2.5"/>'),
    done: svg('<path d="m4 12 5 5L20 6"/>'),
    arrow: svg('<path d="m6 9 6 6 6-6"/>')
  };
  const message = document.createElement('div');
  message.className = 'src-status';
  message.setAttribute('role', 'status');
  message.setAttribute('aria-live', 'polite');
  message.setAttribute('aria-atomic', 'true');
  document.body.append(message);
  let timer;
  function notify(text, error = false) {
    const host = document.querySelector('dialog[open]') || document.body;
    if (message.parentNode !== host) host.append(message);
    message.classList.toggle('is-error', error);
    message.textContent = text;
    message.classList.add('is-visible');
    clearTimeout(timer);
    timer = setTimeout(() => message.classList.remove('is-visible'), error ? 4500 : 2350);
  }

  // Keep only a few recent sources. A failed fetch never poisons a later retry.
  const recent = new Map();
  function load(item) {
    if (recent.has(item.url)) return recent.get(item.url);
    const request = (async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 18000);
      try {
        const response = await fetch(item.url, {signal: controller.signal, mode: 'same-origin'});
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const html = await response.text();
        const title = html.match(/<title>([^<]*)<\/title>/i)?.[1] || '';
        if (!/^\s*<!doctype html>/i.test(html) || !title.includes(item.name) ||
            !html.includes('AI闯') || !html.includes(item.signature) ||
            !/<\/html>\s*$/i.test(html) || /<dialog\b[^>]*\bid=["']theater["']/i.test(html)) {
          throw new Error('Unexpected component document');
        }
        return html;
      } finally {
        clearTimeout(timeout);
      }
    })();
    recent.set(item.url, request);
    if (recent.size > 4) recent.delete(recent.keys().next().value);
    request.catch(() => { if (recent.get(item.url) === request) recent.delete(item.url); });
    return request;
  }

  function textBox(code) {
    const field = document.createElement('textarea');
    field.readOnly = true;
    field.spellcheck = false;
    field.wrap = 'off';
    field.setAttribute('aria-label', '完整 HTML 源码');
    field.value = code;
    return field;
  }
  function select(field) {
    field.focus({preventScroll: true});
    field.select();
    field.setSelectionRange(0, field.value.length);
  }
  function legacyCopy(code) {
    const previous = document.activeElement;
    const field = textBox(code);
    field.className = 'src-buffer';
    (document.querySelector('dialog[open]') || document.body).append(field);
    try {
      select(field);
      return document.execCommand('copy') === true;
    } catch {
      return false;
    } finally {
      field.remove();
      previous?.focus({preventScroll: true});
    }
  }
  function manualCopy(item, code) {
    const box = document.createElement('dialog');
    box.className = 'src-manual';
    box.setAttribute('aria-label', '手动复制 ' + item.name);
    const field = textBox(code);
    box.innerHTML = '<h2></h2><p>浏览器未允许自动复制。长按选中的代码，或按 Ctrl / ⌘ + C 复制。</p>' +
      '<footer><button type="button">全选代码</button><button type="button">完成</button></footer>';
    box.querySelector('h2').textContent = item.file;
    box.querySelector('footer').before(field);
    const [again, close] = box.querySelectorAll('button');
    again.onclick = () => select(field);
    close.onclick = () => box.close();
    box.onclose = () => box.remove();
    box.addEventListener('keydown', event => event.stopPropagation());
    document.body.append(box);
    box.showModal();
    select(field);
  }
  async function copy(item) {
    // Start Clipboard.write inside the original tap. Safari may revoke the
    // gesture before an awaited network request completes.
    const code = load(item);
    try {
      if (navigator.clipboard?.write && typeof ClipboardItem !== 'undefined') {
        const blob = code.then(text => new Blob([text], {type: 'text/plain'}));
        blob.catch(() => {}); // A denied permission may reject before the fetch.
        await navigator.clipboard.write([new ClipboardItem({'text/plain': blob})]);
        return true;
      }
    } catch { /* Older WebKit and restricted WebViews can still use the fallbacks. */ }
    const text = await code;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch { /* Try the selection-based clipboard. */ }
    if (legacyCopy(text)) return true;
    manualCopy(item, text);
    return false;
  }

  function pair(first, variant = '') {
    const group = document.createElement('div');
    group.className = ('src-actions ' + variant).trim();
    group.setAttribute('role', 'group');
    group.innerHTML = '<button class="src-action src-copy" type="button">' + icons.copy +
      '<span>复制代码</span></button><a class="src-action src-download">' + icons.download +
      '<span>下载源码</span></a>';
    const button = group.querySelector('button');
    const link = group.querySelector('a');
    let current, reset, revision = 0;
    function state(which = '') {
      clearTimeout(reset);
      button.dataset.state = which;
      button.setAttribute('aria-busy', String(which === 'busy'));
      button.innerHTML = (which === 'done' ? icons.done : icons.copy) +
        '<span>' + (which === 'busy' ? '读取中' : which === 'done' ? '已复制' : '复制代码') + '</span>';
    }
    function set(item) {
      if (current === item) return;
      revision++;
      current = item;
      group.dataset.file = item.file;
      group.setAttribute('aria-label', item.name + ' 源码');
      link.href = item.url;
      link.download = item.file;
      for (const [el, verb] of [[button, '复制代码'], [link, '下载源码']]) {
        el.title = verb + ' · ' + item.file;
        el.setAttribute('aria-label', verb + ' · ' + item.name);
      }
      state();
    }
    button.onclick = async () => {
      if (button.dataset.state === 'busy') return;
      const item = current, started = revision;
      state('busy');
      try {
        const ok = await copy(item);
        if (ok) notify('已复制「' + item.name + '」完整 HTML');
        if (started !== revision) return;
        state(ok ? 'done' : '');
        if (ok) reset = setTimeout(() => state(), 1800);
      } catch {
        if (started === revision) state();
        notify('未能读取「' + item.name + '」，请重试或直接下载源码', true);
      }
    };
    // A real same-origin link preserves native downloads and long-press menus.
    link.onclick = () => notify('下载文件 · ' + current.file);
    set(first);
    return {node: group, set};
  }
  return {pair, arrow: icons.arrow};
}
