'use strict';

const $ = (s) => document.querySelector(s);

let students = [];
let selected = null;

const statusNames = {
  pending: 'Menunggu',
  active: 'Aktif',
  disabled: 'Nonaktif',
};

function el(tag, text, cls) {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  if (cls) n.className = cls;
  return n;
}

function message(s, err = false) {
  $('#admin-message').textContent = s;
  $('#admin-message').className = err ? 'error-message' : 'ok-message';
}

function metrics() {
  const a = students.filter((s) => s.best_score !== null);
  $('#total').textContent = students.length;
  $('#active').textContent = students.filter((s) => s.status === 'active').length;
  $('#pending').textContent = students.filter((s) => s.status === 'pending').length;
  $('#average').textContent = a.length
    ? Math.round(a.reduce((n, s) => n + s.best_score, 0) / a.length)
    : '—';
  $('#submitted').textContent = students.filter((s) => s.submitted).length;
  $('#reviewed').textContent = students.filter((s) => s.grade !== null).length;
  $('#passed').textContent = a.filter((s) => s.best_score >= 80).length;

  $('#major-bars').replaceChildren();
  for (const m of ['TKJ', 'TSM']) {
    const list = students.filter((s) => s.major === m && s.status === 'active');
    const v = list.length
      ? Math.round(list.reduce((n, s) => n + s.stages * 25, 0) / list.length)
      : 0;
    const bar = el('div', undefined, 'major-bar');
    const line = el('div', undefined, 'row between');
    line.append(
      el('b', m),
      el('span', list.length ? `${v}% · ${list.length} siswa aktif` : 'Belum ada siswa aktif')
    );
    const progress = el('progress');
    progress.max = 100;
    progress.value = v;
    progress.setAttribute('aria-label', 'Progres ' + m);
    bar.append(line, progress);
    $('#major-bars').append(bar);
  }
}

function render() {
  const q = $('#search').value.toLowerCase();
  const m = $('#filter-major').value;
  const t = $('#filter-status').value;

  const filtered = students.filter(
    (s) =>
      (s.name + ' ' + s.username).toLowerCase().includes(q) &&
      (!m || s.major === m) &&
      (!t || s.status === t)
  );

  const body = $('#students');
  body.replaceChildren();

  for (const s of filtered) {
    const tr = el('tr');

    const name = el('td');
    name.append(el('b', s.name), el('small', '@' + s.username, 'subline'));

    const status = el('td');
    status.append(el('span', statusNames[s.status], 'state ' + s.status));

    const prog = el('td', s.stages * 25 + '%');
    const p = el('progress');
    p.max = 4;
    p.value = s.stages;
    p.setAttribute('aria-label', 'Progres ' + s.name);
    prog.append(p);

    const credentials = el('td');
    credentials.append(
      el(
        'span',
        s.must_change ? 'Sementara' : 'Terlindungi',
        'state ' + (s.must_change ? 'pending' : 'active')
      )
    );
    const reset = el('button', 'Reset sandi', 'mini-btn');
    reset.onclick = () => resetPassword(s);
    credentials.append(reset);

    const login = el('td', s.last_seen ? formatDate(s.last_seen) : 'Belum pernah');

    const action = el('td');
    const detail = el('button', 'Detail', 'mini-btn');
    detail.onclick = () => showDetail(s.id);

    const act = el(
      'button',
      s.status === 'active'
        ? 'Nonaktifkan'
        : s.status === 'disabled'
          ? 'Aktifkan'
          : 'Setujui',
      'mini-btn ' + (s.status === 'active' ? 'danger' : '')
    );
    act.onclick = async () => {
      const target = s.status === 'active' ? 'disabled' : 'active';
      if (
        !confirm(
          (target === 'active' ? 'Aktifkan ' : 'Nonaktifkan ') + s.name + '?'
        )
      ) {
        return;
      }
      try {
        await VEM.request(`/api/admin/students/${s.id}/status`, { status: target });
        await load();
        message('Status akun diperbarui.');
      } catch (e) {
        message(e.message, true);
      }
    };
    action.append(detail, act);

    tr.append(
      name,
      el('td', s.major),
      status,
      credentials,
      login,
      prog,
      el('td', s.best_score ?? '—'),
      el(
        'td',
        s.grade !== null
          ? 'Nilai ' + s.grade
          : s.submitted
            ? 'Menunggu nilai'
            : 'Belum'
      ),
      action
    );
    body.append(tr);
  }

  if (!filtered.length) {
    const tr = el('tr');
    const td = el(
      'td',
      'Belum ada siswa sesuai filter. Siswa baru dapat mendaftar melalui halaman masuk.'
    );
    td.colSpan = 9;
    tr.append(td);
    body.append(tr);
  }

  $('#student-count').textContent = `Menampilkan ${filtered.length} dari ${students.length} siswa.`;
}

async function load() {
  try {
    students = await VEM.request('/api/admin/students');
    metrics();
    render();
  } catch (e) {
    message(e.message, true);
  }
}

