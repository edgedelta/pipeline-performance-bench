// "Book a demo" for every page: a button in each .signal-nav that opens a form.
// The form posts to the edgedelta.com lead endpoint (it allows *.edgedelta.com
// origins), which alerts Slack, records the lead in Segment and Resend, and
// hands qualified leads to the CRM. Loaded by theme.js.
(() => {
  const ENDPOINT = 'https://edgedelta.com/api/leads';
  const FIELDS = [
    { name: 'firstName', label: 'First name', autocomplete: 'given-name', required: true },
    { name: 'lastName', label: 'Last name', autocomplete: 'family-name', required: true },
    { name: 'email', label: 'Work email', type: 'email', autocomplete: 'email', required: true },
    { name: 'company', label: 'Company', autocomplete: 'organization', required: true },
    { name: 'jobTitle', label: 'Job title', autocomplete: 'organization-title' },
  ];

  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };

  let dialog;
  const build = () => {
    const inputs = FIELDS.map((f) =>
      el('label', { className: 'demo-field' }, f.label + (f.required ? '' : ' (optional)'),
        el('input', { name: f.name, type: f.type || 'text', autocomplete: f.autocomplete, required: !!f.required, maxLength: 200 })));
    const message = el('label', { className: 'demo-field demo-wide' }, 'What would you like to see? (optional)',
      el('textarea', { name: 'message', rows: 3, maxLength: 4000 }));
    // Honeypot: hidden from people, filled by bots; the endpoint drops those.
    const trap = el('input', { name: 'website', tabIndex: -1, autocomplete: 'off', className: 'demo-trap' });
    trap.setAttribute('aria-hidden', 'true');
    const error = el('p', { className: 'demo-error', role: 'alert' });
    const submit = el('button', { type: 'submit', className: 'demo-submit' }, 'Request a demo');
    const close = el('button', { type: 'button', className: 'demo-close', ariaLabel: 'Close' }, '×');
    close.addEventListener('click', () => dialog.close());

    const form = el('form', { className: 'demo-form', noValidate: false },
      el('div', { className: 'demo-grid' }, ...inputs, message), trap, error, submit);
    const lede = el('p', { className: 'demo-lede' }, 'See how Edge Delta runs on your own telemetry. Tell us a little about your team and we will set up a time.');
    const done = el('div', { className: 'demo-done', hidden: true },
      el('h2', {}, 'Thanks, we will be in touch.'),
      el('p', {}, 'Someone from Edge Delta will email you to set up a time.'));

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      error.textContent = '';
      form.querySelectorAll('[aria-invalid]').forEach((i) => i.removeAttribute('aria-invalid'));
      const body = Object.fromEntries(new FormData(form).entries());
      body.kind = 'demo';
      body.source = location.host + location.pathname;
      body.asset = 'Pipeline Performance Benchmarks';
      submit.disabled = true;
      submit.textContent = 'Sending…';
      try {
        const res = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          (data.fields || []).forEach((name) => form.elements[name]?.setAttribute('aria-invalid', 'true'));
          error.textContent = data.error || 'Something went wrong. Please email hello@edgedelta.com.';
          return;
        }
        form.hidden = true;
        lede.hidden = true;
        done.hidden = false;
      } catch (e) {
        error.textContent = 'Could not reach Edge Delta. Please email hello@edgedelta.com.';
      } finally {
        submit.disabled = false;
        submit.textContent = 'Request a demo';
      }
    });

    dialog = el('dialog', { className: 'demo-dialog', ariaLabel: 'Book a demo' }, close,
      el('h2', {}, 'Book a demo'),
      lede, form, done);
    dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
    document.body.appendChild(dialog);
  };

  const open = () => {
    if (!dialog) build();
    dialog.showModal();
    dialog.querySelector('input')?.focus();
  };

  const attach = (nav) => {
    if (nav.querySelector('.demo-open')) return;
    const button = el('button', { type: 'button', className: 'demo-open' }, 'Book a demo');
    button.addEventListener('click', open);
    nav.appendChild(button);
  };
  const scan = () => document.querySelectorAll('.signal-nav').forEach(attach);
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scan); else scan();
  if (new URLSearchParams(location.search).get('demo') === '1') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', open); else open();
  }
})();
