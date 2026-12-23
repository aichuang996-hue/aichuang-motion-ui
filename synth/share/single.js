// Show source controls on the hosted component page only. Opening a downloaded
// HTML file directly leaves the standalone effect and its controls unchanged.
function installSingleSource(item) {
  // Reusing a saved component on a different website should not add gallery UI.
  if (!location.pathname.includes('/' + encodeURIComponent('单件') + '/')) return;
  const page = new URL(location.href);
  page.hash = '';
  page.search = '';
  const tools = createSourceTools();
  const bar = tools.pair({...item, url: page.href}).node;
  bar.classList.add('src-filebar');
  if (item.signature === '<ag-stage ') {
    document.body.classList.add('src-glass-page');
    document.body.append(bar);
  } else {
    document.querySelector('main').append(bar);
  }
}