async function showDetail(id) {
  try {
    const d = await VEM.request('/api/admin/students/' + id);
    selected = id;
    $('#student-detail').hidden = false;
    $('#detail-name').textContent = d.student.name;
    $('#detail-meta').textContent = `@${d.student.username} · ${d.student.major} · ${statusNames[d.student.status]}`;

    renderAccount(d.student);

    $('#detail-progress').replaceChildren();
    for (const [k, v] of Object.entries(d.progress)) {
      $('#detail-progress').append(
        el(
          'span',
          {
            cv: 'CV',
            letter: 'Application Letter',
            quiz: 'Kuis tuntas',
            practice: 'Tugas dikumpulkan',
          }[k] + (v ? ' ✓' : ' —'),
          'tag'
        )
      );
    }

    $('#detail-attempts').replaceChildren();
    if (!d.attempts.length) {
      $('#detail-attempts').append(el('p', 'Belum mengerjakan kuis.', 'muted'));
    }
    for (const a of d.attempts) {
      $('#detail-attempts').append(
        el('div', `${a.score}/100 · ${a.created} UTC`, 'attempt-row')
      );
    }

    $('#detail-submission').replaceChildren();
    $('#review-form').hidden = !d.submission;
    $('#detail-message').textContent = '';

    if (d.submission) {
      for (const [key, title] of [
        ['cv', 'Curriculum Vitae'],
        ['letter', 'Application Letter'],
      ]) {
        const box = el('div', undefined, 'draft-preview');
        box.append(el('h4', title), el('pre', d.submission[key]));
        $('#detail-submission').append(box);
      }
      $('#grade').value = d.submission.grade ?? '';
      $('#feedback').value = d.submission.feedback ?? '';
    } else {
      $('#detail-submission').append(
        el('p', 'Belum mengumpulkan tugas.', 'muted')
      );
    }

    $('#student-detail').scrollIntoView({
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth',
    });
  } catch (e) {
    message(e.message, true);
  }
}

$('#close-detail').onclick = () => {
  $('#student-detail').hidden = true;
  selected = null;
};

$('#review-form').onsubmit = async (e) => {
  e.preventDefault();
  if (selected === null) return;
  try {
    await VEM.request(`/api/admin/students/${selected}/review`, {
      grade: Number($('#grade').value),
      feedback: $('#feedback').value,
    });
    await load();
    await showDetail(selected);
    $('#detail-message').textContent =
      'Penilaian tersimpan dan dapat dilihat siswa.';
  } catch (e) {
    $('#detail-message').textContent = e.message;
  }
};

['search', 'filter-major', 'filter-status'].forEach((id) =>
  $('#' + id).addEventListener('input', render)
);
$('#refresh').onclick = load;
$('#logout').onclick = () => VEM.logout();

VEM.init()
  .then((u) => {
    $('#admin-name').textContent = u.name;
    load();
  })
  .catch(() => (location.href = '/'));

function formatDate(v) {
  if (!v) return '—';
  const d = new Date(
    v.includes('T') ? v : v.replace(' ', 'T') + (v.includes('+') ? '' : 'Z')
  );
  return Number.isNaN(d.getTime())
    ? v
    : d.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
}

function renderAccount(s) {
  const box = $('#detail-account');
  box.replaceChildren();
  for (const [title, value] of [
    ['Username', s.username],
    [
      'Kata sandi',
      s.must_change ? 'Wajib diganti' : 'Terlindungi / tidak dapat dilihat',
    ],
    ['Terdaftar', formatDate(s.created)],
    ['Login terakhir', formatDate(s.last_seen)],
    ['Perubahan sandi', formatDate(s.password_changed)],
  ]) {
    const item = el('div', undefined, 'account-fact');
    item.append(el('small', title), el('b', value));
    box.append(item);
  }
  const b = el('button', 'Reset kata sandi', 'btn secondary');
  b.onclick = () => resetPassword(s);
  box.append(b);
}

function revealCredential(data) {
  $('#credential-user').value = data.username;
  $('#credential-password').value = data.temporary_password;
  $('#credential-message').textContent = '';
  $('#credential-dialog').showModal();
}

async function resetPassword(s) {
  if (
    !confirm(
      'Reset kata sandi ' +
        s.username +
        '? Sesi lama akan keluar dan siswa wajib mengganti kata sandi sementara.'
    )
  ) {
    return;
  }
  try {
    const data = await VEM.request(
      `/api/admin/students/${s.id}/reset-password`,
      {}
    );
    revealCredential(data);
    await load();
    if (selected === s.id) await showDetail(s.id);
    message('Kata sandi sementara dibuat. Bagikan secara pribadi.');
  } catch (e) {
    message(e.message, true);
  }
}

$('#create-student').onclick = () => {
  $('#create-form').reset();
  $('#create-message').textContent = '';
  $('#create-dialog').showModal();
};

$('#create-cancel').onclick = () => $('#create-dialog').close();

$('#create-form').onsubmit = async (e) => {
  e.preventDefault();
  const b = $('#create-save');
  b.disabled = true;
  try {
    const d = await VEM.request('/api/admin/students/create', {
      name: $('#new-name').value,
      username: $('#new-username').value,
      major: $('#new-major').value,
    });
    $('#create-dialog').close();
    revealCredential(d);
    await load();
    message('Akun siswa berhasil dibuat.');
  } catch (err) {
    $('#create-message').textContent = err.message;
  } finally {
    b.disabled = false;
  }
};

$('#close-credential').onclick = () => $('#credential-dialog').close();

$('#credential-dialog').addEventListener('close', () => {
  $('#credential-user').value = '';
  $('#credential-password').value = '';
  $('#credential-message').textContent = '';
});

$('#copy-credential').onclick = async () => {
  try {
    await navigator.clipboard.writeText(
      'Username: ' +
        $('#credential-user').value +
        '\nKata sandi sementara: ' +
        $('#credential-password').value
    );
    $('#credential-message').textContent =
      'Akses disalin. Bagikan secara pribadi.';
  } catch (e) {
    $('#credential-password').select();
    $('#credential-message').textContent =
      'Salin username dan kata sandi secara manual.';
  }
};
