// Shared by every page; load it in <head>.
// - One light/dark switch: the saved theme applies before first paint, and the
//   switch is added to each page's .signal-nav. Clicking it saves the choice and
//   writes ?theme= to the URL. Opening a ?theme=light|dark link shows that theme
//   without changing the reader's saved preference.
// - benchQuery.set() keeps the address bar in step with what a page shows, so
//   the URL can be copied and shared. It only touches the keys it is given.
(() => {
  // Load the "Book a demo" button and form with the same cache-busting version.
  const self = document.currentScript;
  if (self) {
    const demo = document.createElement('script');
    demo.src = self.src.replace(/theme\.js(\?|$)/, 'demo.js$1');
    demo.defer = true;
    document.head.appendChild(demo);
  }

  const KEY = 'bench-theme';
  const root = document.documentElement;
  const params = () => new URLSearchParams(location.search);
  const saved = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  const linked = params().get('theme');
  root.dataset.theme = (linked === 'light' || linked === 'dark' ? linked : saved()) === 'light' ? 'light' : 'dark';

  const benchQuery = {
    get: (key) => params().get(key),
    // Set each key, or remove it when the value is null, undefined or ''.
    set(values) {
      const q = params();
      for (const [key, value] of Object.entries(values)) {
        if (value === null || value === undefined || value === '') q.delete(key); else q.set(key, String(value));
      }
      const search = q.toString();
      history.replaceState(history.state, '', location.pathname + (search ? '?' + search : '') + location.hash);
    },
  };
  window.benchQuery = benchQuery;

  const label = (button) => {
    const light = root.dataset.theme === 'light';
    button.textContent = light ? '☾ Dark' : '☀ Light';
    button.setAttribute('aria-label', `Switch to ${light ? 'dark' : 'light'} theme`);
  };
  const attach = (nav) => {
    if (nav.querySelector('.theme-toggle')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'theme-toggle';
    label(button);
    button.addEventListener('click', () => {
      root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
      try { localStorage.setItem(KEY, root.dataset.theme); } catch (e) { /* private mode */ }
      // Like every other control, the switch writes the URL, so the link shows this theme.
      benchQuery.set({ theme: root.dataset.theme });
      scan();
      document.querySelectorAll('.theme-toggle').forEach(label);
      document.dispatchEvent(new CustomEvent('themechange', { detail: root.dataset.theme }));
    });
    nav.appendChild(button);
  };
  // The logs page renders its nav with React after load, so keep watching.
  // A linked theme follows the reader through the nav.
  const carryTheme = (nav) => {
    const theme = params().get('theme');
    nav.querySelectorAll('a[href]').forEach((a) => {
      // Resolve against document.baseURI: the logs page sets <base href="../">.
      const url = new URL(a.getAttribute('href'), document.baseURI);
      if (theme) url.searchParams.set('theme', theme); else url.searchParams.delete('theme');
      a.href = url.pathname + url.search;
    });
  };
  const scan = () => document.querySelectorAll('.signal-nav').forEach((nav) => { attach(nav); carryTheme(nav); });
  new MutationObserver(scan).observe(root, { childList: true, subtree: true });
  scan();
})();
