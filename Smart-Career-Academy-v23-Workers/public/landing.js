'use strict';

const $ = (s) => document.querySelector(s);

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

$('#theme')?.addEventListener('click', () => {
  const v = document.documentElement.classList.toggle('dark2');
  try {
    localStorage.setItem('academy-theme', v ? 'dark' : 'light');
  } catch {}
});

$('#motion')?.addEventListener('click', () => {
  const v = document.documentElement.classList.toggle('motionless');
  try {
    localStorage.setItem('academy-motion', v ? 'off' : 'on');
  } catch {}
});

$('#fullscreen')?.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    alert('Mode layar penuh tidak tersedia di browser ini.');
  }
});

$('#demo-form')?.addEventListener('submit', (e) => {
  e.preventDefault();
  $('#demo-result').textContent =
    new FormData(e.target).get('demo') === '1'
      ? 'Correct! Gunakan bahasa formal dan tujuan yang jelas.'
      : 'Coba lagi: gunakan kalimat pembuka yang sopan.';
});

$('#demo-cv')?.addEventListener('submit', (e) => {
  e.preventDefault();
  $('#demo-preview').textContent =
    $('#demo-name').value + '\n\nTechnical Skills\n' + $('#demo-skill').value;
});

if ($('#public-teacher')) {
  fetch('/api/owner/public')
    .then((r) => {
      if (!r.ok) throw Error();
      return r.json();
    })
    .then((d) => {
      for (const [id, value] of Object.entries({
        'public-teacher': d.teacher,
        'public-school':
          'Guru Bahasa Inggris · ' + d.school + ' · Kelas XI/Fase F.',
        'public-footer': d.teacher + ' · ' + d.school,
        'public-title': d.title,
        'public-brand-school': 'VOCATIONAL ENGLISH · ' + d.school,
      })) {
        $('#' + id).textContent = value;
      }
      document.title = d.title + ' | ' + d.teacher;
    })
    .catch(() => {});
}
