'use strict';

// Teacher Studio extension. Uses textContent for all teacher-controlled text.
const ownerRequest = (url, b) => VEM.request('/api/owner/' + url, b);

async function ownerSave(path, b) {
  await ownerRequest(path, b);
  notice('Perubahan tersimpan.');
  await refresh();
}

function imageInput(parent, label, initial) {
  let value = initial || '';
  const wrap = node('div', undefined, 'notice2');
  const img = node('img');
  const file = node('input');

  img.alt = label;
  img.style.cssText =
    'display:block;max-width:240px;max-height:100px;object-fit:contain;background:white;margin:10px 0';
  file.type = 'file';
  file.accept = 'image/png,image/jpeg';

  function draw() {
    img.hidden = !value;
    if (value) img.src = value;
    else img.removeAttribute('src');
  }

  draw();

  file.onchange = () => {
    const f = file.files[0];
    if (!f) return;
    if (f.size > 600000) {
      notice('Ukuran gambar maksimal 600 KB.');
      file.value = '';
      return;
    }

    const image = new Image();
    const url = URL.createObjectURL(f);

    image.onload = () => {
      try {
        if (image.width * image.height > 4000000) {
          throw Error('Gambar maksimal 4 megapiksel.');
        }
        const ratio = Math.min(1, 800 / image.width, 400 / image.height);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.width * ratio));
        canvas.height = Math.max(1, Math.round(image.height * ratio));
        canvas
          .getContext('2d')
          .drawImage(image, 0, 0, canvas.width, canvas.height);
        const next = canvas.toDataURL('image/png');
        if (next.length > 800000) {
          throw Error(
            'Gambar terlalu besar setelah diproses. Gunakan gambar lebih kecil.'
          );
        }
        value = next;
        draw();
      } catch (e) {
        notice(e.message);
        file.value = '';
      } finally {
        URL.revokeObjectURL(url);
      }
    };

    image.onerror = () => {
      URL.revokeObjectURL(url);
      notice('Gambar tidak valid.');
      file.value = '';
    };

    image.src = url;
  };

  wrap.append(
    node('strong', label),
    img,
    file,
    button(
      'Hapus gambar',
      () => {
        value = '';
        file.value = '';
        draw();
      },
      true
    )
  );
  parent.append(wrap);

  return () => value;
}

async function coreLessons() {
  const d = await ownerRequest('admin');
  const p = panel(
    'Editor materi utama',
    'Ubah materi CV & Application Letter untuk masing-masing jurusan. Materi tambahan tetap tersedia pada menu Manajemen Materi.'
  );

  for (const major of ['TKJ', 'TSM']) {
    for (const kind of ['cv', 'letter']) {
      const x = d.lessons[kind + '-' + major];
      const card = add(
        node('div', undefined, 'notice2'),
        node(
          'h3',
          (kind === 'cv' ? 'Curriculum Vitae' : 'Application Letter') +
            ' · ' +
            major
        )
      );
      p.append(card);

      const f = inputs(card, [
        [
          'title',
          'Judul',
          x?.title || (kind === 'cv' ? 'CV Vokasi' : 'Application Letter'),
        ],
        [
          'body',
          'Isi materi (teks, contoh dan kosakata)',
          x?.body || '',
          'textarea',
        ],
      ]);

      card.append(
        node(
          'p',
          x ? 'Materi guru aktif.' : 'Materi bawaan aktif. Isi form untuk menggantinya.',
          'muted2'
        ),
        row(
          button('Simpan & tampilkan', () =>
            ownerSave('lesson', { kind, major, ...vals(f), custom: true })
          ),
          button(
            'Gunakan materi bawaan',
            () =>
              ownerSave('lesson', {
                kind,
                major,
                title: f.title.value || 'Materi',
                body: '',
                custom: false,
              }),
            true
          )
        )
      );
    }
  }
}

async function coreQuizEditor() {
  const d = await ownerRequest('admin');
  const p = panel(
    'Bank kuis utama',
    'Ubah jumlah soal, pertanyaan, opsi, kunci, pembahasan dan target. Penilaian berlangsung di server. Nilai historis tidak diubah.'
  );
  const draft = structuredClone(d.questions);
  const [label, target] = field('Target ketuntasan', d.target, 'number');
  const box = node('div');

  target.min = 1;
  target.max = 100;
  p.append(label, box);

  function draw() {
    box.replaceChildren();
    draft.forEach((q, i) => {
      const item = node('div', undefined, 'question2');
      item.append(node('h3', 'Soal ' + (i + 1)));

      const f = inputs(item, [
        ['question', 'Pertanyaan', q.question],
        ...q.options.map((v, j) => [
          'opt' + j,
          'Opsi ' + String.fromCharCode(65 + j),
          v,
        ]),
        [
          'key',
          'Kunci',
          String(q.key),
          'select',
          [
            [0, 'A'],
            [1, 'B'],
            [2, 'C'],
            [3, '
