'use strict';

const $ = (s) => document.querySelector(s);
const mode = document.body.dataset.mode;
const root = $('#workspace2');

let data;
let active = 'overview';
let timer;
let flash = 0;
let flipped = false;

const request = (url, body) => VEM.request('/api/academy' + url, body);

function node(tag, text, cls) {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  if (cls) n.className = cls;
  return n;
}

function add(p, ...children) {
  p.append(...children);
  return p;
}

function button(text, fn, secondary = false) {
  const b = node('button', text, secondary ? 'secondary2' : 'action');
  b.type = 'button';
  b.onclick = async () => {
    if (b.disabled) return;
    b.disabled = true;
    try {
      await fn();
    } catch (e) {
      notice(e.message);
    } finally {
      b.disabled = false;
    }
  };
  return b;
}

function link(text, url) {
  const a = node('a', text, 'secondary2');
  a.href = url;
  return a;
}

function notice(s) {
  const el = $('#status2');
  el.textContent = s;
  el.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => (el.hidden = true), 4500);
}

function panel(title, desc) {
  const p = node('article', undefined, 'panel2');
  add(p, node('h2', title));
  if (desc) add(p, node('p', desc, 'muted2'));
  root.append(p);
  return p;
}

function field(label, value = '', type = 'text', opts = []) {
  const l = node('label', label);
  let i;
  if (type === 'textarea') {
    i = node('textarea');
  } else if (type === 'select') {
    i = node('select');
    for (const [v, t] of opts) {
      const o = node('option', t);
      o.value = v;
      i.append(o);
    }
  } else {
    i = node('input');
    i.type = type;
  }
  i.value = value ?? '';
  l.append(i);
  return [l, i];
}

function inputs(parent, defs) {
  const f = node('div', undefined, 'fields2');
  const values = {};
  for (const [k, l, v, t, o] of defs) {
    const [w, i] = field(l, v, t, o);
    values[k] = i;
    f.append(w);
  }
  parent.append(f);
  return values;
}

function vals(o) {
  return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.value]));
}

function row(...v) {
  return add(node('div', undefined, 'actions'), ...v);
}

function table(head, rows) {
  const wrap = node('div', undefined, 'table2');
  const t = node('table');
  const th = node('thead');
  const tr = node('tr');
  for (const h of head) tr.append(node('th', h));
  th.append(tr);
  t.append(th);

  const body = node('tbody');
  for (const r of rows) {
    const line = node('tr');
    for (const value of r) {
      const td = node('td');
      if (value instanceof Node) td.append(value);
      else td.textContent = value ?? '—';
      line.append(td);
    }
    body.append(line);
  }
  t.append(body);
  return add(wrap, t);
}

function metric(t, v) {
  return add(
    node('article', undefined, 'tile2'),
    node('div', t, 'muted2'),
    node('strong', String(v), 'metric')
  );
}

function print(p, content) {
  const sheet = node('section', undefined, 'print-sheet');
  sheet.append(content.cloneNode(true));
  document.body.append(sheet);
  document.documentElement.classList.add('print-focus');
  window.print();
  sheet.remove();
  document.documentElement.classList.remove('print-focus');
}

function download(name, text, type = 'text/plain') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function refresh() {
  data = await request('/' + mode);
  $('#identity').textContent = `${data.settings.title} · ${data.settings.school} · ${VEM.me.name} · ${mode === 'admin' ? 'Guru' : VEM.me.major}`;
  render();
}

async function save(path, b, message = 'Data tersimpan.') {
  await request(path, b);
  notice(message);
  await refresh();
}

function theme() {
  const v = document.documentElement.classList.toggle('dark2');
  try {
    localStorage.setItem('academy-theme', v ? 'dark' : 'light');
  } catch {}
}

try {
  document.documentElement.classList.toggle(
    'dark2',
    localStorage.getItem('academy-theme') === 'dark'
  );
  document.documentElement.classList.toggle(
    'motionless',
    localStorage.getItem('academy-motion') === 'off'
  );
} catch {}

$('#theme').onclick = theme;
$('#motion').onclick = () => {
  const v = document.documentElement.classList.toggle('motionless');
  try {
    localStorage.setItem('academy-motion', v ? 'off' : 'on');
  } catch {}
};
$('#full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    notice('Mode layar penuh tidak tersedia.');
  }
};
$('#logout2').onclick = () => VEM.logout();

const studentMenu = [
  ['overview', '◈', 'Perjalanan belajar'],
  ['materials', '▤', 'Materi & pengumuman'],
  ['builders', '▧', 'CV & Letter Builder'],
  ['vocab', 'Aa', 'Kamus & flashcards'],
  ['interview', '◉', 'Simulasi wawancara'],
  ['practice', '↕', 'Latihan struktur'],
  ['tests', '✓', 'Pre / Post-test'],
  ['portfolio', '▣', 'Portofolio & catatan'],
  ['certificate', '✦', 'Sertifikat'],
  ['profile', '◎', 'Profil & masukan'],
];

const adminMenu = [
  ['overview', '◈', 'Analitik pembelajaran'],
  ['classes', '▣', 'Kelas & siswa'],
  ['material', '▤', 'Manajemen materi'],
  ['coreLessons', '▤', 'Editor materi utama'],
  ['coreQuiz', '✓', 'Bank kuis utama'],
  ['bank', '✓', 'Bank pre/post-test'],
  ['certAdmin', '✦', 'Certificate Studio'],
  ['ownerProfile', '◎', 'Akun pengelola'],
  ['announcement', '◉', 'Pengumuman'],
  ['reports', '▧', 'Laporan & backup'],
  ['settings', '⚙', 'Pengaturan'],
  ['audit', '◷', 'Riwayat aktivitas'],
];

function render() {
  root.replaceChildren();
  const nav = $('#nav2');
  nav.replaceChildren();
  for (const [id, ic, t] of mode === 'admin' ? adminMenu : studentMenu) {
    const b = button(
      ic + '  ' + t,
      () => {
        active = id;
        render();
      },
      true
    );
    if (active === id) b.setAttribute('aria-current', 'page');
    nav.append(b);
  }
  const handlers =
    mode === 'admin'
      ? {
          overview: adminOverview,
          classes,
          material: () => content('material'),
          coreLessons: coreLessons,
          coreQuiz: coreQuizEditor,
          certAdmin: certificateAdmin,
          ownerProfile: ownerProfile,
          bank: bankEditor,
          announcement: () => content('announcement'),
          reports,
          settings,
          audit: activity,
        }
      : {
          overview: studentOverview,
          materials,
          builders,
          vocab,
          interview
