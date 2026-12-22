'use strict';

const $ = (s) => document.querySelector(s); const $$ = (s) => [...document.querySelectorAll(s)];

const majors = {
  TKJ: {
    name: 'Rizky Pratama',
    field: 'Computer and Network Engineering',
    summary:
      'Motivated Grade XI student seeking an internship in IT support. Interested in computer networking and eager to develop practical troubleshooting skills.',
    skills: [
      'Basic LAN configuration and IP addressing',
      'Network cable installation and testing',
      'Basic hardware and software troubleshooting',
      'Teamwork and technical documentation',
    ],
    project:
      'Configured a small local area network in a school lab and tested connectivity between computers.',
    vocab: [
      ['Network configuration', 'Konfigurasi jaringan'],
      ['Troubleshooting', 'Pemecahan masalah'],
      ['Configured a local area network', 'Mengonfigurasi jaringan lokal'],
      ['Installed and tested network cables', 'Memasang dan menguji kabel jaringan'],
      ['Diagnosed basic computer problems', 'Mendiagnosis masalah komputer dasar'],
    ],
    company: 'IT Support Company',
    work: 'basic network configuration, cable testing, and computer troubleshooting',
    interest: 'IT support and computer networking',
  },
  TSM: {
    name: 'Nabila Putri',
    field: 'Motorcycle Engineering',
    summary:
      'Dedicated Grade XI student seeking a motorcycle workshop internship. Interested in routine engine maintenance and committed to safe workshop practices.',
    skills: [
      'Basic motorcycle engine maintenance',
      'Basic brake and tire inspection',
      'Use of basic workshop tools',
      'Workshop safety and teamwork',
    ],
    project:
      'Performed a supervised routine motorcycle inspection and documented the condition of tires and brakes.',
    vocab: [
      ['Engine maintenance', 'Perawatan mesin'],
      ['Workshop safety', 'Keselamatan bengkel'],
      ['Inspected brakes and tires', 'Memeriksa rem dan ban'],
      ['Performed routine maintenance', 'Melakukan perawatan rutin'],
      ['Used workshop tools safely', 'Menggunakan alat bengkel dengan aman'],
    ],
    company: 'Motorcycle Service Workshop',
    work: 'basic engine maintenance, brake and tire inspection, and workshop safety',
    interest: 'motorcycle maintenance and repair',
  },
};

let toastTimer;

function toast(text) {
  const el = $('#toast');
  el.textContent = text;
  el.style.display = 'block';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.style.display = 'none'), 2300);
}

async function copy(text, button) {
  let success = false;
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      success = true;
    }
  } catch (e) {}

  if (!success) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.append(ta);
    ta.select();
    try {
      success = document.execCommand('copy');
    } catch (e) {}
    ta.remove();
    button.focus();
  }

  if (success) {
    const original = button.dataset.original || button.textContent;
    button.dataset.original = original;
    button.textContent = 'Tersalin! ✓';
    toast('Frasa berhasil disalin.');
    setTimeout(() => (button.textContent = original), 2000);
  } else {
    toast('Gagal menyalin otomatis. Pilih teks dan salin manual.');
  }
}

function route() {
  let id = location.hash.slice(1);
  if (!['home', 'cv', 'letter', 'quiz', 'templates'].includes(id)) id = 'home';

  $$('.page').forEach((p) => (p.hidden = p.id !== id));$$
('nav a').forEach((a) => {
    if (a.hash === '#' + id) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });

  $('#crumb').textContent = { home: 'Beranda', cv: 'CV Vokasi', letter: 'Application Letter', quiz: 'Kuis Interaktif', templates: 'Download Templates', }[id];    window.scrollTo(0, 0); }  window.addEventListener('hashchange', route); route();  function showCV(key) { const m = majors[key]; $$('[data-major]').forEach((b) =>
    b.setAttribute('aria-pressed', String(b.dataset.major === key))
  );

  $('#cv-example').innerHTML = `<h2>${m.name}</h2><p><b>Grade XI · ${m.field}</b><br>Takalar, South Sulawesi<br>student@example.com \vert{} 08xx-xxxx-xxxx</p><h3>Professional Summary</h3><p>${m.summary}</p><h3>Technical Skills</h3><ul>${m.skills.map((s) => `<li>${s}</li>`).join('')}</ul><h3>Education</h3><p><b>SMKN 5 Takalar</b><br>${m.field} · 2025–present</p><h3>School Project</h3><p>${m.project}</p><h3>Languages</h3><p>Indonesian — Native<br>English — Basic</p>`;

  $('#vocab').replaceChildren();
  m.vocab.forEach(([en, id]) => {
    const tr = document.createElement('tr');
    [en, id].forEach((t) => {
