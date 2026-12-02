// One light/dark switch for every page. Load it in <head> so the saved theme
// applies before first paint; it adds the switch to each page's .signal-nav.
(() => {
  const KEY = 'bench-theme';
  const root = document.documentElement;
  const saved = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  root.dataset.theme = saved() === 'light' ? 'light' : 'dark';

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
      document.querySelectorAll('.theme-toggle').forEach(label);
      document.dispatchEvent(new CustomEvent('themechange', { detail: root.dataset.theme }));
    });
    nav.appendChild(button);
  };
  // The logs page renders its nav with React after load, so keep watching.
  const scan = () => document.querySelectorAll('.signal-nav').forEach(attach);
  new MutationObserver(scan).observe(root, { childList: true, subtree: true });
  scan();
})();
