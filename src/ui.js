// Απόδοση των στοιχείων της διεπαφής. Ό,τι έρχεται από το API μπαίνει
// ως textContent, ποτέ ως HTML.

export const $ = (id) => document.getElementById(id);

function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  Object.assign(node, props);
  for (const c of children) node.append(c);
  return node;
}

/**
 * Οι αγαπημένες πόλεις ως «chips». Σε λειτουργία επεξεργασίας κάθε chip
 * αποκτά κουμπιά για μετακίνηση και αφαίρεση.
 */
export function renderFavorites(list, { currentKey, keyOf, editing, onPick, onRemove, onMove, onToggleEdit, onReset }) {
  const nav = $('presets');
  nav.classList.toggle('editing', editing);

  const chips = list.map((city, i) => {
    const active = keyOf(city) === currentKey;
    if (!editing) {
      const b = el('button', { type: 'button', className: 'chip', textContent: city.name, title: city.country || '' });
      b.setAttribute('aria-pressed', String(active));
      b.addEventListener('click', () => onPick(city));
      return b;
    }
    const mini = (label, text, fn, disabled = false) => {
      const b = el('button', { type: 'button', className: 'mini', textContent: text, disabled });
      b.setAttribute('aria-label', `${label}: ${city.name}`);
      b.addEventListener('click', fn);
      return b;
    };
    return el('span', { className: 'chip chip-edit' }, [
      mini('Μετακίνηση αριστερά', '‹', () => onMove(i, -1), i === 0),
      el('span', { className: 'chip-name', textContent: city.name }),
      mini('Μετακίνηση δεξιά', '›', () => onMove(i, 1), i === list.length - 1),
      mini('Αφαίρεση', '×', () => onRemove(city)),
    ]);
  });

  const tools = [];
  if (!list.length && !editing) {
    tools.push(el('span', { className: 'hint', textContent: 'Πρόσθεσε πόλεις με το ☆ δίπλα στο όνομα της πόλης' }));
  }
  const edit = el('button', { type: 'button', className: 'chip chip-tool', textContent: editing ? 'Τέλος' : 'Επεξεργασία' });
  edit.setAttribute('aria-pressed', String(editing));
  edit.addEventListener('click', onToggleEdit);
  if (list.length || editing) tools.push(edit);
  if (editing) {
    const reset = el('button', { type: 'button', className: 'chip chip-tool', textContent: 'Επαναφορά προεπιλογών' });
    reset.addEventListener('click', onReset);
    tools.push(reset);
  }

  nav.replaceChildren(...chips, ...tools);
}

export function setFavButton({ visible, active, full }) {
  const b = $('fav');
  b.hidden = !visible;
  b.setAttribute('aria-pressed', String(active));
  b.disabled = !active && full;
  b.textContent = active ? '★' : '☆';
  const label = active ? 'Αφαίρεση από τις αγαπημένες' : full ? 'Η λίστα είναι γεμάτη' : 'Προσθήκη στις αγαπημένες';
  b.title = label;
  b.setAttribute('aria-label', label);
}

/** format: συνάρτηση (type, value) → κείμενο στις μονάδες του χρήστη */
export function renderMapping(explain, format) {
  $('mapping').replaceChildren(
    ...explain.map((row) =>
      el('li', {}, [
        el('span', { className: 'k', textContent: row.label }),
        el('span', { className: 'v', textContent: row.measure ? format(...row.measure) : row.value }),
        el('span', { className: 'e', textContent: row.effect }),
      ]),
    ),
  );
}

export function renderCity(name, meta) {
  $('cityName').textContent = name;
  $('cityMeta').textContent = meta;
}

export function setStatus(text) {
  $('status').textContent = text || '';
}

export function setPlaying(on) {
  const b = $('play');
  b.setAttribute('aria-pressed', String(on));
  $('playLabel').textContent = on ? 'Παύση' : 'Άκου την πόλη';
}

/** Αναζήτηση με καθυστέρηση, λίστα αποτελεσμάτων και πλοήγηση με πλήκτρα. */
export function setupSearch(search, onPick) {
  const input = $('q');
  const list = $('results');
  let items = [];
  let active = -1;
  let timer;
  let token = 0;

  const close = () => {
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    active = -1;
  };

  const highlight = () => {
    [...list.children].forEach((li, i) => li.setAttribute('aria-selected', String(i === active)));
  };

  const choose = (i) => {
    const city = items[i];
    if (!city) return;
    close();
    input.value = '';
    input.blur();
    onPick(city);
  };

  const show = (results) => {
    items = results;
    active = results.length ? 0 : -1;
    if (!results.length) {
      list.replaceChildren(el('li', { className: 'empty', textContent: 'Δεν βρέθηκε πόλη' }));
    } else {
      list.replaceChildren(
        ...results.map((c, i) => {
          const sub = [c.region, c.country].filter(Boolean).join(', ');
          const li = el('li', { role: 'option' }, [c.name, el('small', { textContent: sub })]);
          li.addEventListener('mousedown', (e) => {
            e.preventDefault();
            choose(i);
          });
          return li;
        }),
      );
    }
    highlight();
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  };

  input.addEventListener('input', () => {
    clearTimeout(timer);
    const q = input.value.trim();
    if (q.length < 2) return close();
    timer = setTimeout(async () => {
      const mine = ++token;
      try {
        const results = await search(q);
        if (mine === token) show(results);
      } catch {
        if (mine === token) show([]);
      }
    }, 300);
  });

  input.addEventListener('keydown', (e) => {
    if (list.hidden) return;
    if (e.key === 'ArrowDown') { active = Math.min(items.length - 1, active + 1); highlight(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { active = Math.max(0, active - 1); highlight(); e.preventDefault(); }
    else if (e.key === 'Escape') close();
  });

  $('search').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!list.hidden && active >= 0) choose(active);
  });

  input.addEventListener('blur', () => setTimeout(close, 120));
}

/** Επιλογείς μονάδων: μια ομάδα κουμπιών ανά μέγεθος. */
export function renderUnitPicker(options, units, onChange) {
  const box = $('unitPicker');
  box.replaceChildren(
    ...Object.entries(options).map(([type, group]) => {
      const fs = el('fieldset', { className: 'seg' }, [el('legend', { textContent: group.label })]);
      const row = el('div', { className: 'seg-row' });
      for (const opt of group.options) {
        const id = `u-${type}-${opt.id}`;
        const input = el('input', { type: 'radio', name: `u-${type}`, id, value: opt.id, checked: units[type] === opt.id });
        input.addEventListener('change', () => onChange(type, opt.id));
        const label = el('label', { htmlFor: id, textContent: opt.label });
        row.append(input, label);
      }
      fs.append(row);
      return fs;
    }),
  );
}
