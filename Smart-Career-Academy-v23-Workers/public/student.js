'use strict';

let serverState = null;
let busy = false;

function updatePortal(s) {
  serverState = s;
  learning = { ...s.progress };
  drawLearning();

  const history = $('#student-history');
  history.replaceChildren();
  if (!s.attempts.length) {
    history.textContent = 'Belum ada hasil kuis yang tersimpan.';
  }
  for (const a of s.attempts) {
    const div = document.createElement('div');
    div.className = 'attempt-row';
    div.textContent = `${a.score}/100 · ${a.created} UTC`;
    history.append(div);
  }

  const sub = s.submission;
  $('#submission-status').textContent = sub
    ? sub.grade === null
      ? 'Draf terkirim · menunggu penilaian guru'
      : `Nilai tugas: ${sub.grade}/100`
    : 'Belum mengumpulkan tugas.';
  $('#teacher-feedback').textContent =
    sub?.feedback || 'Umpan balik guru akan ditampilkan setelah tugas dinilai.';
  $('#submission-time').textContent = sub
    ? 'Terakhir dikumpulkan: ' + sub.updated + ' UTC'
    : '';
}

async function saveProgress(k, v) {
  if (!VEM.me) return;
  try {
    const s = await VEM.request('/api/student/progress', { [k]: v });
    updatePortal(s);
  } catch (e) {
    toast(e.message);
    if (serverState) updatePortal(serverState);
  }
}

async function saveQuiz(answers, version) {
  if (!VEM.me) throw Error('Sesi belum siap. Coba muat ulang.');
  const s = await VEM.request('/api/student/quiz', { answers, version });
  updatePortal(s);
  return s;
}

$('#task-form').onsubmit = async (e) => {
  e.preventDefault();
  if (busy) return;

  const cv = $('#task-cv').value;
  const letter = $('#task-letter').value;
  if (
    serverState?.submission &&
    !confirm(
      'Mengirim ulang akan mengganti draf lama dan menghapus penilaian sebelumnya. Lanjut?'
    )
  ) {
    return;
  }

  busy = true;
  $('#task-submit').disabled = true;
  try {
    const s = await VEM.request('/api/student/submission', { cv, letter });
    updatePortal(s);
    $('#task-message').textContent = 'Draf berhasil dikumpulkan.';
    toast('Tugas tersimpan di server.');
  } catch (err) {
    $('#task-message').textContent = err.message;
  } finally {
    busy = false;
    $('#task-submit').disabled = false;
  }
};

$('#student-logout').onclick = () => VEM.logout();

VEM.init()
  .then(async (u) => {
    $('#student-name').textContent = u.name;
    $('#student-major').textContent = u.major + ' · Akun siswa';
    if (u.must_change) {
      openPassword(true);
      return;
    }

    const s = await VEM.request('/api/student/state');
    updatePortal(s);
    if (s.submission) {
      $('#task-cv').value = s.submission.
