'use strict';

let mode = 'login';
const $ = (s) => document.querySelector(s);

document.querySelectorAll('[data-mode]').forEach((b) => {
  b.onclick = () => {
    mode = b.dataset.mode;
    const reg = mode === 'register';
    document
      .querySelectorAll('[data-mode]')
      .forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $('#register-fields').hidden = !reg;
    $('#register-note').hidden = !reg;
    $('#name').required = reg;
    $('#password').minLength = reg ? 10 : 0;
    $('#password').autocomplete = reg ? 'new-password' : 'current-password';
    $('#auth-title').textContent = reg
      ? 'Mulai perjalanan belajarmu'
      : 'Selamat datang kembali';
    $('#auth-desc').textContent = reg
      ? 'Buat akun siswa untuk mengikuti modul.'
      : 'Masuk ke akun siswa atau guru untuk melanjutkan.';
    $('#auth-submit').textContent = reg
      ? 'Daftar akun siswa →'
      : 'Masuk ke portal →';
    $('#auth-message').textContent = '';
  };
});

$('#auth-form').onsubmit = async (e) => {
  e.preventDefault();
  const btn = $('#auth-submit');
  btn.disabled = true;
  const body = {
    username: $('#username').value,
    password: $('#password').value,
  };
  if (mode === 'register') {
    Object.assign(body, {
      name: $('#name').value,
      major: $('#major').value,
    });
  }
  try {
    const r = await VEM.request('/api/' + mode, body);
    if (mode === 'login') {
      location.href = r.redirect;
    } else {
      $('[data-mode=login]').click();
      $('#password').value = '';
      $('#auth-message').textContent = r.message;
      $('#auth-message').className = 'ok-message';
    }
  } catch (err) {
    $('#auth-message').textContent = err.message;
    $('#auth-message').className = 'error-message';
  } finally {
    btn.disabled = false;
  }
};

document.getElementById('show-password').addEventListener('change', (e) => {
  document.getElementById('password').type = e.target.checked
    ? 'text'
    : 'password';
});
