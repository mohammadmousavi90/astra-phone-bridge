// English lives in the HTML. Load this script before the body, then defer
// the language catalog so its download can overlap HTML parsing.
(() => {
  const root = document.documentElement;
  const preference = 'astra.phoneBridge.language';
  const linkLanguage = () => new URL(location.href).searchParams.get('lang');
  function preferred() {
    const explicit = linkLanguage();
    if (explicit === 'fa' || explicit === 'en') return explicit;
    try {
      return localStorage.getItem(preference) === 'fa' ? 'fa' : 'en';
    } catch {
      return 'en';
    }
  }

  if (preferred() === 'fa') root.classList.add('translating');

  document.addEventListener('DOMContentLoaded', () => {
    try {
      if (!window.astraFa) return;
      const button = document.querySelector('.language');
      const release = document.querySelector('.android strong')?.textContent;
      const build = release?.match(/\((\d+)\)/)?.[1];
      const changes = [];

      // Keep markup and destinations in HTML. Numeric slots refer to the
      // original inline elements in order, even when Persian reorders them.
      function message(key) {
        const value = window.astraFa[key];
        if (!value) throw new Error('Missing translation: ' + key);
        return value.replaceAll('{version}', release).replaceAll('{build}', build);
      }
      for (const element of document.querySelectorAll('[data-i18n]')) {
        const text = message(element.dataset.i18n);
        if (element.matches('a, .chapter h2')) {
          // Change just the label, leaving icon SVGs, numbering and badges intact.
          const label = [...element.childNodes].find(n => n.nodeType === 3 && n.data.trim());
          const en = label.data;
          changes.push(fa => { label.data = fa ? en.replace(en.trim(), text) : en; });
          continue;
        }
        const original = [...element.childNodes];
        const translated = [];
        let offset = 0;
        for (const slot of text.matchAll(/\{(\d+)(?::([^}]+))?\}/g)) {
          translated.push(text.slice(offset, slot.index));
          const child = element.children[slot[1]].cloneNode(true);
          if (slot[2]) child.textContent = slot[2];
          else if (child.textContent) {
            child.dir = 'ltr';
            child.lang = 'en';
            if (child.matches('strong') && child.textContent.length <= 18) {
              child.classList.add('short-label');
            }
          }
          translated.push(child);
          offset = slot.index + slot[0].length;
        }
        translated.push(text.slice(offset));
        changes.push(fa => element.replaceChildren(...(fa ? translated : original)));
      }
      for (const attr of ['alt', 'aria-label', 'content']) {
        const key = 'data-i18n-' + attr;
        for (const element of document.querySelectorAll('[' + key + ']')) {
          const en = element.getAttribute(attr);
          const fa = message(element.getAttribute(key));
          changes.push(active => element.setAttribute(attr, active ? fa : en));
        }
      }

      function render(lang) {
        const fa = lang === 'fa';
        root.lang = fa ? 'fa' : 'en';
        root.dir = fa ? 'rtl' : 'ltr';
        for (const change of changes) change(fa);
        button.lang = fa ? 'en' : 'fa';
        button.dir = fa ? 'ltr' : 'rtl';
        button.querySelector('span').textContent = fa ? 'English' : 'فارسی';
        button.setAttribute('aria-label', fa ? 'Switch to English' : 'تغییر زبان به فارسی');
        button.hidden = false;
      }

      // If storage is disabled, carry the choice on internal page links only.
      function carryLanguage(lang) {
        for (const a of document.querySelectorAll('a[href]')) {
          if (a.origin !== location.origin || a.hasAttribute('download') ||
              a.getAttribute('href').startsWith('#') || a.closest('.shot, .example')) continue;
          const link = new URL(a.href);
          link.searchParams.set('lang', lang);
          a.href = link.href;
        }
      }
      render(preferred());
      if (linkLanguage()) carryLanguage(root.lang);
      button.addEventListener('click', () => {
        const lang = button.lang;
        render(lang);
        let useQuery = Boolean(linkLanguage());
        try {
          localStorage.setItem(preference, lang);
        } catch {
          useQuery = true;
        }
        if (useQuery) {
          const current = new URL(location.href);
          current.searchParams.set('lang', lang);
          history.replaceState(history.state, '', current);
          carryLanguage(lang);
        }
        const target = document.querySelector(':target');
        if (target) document.fonts.ready.then(() => target.scrollIntoView());
      });
      window.addEventListener('pageshow', event => {
        if (event.persisted && preferred() !== root.lang) render(preferred());
      });
    } finally {
      root.classList.remove('translating');
    }
  });
})();
