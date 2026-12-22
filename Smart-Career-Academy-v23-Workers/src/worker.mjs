// Smart Career Academy 2.2 - Cloudflare Workers
const LIST_SQL = "SELECT u.id,u.name,u.username,u.major,u.status,u.created,u.last_seen,COALESCE(cr.must_change,0) AS must_change,cr.changed AS password_changed,COALESCE(p.cv,0)+COALESCE(p.letter,0)+COALESCE(p.quiz,0)+COALESCE(p.practice,0) AS stages,(SELECT COUNT(*) FROM attempts a WHERE a.user_id=u.id) AS attempts,(SELECT MAX(score) FROM attempts a WHERE a.user_id=u.id) AS best_score,(SELECT score FROM attempts a WHERE a.user_id=u.id ORDER BY id DESC LIMIT 1) AS latest_score,s.updated AS submitted,s.grade FROM users u LEFT JOIN credentials cr ON cr.user_id=u.id LEFT JOIN progress p ON p.user_id=u.id LEFT JOIN submissions s ON s.user_id=u.id WHERE u.role='student' ORDER BY u.created DESC,u.id DESC";
const DEFAULT = {
  "school": "SMKN 5 Takalar",
  "teacher": "Andi Ayu Pati Angganita",
  "title": "Smart Career Academy",
  "target": 80,
  "deadline": "",
  "schedule": "",
  "contact": "Hubungi guru Bahasa Inggris melalui kanal sekolah."
};
const QUESTIONS = [{
  "question": "What is the purpose of a CV?",
  "options": ["Summarize qualifications",
    "Tell a fictional story",
    "List prices",
    "Invite friends"],
  "key": 0,
  "explanation": "A CV summarizes relevant qualifications."
},
{
  "question": "Which phrase is appropriate for an application letter?",
  "options": ["Hey bro",
    "I am writing to apply for an internship.",
    "Give me a job now",
    "See ya"],
  "key": 1,
  "explanation": "Use polite professional language."
},
{
  "question": "Which is a TKJ technical skill?",
  "options": ["Baking cakes",
    "Painting walls",
    "Configuring a local network",
    "Washing dishes"],
  "key": 2,
  "explanation": "Network configuration is relevant to TKJ."
},
{
  "question": "Which is a TSM skill?",
  "options": ["Designing a poster",
    "Preparing a recipe",
    "Writing a novel",
    "Inspecting motorcycle brakes"],
  "key": 3,
  "explanation": "Brake inspection is a workshop skill."
},
{
  "question": "What should you do before sending an application?",
  "options": ["Invent experience",
    "Proofread your documents",
    "Share your password",
    "Remove contact information"],
  "key": 1,
  "explanation": "Proofreading helps improve clarity and accuracy."
}];
const CORE_DEFAULT = [{
  "question": "What is the main purpose of a CV?",
  "options": ["To summarize education, skills, and experience",
    "To tell a fictional story",
    "To request a salary increase",
    "To advertise a product"],
  "key": 0,
  "explanation": "CV merangkum pendidikan, keahlian, dan pengalaman yang relevan."
},
{
  "question": "Which section lists your school and vocational major?",
  "options": ["Personal Information",
    "Education",
    "Closing",
    "Salutation"],
  "key": 1,
  "explanation": "Education berisi informasi pendidikan."
},
{
  "question": "Which skill is most relevant to a TKJ student?",
  "options": ["Cooking meals",
    "Repairing motorcycle tires",
    "Configuring a local area network",
    "Designing clothes"],
  "key": 2,
  "explanation": "Konfigurasi jaringan lokal merupakan contoh keahlian TKJ."
},
{
  "question": "Which expression is relevant to a TSM student?",
  "options": ["Installed a web server",
    "Configured a router",
    "Designed a logo",
    "Performed routine engine maintenance"],
  "key": 3,
  "explanation": "Perawatan mesin berkaitan dengan bidang TSM."
},
{
  "question": "Which information should you avoid including in a CV for practice?",
  "options": ["School name",
    "National identity number (NIK)",
    "Relevant skills",
    "School projects"],
  "key": 1,
  "explanation": "NIK merupakan data pribadi sensitif dan tidak diperlukan untuk latihan ini."
},
{
  "question": "Which is an appropriate salutation?",
  "options": ["Hey buddy!",
    "Good night!",
    "Dear Hiring Manager,",
    "See you later!"],
  "key": 2,
  "explanation": "Dear Hiring Manager merupakan sapaan formal ketika nama penerima belum diketahui."
},
{
  "question": "What should the opening of an application letter explain?",
  "options": ["The purpose of the application",
    "A list of hobbies only",
    "A farewell message",
    "The company’s yearly profit"],
  "key": 0,
  "explanation": "Opening menyatakan tujuan lamaran dan perkenalan singkat."
},
{
  "question": "Which section explains relevant skills and motivation?",
  "options": ["Date",
    "Salutation",
    "Signature",
    "Body"],
  "key": 3,
  "explanation": "Body menguraikan keahlian, pengalaman, dan motivasi."
},
{
  "question": "What does “Please find my CV attached” mean?",
  "options": ["Tolong buatkan CV saya.",
    "CV saya terlampir.",
    "CV saya hilang.",
    "Saya tidak memiliki CV."],
  "key": 1,
  "explanation": "Kalimat tersebut memberi tahu penerima bahwa CV disertakan."
},
{
  "question": "Which is a professional closing sentence?",
  "options": ["Give me a job now.",
    "I do not need your reply.",
    "Thank you for considering my application.",
    "That is all, bye."],
  "key": 2,
  "explanation": "Kalimat tersebut menunjukkan penghargaan secara sopan dan profesional."
}];
const CERT_DEFAULT = {
  "title": "Certificate of Completion",
  "body": "Atas penyelesaian Modul Interaktif CV & Surat Lamaran Vokasi",
  "signer": "Andi Ayu Pati Angganita",
  "position": "Guru Bahasa Inggris",
  "city": "Takalar",
  "signature": "",
  "logo": "",
  "enabled": false
};
const SCHEMA = ["CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT NOT NULL, username TEXT UNIQUE NOT NULL, major TEXT NOT NULL, password TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('student','admin')), status TEXT NOT NULL CHECK(status IN ('pending','active','disabled')), created TEXT DEFAULT CURRENT_TIMESTAMP, last_seen TEXT)",
  "CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, csrf TEXT NOT NULL, expires INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS progress(user_id INTEGER PRIMARY KEY REFERENCES users(id), cv INTEGER DEFAULT 0, letter INTEGER DEFAULT 0, quiz INTEGER DEFAULT 0, practice INTEGER DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS attempts(id INTEGER PRIMARY KEY,user_id INTEGER NOT NULL REFERENCES users(id),score INTEGER NOT NULL,created TEXT DEFAULT CURRENT_TIMESTAMP)",
  "CREATE TABLE IF NOT EXISTS submissions(user_id INTEGER PRIMARY KEY REFERENCES users(id),cv TEXT NOT NULL,letter TEXT NOT NULL,updated TEXT DEFAULT CURRENT_TIMESTAMP, grade INTEGER, feedback TEXT, reviewed TEXT)",
  "CREATE TABLE IF NOT EXISTS rate(k TEXT PRIMARY KEY, n INTEGER NOT NULL, expires INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS credentials(user_id INTEGER PRIMARY KEY REFERENCES users(id), must_change INTEGER NOT NULL DEFAULT 0, changed TEXT DEFAULT CURRENT_TIMESTAMP, reset_by INTEGER REFERENCES users(id))",
  "CREATE TABLE IF NOT EXISTS issued_certificates(number TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), payload TEXT NOT NULL, revoked INTEGER NOT NULL DEFAULT 0, issued TEXT NOT NULL)",
  "CREATE INDEX IF NOT EXISTS issued_cert_user ON issued_certificates(user_id,issued)",
  "CREATE UNIQUE INDEX IF NOT EXISTS issued_cert_active ON issued_certificates(user_id) WHERE revoked=0",
  "CREATE TABLE IF NOT EXISTS academy_config(k TEXT PRIMARY KEY, payload TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS academy_items(kind TEXT NOT NULL, id TEXT NOT NULL, payload TEXT NOT NULL, PRIMARY KEY(kind,id))",
  "CREATE TABLE IF NOT EXISTS academy_classes(user_id INTEGER PRIMARY KEY REFERENCES users(id), class_id TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS academy_work(user_id INTEGER NOT NULL REFERENCES users(id), kind TEXT NOT NULL, payload TEXT NOT NULL, PRIMARY KEY(user_id,kind))",
  "CREATE TABLE IF NOT EXISTS academy_tests(user_id INTEGER NOT NULL REFERENCES users(id), kind TEXT NOT NULL, score INTEGER NOT NULL, version TEXT NOT NULL, created TEXT NOT NULL, PRIMARY KEY(user_id,kind))",
  "CREATE TABLE IF NOT EXISTS academy_audit(id TEXT PRIMARY KEY, actor INTEGER NOT NULL REFERENCES users(id), action TEXT NOT NULL, created TEXT NOT NULL)",
  "CREATE UNIQUE INDEX IF NOT EXISTS one_admin ON users(role) WHERE role='admin'",
  "CREATE INDEX IF NOT EXISTS sessions_by_user ON sessions(user_id)",
  "CREATE INDEX IF NOT EXISTS attempts_by_user ON attempts(user_id,id)",
  "CREATE INDEX IF NOT EXISTS rate_expiry ON rate(expires)",
  "CREATE TABLE IF NOT EXISTS cf_schema(k TEXT PRIMARY KEY)",
  "INSERT OR IGNORE INTO cf_schema VALUES('v22')"];
const enc = new TextEncoder(), now = () => new Date().toISOString(), seconds = () => Math.floor(Date.now() / 1000), ok = {
  ok: true
};
class AppError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code  
}
}
const fail = (s, m, c) => {
  throw new AppError(s, m, c)
}, hex = a => Array.from(new Uint8Array(a), x => x.toString(16).padStart(2, '0')).join(''), random = (n = 32) => hex(crypto.getRandomValues(new Uint8Array(n))), digest = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s))), unhex = s => Uint8Array.from(s.match(/../g) || [], x => parseInt(x, 16));
const eq = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let n = 0;
  for (let i = 0; i < a.length; i++)n |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return n === 0
};
const text = (x, min = 0, max = 1000) => {
  if (typeof x !== 'string' || x.length < min || x.length > max || (min && x.trim().length < min)) fail(422, 'Periksa panjang dan isi teks.');
  return x
}, num = (x, min = 0, max = Number.MAX_SAFE_INTEGER) => {
  if (!Number.isSafeInteger(x) || x < min || x > max) fail(422, 'Nilai angka tidak valid.');
  return x
}, choice = (x, values) => {
  if (!values.includes(x)) fail(422, 'Pilihan tidak valid.');
  return x
}, bool = x => {
  if (typeof x !== 'boolean') fail(422, 'Pilihan tidak valid.');
  return x
};
const username = x => {
  x = text(x, 3, 40).trim().toLowerCase();
  if (!/^[a-z0-9_.-]{3,40}$/.test(x)) fail(422, 'Username: 3–40 huruf, angka, titik, garis bawah atau tanda hubung.');
  return x
};
const json = (x, status = 200, headers = {}) => new Response(JSON.stringify(x), {
  status,
  headers: {
    'Content-Type': 'application/json; charset=utf-8',
    ...headers  
}
}), redirect = p => new Response(null, {
  status: 303,
  headers: {
    Location: p  
}
}), cleanQuestions = q => q.map(({
  question,
  options }) => ({
    question,
    options  
}));
function dbTools(db) {
  const stmt = (s, ...p) => db.prepare(s).bind(...p);
  return {
    stmt,
    one: (s, ...p) => stmt(s, ...p).first(),
    all: async (s, ...p) => (await stmt(s, ...p).all()).results,
    run: (s, ...p) => stmt(s, ...p).run(),
    batch: (...p) => db.batch(p)  
}
}
async function passwordHash(p, env, salt = random(16)) {
  if (typeof env.AUTH_PEPPER !== 'string' || env.AUTH_PEPPER.length < 32) fail(503, 'Pengelola: isi secret AUTH_PEPPER minimal 32 karakter acak.', 'AUTH_PEPPER_REQUIRED');
  const k = await crypto.subtle.importKey('raw', enc.encode(p + '\0' + env.AUTH_PEPPER), 'PBKDF2', false, ['deriveBits']);
  const hash = hex(await crypto.subtle.deriveBits({
    name: 'PBKDF2',
    hash: 'SHA-256',
    salt: unhex(salt),
    iterations: 100000  
}, k, 256));
  return `pbkdf2-v1:${salt}:${hash}`
}
async function verify(p, h, env) {
  const [v,
    salt] = String(h || '').split(':');
  const value = await passwordHash(p, env, v === 'pbkdf2-v1' && /^[0-9a-f]{32}$/.test(salt) ? salt : '00000000000000000000000000000000');
  return eq(h, value)
}
const cookie = (v, max = 43200) => `vem_session=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${max}`;
function sessionToken(req) {
  return (req.headers.get('cookie') || '').match(/(?:^|;\s*)vem_session=([0-9a-f]{64})(?:;|$)/)?.[1] || ''
}
async function initialize(d) {
  try {
    const r = await d.one("SELECT k FROM cf_schema WHERE k='v22'");
    if (r) return  
} catch { }
  await d.batch(...SCHEMA.map(s => d.stmt(s)))
}
async function bootstrap(d, env) {
  if (await d.one("SELECT id FROM users WHERE role='admin' LIMIT 1")) return;
  if (!env.ADMIN_PASSWORD) fail(503, 'Pengelola: tambahkan secret ADMIN_PASSWORD untuk membuat admin pertama.', 'ADMIN_SETUP_REQUIRED');
  const pw = text(env.ADMIN_PASSWORD, 12, 128),
    un = username(env.ADMIN_USERNAME || 'guru'),
    name = text(env.ADMIN_NAME || DEFAULT.teacher, 2, 80);
  await d.run("INSERT INTO users(name,username,major,password,role,status) VALUES(?,?,'-',?,'admin','active') ON CONFLICT DO NOTHING", name, un, await passwordHash(pw, env));
  if (!await d.one("SELECT id FROM users WHERE role='admin' LIMIT 1")) fail(503, 'Akun admin belum berhasil dibuat.', 'ADMIN_SETUP_REQUIRED')
}
const setting = async (d, k, def) => {
  const r = await d.one('SELECT payload FROM academy_config WHERE k=?', k);
  return r ? JSON.parse(r.payload) : def
};
const config = async d => ({
  ...DEFAULT,
  ...await setting(d, 'settings', {})
}), core = async d => setting(d, 'core_bank', CORE_DEFAULT), bank = async d => setting(d, 'bank', QUESTIONS), target = async d => setting(d, 'core_target', 80), certSettings = async d => ({
  ...CERT_DEFAULT,
  ...await setting(d, 'certificate_settings', {})
}), version = async q => (await digest(JSON.stringify(q))).slice(0, 16);
const store = (d, k, v) => d.stmt('INSERT INTO academy_config(k,payload) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET payload=excluded.payload', k, JSON.stringify(v)), audit = (d, u, a) => d.stmt('INSERT INTO academy_audit VALUES(?,?,?,?)', random(12), u, a, now()), items = async (d, k) => (await d.all('SELECT id,payload FROM academy_items WHERE kind=? ORDER BY id', k)).map(r => ({
  ...JSON.parse(r.payload),
  id: r.id
}));
const students = d => d.all(LIST_SQL), student = async (d, id) => {
  const r = await d.one("SELECT u.id,u.name,u.username,u.major,u.status,u.created,u.last_seen,COALESCE(cr.must_change,0) AS must_change,cr.changed AS password_changed FROM users u LEFT JOIN credentials cr ON cr.user_id=u.id WHERE u.id=? AND u.role='student'", id);
  if (!r) fail(404, 'Siswa tidak ditemukan.');
  return r
};
async function state(d, id) {
  const [p,
    attempts,
    submission] = await Promise.all([d.one('SELECT cv,letter,quiz,practice FROM progress WHERE user_id=?', id),
    d.all('SELECT score,created FROM attempts WHERE user_id=? ORDER BY id DESC LIMIT 20', id),
    d.one('SELECT cv,letter,updated,grade,feedback,reviewed FROM submissions WHERE user_id=?', id)]);
  return {
    progress: Object.fromEntries(['cv',
      'letter',
      'quiz',
      'practice'].map(k => [k,
        !!p?.[k]])),
    attempts,
    submission: submission || null  
}
}
async function user(d, req, role = null, write = false) {
  const r = await d.one("SELECT u.*,s.csrf,COALESCE((SELECT must_change FROM credentials WHERE user_id=u.id),0) AS must_change FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.expires>? AND u.status='active'", await digest(sessionToken(req)), seconds());
  if (!r) fail(401, 'Silakan masuk kembali.');
  if (role && r.role !== role) fail(403, 'Akses tidak diizinkan.');
  if (write && !eq(req.headers.get('x-csrf-token') || '', r.csrf)) fail(403, 'Permintaan tidak valid. Muat ulang halaman.');
  const p = new URL(req.url).pathname;
  if (r.must_change && p.startsWith('/api/') && !['/api/me',
    '/api/logout',
    '/api/password/change'].includes(p)) fail(403, 'Ganti kata sandi sementara terlebih dahulu.');
  return r
}
const publicUser = u => Object.fromEntries(['id',
  'name',
  'username',
  'major',
  'role',
  'status',
  'csrf',
  'must_change'].map(k => [k,
    u[k]]));
async function limit(d, req, k, n) {
  const ip = req.headers.get('CF-Connecting-IP') || 'local',
    t = seconds();
  const r = await d.one('INSERT INTO rate(k,n,expires) VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=CASE WHEN rate.expires<=? THEN 1 ELSE rate.n+1 END,expires=CASE WHEN rate.expires<=? THEN excluded.expires ELSE rate.expires END WHERE rate.expires<=? OR rate.n<? RETURNING n', k + ':' + ip, t + 600, t, t, t, n);
  if (!r) fail(429, 'Terlalu banyak percobaan. Coba lagi dalam 10 menit.')
}
const pwTemp = () => `VE-${random(18)}`;
const credential = (d, id, admin) => d.stmt('INSERT INTO credentials(user_id,must_change,reset_by) VALUES(?,1,?) ON CONFLICT(user_id) DO UPDATE SET must_change=1,changed=CURRENT_TIMESTAMP,reset_by=excluded.reset_by', id, admin);
async function createStudent(d, env, b, admin) {
  const un = username(b.username),
    name = text(b.name, 2, 80).trim(),
    major = choice(b.major, ['TKJ',
      'TSM']),
    pw = pwTemp(),
    hash = await passwordHash(pw, env);
  try {
    await d.batch(d.stmt("INSERT INTO users(name,username,major,password,role,status) VALUES(?,?,?,?,'student','active')", name, un, major, hash), d.stmt('INSERT INTO credentials(user_id,must_change,reset_by) SELECT id,1,? FROM users WHERE username=?', admin, un), audit(d, admin, 'Buat akun siswa ' + un))  
} catch (e) {
    if (/unique|constraint/i.test(String(e))) fail(409, 'Username sudah digunakan.');
    throw e  
}
  return {
    username: un,
    temporary_password: pw  
}
}
function questionBank(q) {
  if (!Array.isArray(q) || q.length < 3 || q.length > 20) fail(422, 'Jumlah soal 3–20.');
  return q.map(x => {
    if (!x || !Array.isArray(x.options) || x.options.length !== 4) fail(422, 'Setiap soal wajib memiliki empat pilihan.');
    const options = x.options.map(o => text(o, 1, 300));
    if (new Set(options.map(o => o.trim().toLowerCase())).size !== 4) fail(422, 'Opsi harus berbeda.');
    return {
      question: text(x.question, 3, 400),
      options,
      key: num(x.key, 0, 3),
      explanation: text(x.explanation, 1, 600)    
}  
})
}
function answers(b, q, v) {
  if (b.version !== v || !Array.isArray(b.answers) || b.answers.length !== q.length || b.answers.some(x => !Number.isInteger(x) || x < 0 || x > 3)) fail(409, 'Bank soal berubah atau jawaban tidak lengkap. Muat ulang.');
  return Math.round(b.answers.filter((a, i) => a === q[i].key).length * 100 / q.length)
}
const review = (b, q) => q.map((x, i) => ({
  correct: b.answers[i] === x.key,
  answer: x.options[x.key],
  explanation: x.explanation
}));
async function eligibility(d) {
  const [s,
    t,
    v] = await Promise.all([config(d),
    target(d),
    bank(d).then(version)]);
  const rows = await d.all("SELECT u.id FROM users u JOIN progress p ON p.user_id=u.id JOIN submissions s ON s.user_id=u.id JOIN academy_tests a ON a.user_id=u.id AND a.kind='post' WHERE u.role='student' AND u.status='active' AND p.cv=1 AND p.letter=1 AND p.quiz=1 AND p.practice=1 AND s.grade>=? AND a.score>=? AND a.version=? AND EXISTS (SELECT 1 FROM attempts WHERE user_id=u.id AND score>=?)", s.target, s.target, v, t);
  return new Set(rows.map(x => x.id))
}
function imageValue(s) {
  if (!s) return '';
  text(s, 1, 900000);
  if (!/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(s)) fail(422, 'Gunakan PNG yang valid.');
  try {
    const b = atob(s.split(',')[1]);
    if (b.length < 33 || b.length > 600000 || b.slice(0, 8) !== '\x89PNG\r\n\x1a\n' || b.slice(12, 16) !== 'IHDR') throw Error();
    const n = i => b.charCodeAt(i) * 16777216 + b.charCodeAt(i + 1) * 65536 + b.charCodeAt(i + 2) * 256 + b.charCodeAt(i + 3);
    if (!n(16) || !n(20) || n(16) > 800 || n(20) > 400) throw Error();
    return s  
} catch {
    fail(422, 'PNG tidak valid atau terlalu besar. Unggah ulang gambar.')  
}
}
function csvRows(s) {
  const rows = [];
  let row = [],
    v = '',
    quote = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '"') {
      if (quote && s[i + 1] === '"') {
        v += '"';
        i++      
} else quote = !quote    
} else if (!quote && c === ',') {
      row.push(v);
      v = ''    
} else if (!quote && c === '\n') {
      row.push(v.replace(/\r$/, ''));
      rows.push(row);
      row = [];
      v = ''    
} else v += c  
}
  if (quote) fail(422, 'Format CSV tidak valid.');
  if (v || row.length) rows.push([...row,
  v.replace(/\r$/, '')]);
  return rows.filter(r => r.some(x => x.trim()))
}
const safeCell = x => {
  const s = String(x ?? '');
  return /^[\s]*[=+\-@]/.test(s) ? "'" + s : s
}, csv = rows => '\ufeff' + rows.map(r => r.map(x => '"' + safeCell(x).replaceAll('"', '""') + '"').join(',')).join('\r\n');
const download = (body, type, name) => new Response(body, {
  headers: {
    'Content-Type': type,
    'Content-Disposition': `attachment; filename="${name}"`  
}
});
async function api(req, env, d, p, b) {
  const post = req.method === 'POST',
    get = req.method === 'GET';
  if (!get && !post) fail(405, 'Metode tidak didukung.');
  if (p === '/healthz' && get) {
    await bootstrap(d, env);
    if (!env.AUTH_PEPPER || env.AUTH_PEPPER.length < 32) fail(503, 'AUTH_PEPPER belum disiapkan.', 'AUTH_PEPPER_REQUIRED');
    return json(ok)  
}
  if (p === '/api/owner/public' && get) {
    const c = await config(d);
    return json(Object.fromEntries(['title',
      'school',
      'teacher',
      'contact'].map(k => [k,
        c[k]])))  
}
  if (p === '/api/login' && post) {
    await limit(d, req, 'login', 25);
    await bootstrap(d, env);
    const un = text(b.username, 1, 40).trim().toLowerCase(),
      pw = text(b.password, 1, 128),
      r = await d.one('SELECT * FROM users WHERE username=?', un);
    const valid = await verify(pw, r?.password, env);
    if (!r || !valid) fail(401, 'Username atau kata sandi salah.');
    if (r.status !== 'active') fail(403, 'Akun belum disetujui atau dinonaktifkan. Hubungi guru.');
    const token = random(),
      csrf = random(24);
    const old = await digest(sessionToken(req)),
      h = await digest(token);
    const results = await d.batch(d.stmt('DELETE FROM sessions WHERE expires<=? OR token=?', seconds(), old), d.stmt("INSERT INTO sessions(token,user_id,csrf,expires) SELECT ?,id,?,? FROM users WHERE id=? AND password=? AND status='active'", h, csrf, seconds() + 43200, r.id, r.password), d.stmt('UPDATE users SET last_seen=CURRENT_TIMESTAMP WHERE id=?', r.id));
    if (!results[1].meta.changes) fail(401, 'Akun berubah. Masuk kembali.');
    return json({
      redirect: r.role === 'admin' ? '/admin' : '/learn'    
}, 200, {
      'Set-Cookie': cookie(token)    
})  
}
  if (p === '/api/register' && post) {
    await limit(d, req, 'register', 10);
    await bootstrap(d, env);
    const un = username(b.username),
      n = text(b.name, 2, 80).trim(),
      m = choice(b.major, ['TKJ',
        'TSM']),
      h = await passwordHash(text(b.password, 10, 128), env);
    try {
      await d.run("INSERT INTO users(name,username,major,password,role,status) VALUES(?,?,?,?,'student','pending')", n, un, m, h)    
} catch (e) {
      if (/unique|constraint/i.test(String(e))) fail(409, 'Username sudah digunakan.');
      throw e    
}
    return json({
      message: 'Pendaftaran berhasil. Tunggu persetujuan guru sebelum masuk.'    
})  
}
  const role = p.startsWith('/api/admin/') || p === '/api/academy/admin' || /^\/api\/academy\/(settings|items|class-assign|edit-student|bank|import|export|backup)/.test(p) || p.startsWith('/api/owner/') && p !== '/api/owner/student' ? 'admin' : p.startsWith('/api/student/') || p === '/api/owner/student' || /^\/api\/academy\/(student|work|test|feedback)/.test(p) ? 'student' : null;
  const u = await user(d, req, role, post),
    id = u.id;
  if (p === '/api/me' && get) return json(publicUser(u));
  if (p === '/api/logout' && post) {
    await d.run('DELETE FROM sessions WHERE token=?', await digest(sessionToken(req)));
    return json(ok, 200, {
      'Set-Cookie': cookie('', 0)    
})  
}
  if (p === '/api/password/change' && post) {
    await limit(d, req, 'password', 12);
    const current = text(b.current_password, 1, 128),
      next = text(b.new_password, 12, 128);
    if (current === next) fail(422, 'Gunakan kata sandi baru yang berbeda.');
    if (!await verify(current, u.password, env)) fail(400, 'Kata sandi saat ini salah.');
    const h = await passwordHash(next, env);
    const r = await d.batch(d.stmt('UPDATE users SET password=? WHERE id=? AND password=?', h, id, u.password), d.stmt('INSERT INTO credentials(user_id,must_change) SELECT id,0 FROM users WHERE id=? AND password=? ON CONFLICT(user_id) DO UPDATE SET must_change=0,changed=CURRENT_TIMESTAMP,reset_by=NULL', id, h), d.stmt('DELETE FROM sessions WHERE user_id=? AND EXISTS(SELECT 1 FROM users WHERE id=? AND password=?)', id, id, h));
    if (!r[0].meta.changes) fail(409, 'Kata sandi telah berubah. Masuk kembali.');
    return json(ok, 200, {
      'Set-Cookie': cookie('', 0)    
})  
}
  if (p === '/api/student/state' && get) return json(await state(d, id));
  if (p === '/api/student/progress' && post) {
    const st = [d.stmt('INSERT INTO progress(user_id) VALUES(?) ON CONFLICT(user_id) DO NOTHING', id)];
    for (const k of ['cv',
      'letter']) if (k in b) st.push(d.stmt(`UPDATE progress SET ${k}=? WHERE user_id=?`, Number(bool(b[k])), id));
    await d.batch(...st);
    return json(await state(d, id))  
}
  if (p === '/api/student/quiz' && post) {
    const q = await core(d),
      v = await version(q),
      t = await target(d),
      score = answers(b, q, v);
    await d.batch(d.stmt('INSERT INTO attempts(user_id,score) VALUES(?,?)', id, score), d.stmt('INSERT INTO progress(user_id) VALUES(?) ON CONFLICT(user_id) DO NOTHING', id), d.stmt('UPDATE progress SET quiz=MAX(quiz,?) WHERE user_id=?', Number(score >= t), id));
    return json({
      score,
      target: t,
      review: review(b, q),
      ...await state(d, id)    
})  
}
  if (p === '/api/student/submission' && post) {
    const c = await config(d);
    if (c.deadline && Date.now() > Date.parse(c.deadline)) fail(403, 'Batas pengumpulan tugas telah berakhir. Hubungi guru.');
    const cv = text(b.cv, 40, 8000).trim(),
      letter = text(b.letter, 40, 8000).trim();
    await d.batch(d.stmt('INSERT INTO submissions(user_id,cv,letter) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET cv=excluded.cv,letter=excluded.letter,updated=CURRENT_TIMESTAMP,grade=NULL,feedback=NULL,reviewed=NULL', id, cv, letter), d.stmt('INSERT INTO progress(user_id) VALUES(?) ON CONFLICT(user_id) DO NOTHING', id), d.stmt('UPDATE progress SET practice=1 WHERE user_id=?', id));
    return json(await state(d, id))  
}
  if (p === '/api/admin/students' && get) return json(await students(d));
  if (p === '/api/admin/students/create' && post) return json(await createStudent(d, env, b, id));
  let m = p.match(/^\/api\/admin\/students\/(\d+)(?:\/(reset-password|status|review))?$/);
  if (m) {
    const uid = num(Number(m[1]), 1),
      s = await student(d, uid),
      action = m[2];
    if (!action && get) return json({
      student: s,
      ...await state(d, uid)    
});
    if (post && action === 'reset-password') {
      const pw = pwTemp();
      await d.batch(d.stmt("UPDATE users SET password=? WHERE id=? AND role='student'", await passwordHash(pw, env), uid), credential(d, uid, id), d.stmt('DELETE FROM sessions WHERE user_id=?', uid), audit(d, id, 'Reset sandi siswa ' + uid));
      return json({
        username: s.username,
        temporary_password: pw      
})    
}
    if (post && action === 'status') {
      const status = choice(b.status, ['active',
        'pending',
        'disabled']);
      const st = [d.stmt('UPDATE users SET status=? WHERE id=?', status, uid),
      audit(d, id, 'Ubah status siswa ' + uid + ' menjadi ' + status)];
      if (status !== 'active') st.push(d.stmt('DELETE FROM sessions WHERE user_id=?', uid));
      await d.batch(...st);
      return json(ok)    
}
    if (post && action === 'review') {
      const g = num(b.grade, 0, 100),
        f = text(b.feedback, 1, 2000).trim();
      if (!await d.one('SELECT user_id FROM submissions WHERE user_id=?', uid)) fail(404, 'Belum ada tugas.');
      await d.batch(d.stmt('UPDATE submissions SET grade=?,feedback=?,reviewed=CURRENT_TIMESTAMP WHERE user_id=?', g, f, uid), audit(d, id, 'Nilai tugas siswa ' + uid));
      return json(ok)    
}  
}
  if (p === '/api/admin/export' && get) {
    const rows = await students(d);
    return download(csv([['Nama',
      'Username',
      'Jurusan',
      'Status',
      'Progres (%)',
      'Percobaan kuis',
      'Nilai terbaik',
      'Nilai terakhir',
      'Tugas dikumpulkan',
      'Nilai tugas'],
    ...rows.map(s => [s.name,
    s.username,
    s.major,
    s.status,
    s.stages * 25,
    s.attempts,
    s.best_score,
    s.latest_score,
    s.submitted,
    s.grade])]), 'text/csv; charset=utf-8', 'rekap-siswa.csv')  
}
  if (p === '/api/academy/student' && get) {
    const [settings,
      materials,
      announcements,
      work,
      tests,
      q,
      cl,
      st,
      eligible] = await Promise.all([config(d),
      items(d, 'material'),
      items(d, 'announcement'),
      d.all('SELECT kind,payload FROM academy_work WHERE user_id=?', id),
      d.all('SELECT kind,score,created,version FROM academy_tests WHERE user_id=?', id),
      bank(d),
      d.one('SELECT class_id FROM academy_classes WHERE user_id=?', id),
      state(d, id),
      eligibility(d)]);
    const scoped = a => a.filter(x => x.major === 'ALL' || x.major === u.major);
    return json({
      settings,
      materials: scoped(materials),
      announcements: scoped(announcements),
      work: Object.fromEntries(work.map(x => [x.kind,
      JSON.parse(x.payload)])),
      tests: Object.fromEntries(tests.map(x => [x.kind,
        x])),
      questions: cleanQuestions(q),
      version: await version(q),
      class_id: cl?.class_id || null,
      state: st,
      eligible: eligible.has(id)    
})  
}
  m = p.match(/^\/api\/academy\/work\/(\w+)$/);
  if (m && post) {
    const k = choice(m[1], ['cv',
      'letter',
      'notes',
      'interview',
      'portfolio',
      'practice']);
    await d.run('INSERT INTO academy_work VALUES(?,?,?) ON CONFLICT(user_id,kind) DO UPDATE SET payload=excluded.payload', id, k, JSON.stringify(text(b.text, 0, 12000)));
    return json(ok)  
}
  m = p.match(/^\/api\/academy\/test\/(pre|post)$/);
  if (m && post) {
    const k = m[1],
      q = await bank(d),
      v = await version(q),
      score = answers(b, q, v),
      pre = await d.one("SELECT version FROM academy_tests WHERE user_id=? AND kind='pre'", id);
    if (k === 'post' && pre?.version !== v) fail(409, 'Selesaikan pre-test versi saat ini terlebih dahulu.');
    if (k === 'pre' && pre?.version === v) fail(409, 'Pre-test versi ini sudah disimpan.');
    const r = await d.run('INSERT INTO academy_tests VALUES(?,?,?,?,?) ON CONFLICT(user_id,kind) DO UPDATE SET score=excluded.score,version=excluded.version,created=excluded.created WHERE academy_tests.kind<>\'pre\' OR academy_tests.version<>excluded.version', id, k, score, v, now());
    if (!r.meta.changes) fail(409, 'Pre-test sudah disimpan.');
    return json({
      score,
      review: k === 'post' ? review(b, q) : []    
})  
}
  if (p === '/api/academy/feedback' && post) {
    await d.run("INSERT INTO academy_work VALUES(?,'feedback',?) ON CONFLICT(user_id,kind) DO UPDATE SET payload=excluded.payload", id, JSON.stringify(text(b.text, 3, 2000)));
    return json(ok)  
}
  if (p === '/api/academy/admin' && get) {
    const [settings,
      materials,
      announcements,
      classes,
      q,
      members,
      ss,
      tests,
      feedback,
      log] = await Promise.all([config(d),
      items(d, 'material'),
      items(d, 'announcement'),
      items(d, 'class'),
      bank(d),
      d.all('SELECT user_id,class_id FROM academy_classes'),
      students(d),
      d.all('SELECT user_id,kind,score,version,created FROM academy_tests'),
      d.all("SELECT user_id,payload FROM academy_work WHERE kind='feedback'"),
      d.all('SELECT actor,action,created FROM academy_audit ORDER BY created DESC LIMIT 100')]);
    return json({
      settings,
      materials,
      announcements,
      classes,
      bank: q,
      members,
      students: ss,
      tests,
      feedback: feedback.map(x => ({
        user_id: x.user_id,
        text: JSON.parse(x.payload)      
})),
      audit: log    
})  
}
  if (p === '/api/academy/settings' && post) {
    const c = {
      school: text(b.school, 2, 100),
      teacher: text(b.teacher, 2, 100),
      title: text(b.title, 2, 100),
      target: num(b.target, 1, 100),
      deadline: text(b.deadline || '', 0, 40),
      schedule: text(b.schedule || '', 0, 2000),
      contact: text(b.contact || '', 0, 300)    
};
    if (c.deadline) {
      if (!/(Z|[+-]\d\d:\d\d)$/.test(c.deadline) || !Number.isFinite(Date.parse(c.deadline))) fail(422, 'Deadline harus memuat zona waktu.');
      c.deadline = new Date(c.deadline).toISOString()    
}
    await d.batch(store(d, 'settings', c), audit(d, id, 'Pengaturan pembelajaran diperbarui'));
    return json(ok)  
}
  m = p.match(/^\/api\/academy\/items\/(material|announcement|class)(\/delete)?$/);
  if (m && post) {
    const k = m[1],
      iid = b.id ? text(b.id, 1, 40) : random(8);
    if (m[2]) {
      if (!b.id) fail(422, 'ID wajib diisi.');
      const st = [];
      if (k === 'class') st.push(d.stmt('DELETE FROM academy_classes WHERE class_id=?', iid));
      st.push(d.stmt('DELETE FROM academy_items WHERE kind=? AND id=?', k, iid), audit(d, id, 'Hapus ' + k + ' ' + iid));
      await d.batch(...st);
      return json(ok)    
}
    const item = {
      title: text(b.title, 2, 120),
      body: text(b.body, 1, 5000),
      major: choice(b.major || 'ALL', ['ALL',
        'TKJ',
        'TSM'])    
};
    await d.batch(d.stmt('INSERT INTO academy_items VALUES(?,?,?) ON CONFLICT(kind,id) DO UPDATE SET payload=excluded.payload', k, iid, JSON.stringify(item)), audit(d, id, 'Simpan ' + k + ' ' + iid));
    return json({
      id: iid    
})  
}
  if (p === '/api/academy/class-assign' && post) {
    const uid = num(b.user_id, 1),
      s = await student(d, uid),
      cid = text(b.class_id, 0, 40);
    let st;
    if (cid) {
      const c = (await items(d, 'class')).find(x => x.id === cid);
      if (!c || !['ALL',
        s.major].includes(c.major)) fail(422, 'Kelas tidak sesuai jurusan.');
      st = d.stmt('INSERT INTO academy_classes VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET class_id=excluded.class_id', uid, cid)    
} else st = d.stmt('DELETE FROM academy_classes WHERE user_id=?', uid);
    await d.batch(st, audit(d, id, 'Penempatan kelas siswa ' + uid));
    return json(ok)  
}
  m = p.match(/^\/api\/academy\/edit-student\/(\d+)$/);
  if (m && post) {
    const uid = num(Number(m[1]), 1);
    await student(d, uid);
    await d.batch(d.stmt('UPDATE users SET name=?,major=? WHERE id=?', text(b.name, 2, 80).trim(), choice(b.major, ['TKJ',
      'TSM']), uid), d.stmt('DELETE FROM academy_classes WHERE user_id=?', uid), audit(d, id, 'Edit identitas siswa ' + uid));
    return json(ok)  
}
  if (p === '/api/academy/bank' && post) {
    await d.batch(store(d, 'bank', questionBank(b.questions)), audit(d, id, 'Bank soal pre/post diperbarui'));
    return json(ok)  
}
  if (p === '/api/academy/import' && post) {
    const rows = csvRows(text(b.csv, 1, 28000).replace(/^\ufeff/, '')),
      header = rows.shift()?.map(x => x.trim());
    if (!header || !['name',
      'username',
      'major'].every(k => header.includes(k)) || rows.length < 1 || rows.length > 5) fail(422, 'Kolom name,username,major; impor 1–5 akun per batch.');
    const results = [];
    for (const r of rows) {
      const row = Object.fromEntries(header.map((k, i) => [k,
        r[i] || '']));
      try {
        results.push({
          ...await createStudent(d, env, {
            ...row,
            major: row.major.trim().toUpperCase()          
}, id),
          status: 'created'        
})      
} catch (e) {
        if (e instanceof AppError && e.status < 500) results.push({
          username: row.username,
          status: 'skipped'        
});
        else throw e      
}    
}
    return json({
      results    
})  
}
  if ((p === '/api/academy/export.xlsx' || p === '/api/academy/export.csv') && get) {
    const [ss,
      classes,
      mem,
      tests] = await Promise.all([students(d),
      items(d, 'class'),
      d.all('SELECT user_id,class_id FROM academy_classes'),
      d.all('SELECT user_id,kind,score FROM academy_tests')]);
    const cm = new Map(classes.map(x => [x.id,
    x.title])),
      mm = new Map(mem.map(x => [x.user_id,
      cm.get(x.class_id)])),
      tm = new Map(tests.map(x => [x.user_id + ':' + x.kind,
      x.score]));
    const rows = [['Nama',
      'Username',
      'Jurusan',
      'Kelas',
      'Status',
      'Progres',
      'Kuis terbaik',
      'Nilai tugas',
      'Pre-test',
      'Post-test'],
    ...ss.map(s => [s.name,
    s.username,
    s.major,
    mm.get(s.id),
    s.status,
    s.stages * 25,
    s.best_score,
    s.grade,
    tm.get(s.id + ':pre'),
    tm.get(s.id + ':post')])];
    if (p.endsWith('.xlsx')) {
      if (rows.length > 1001) fail(413, 'Untuk lebih dari 1000 siswa, gunakan CSV.');
      return download(xlsx(rows), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'rekap-academy.xlsx')    
}
    return download(csv(rows), 'text/csv; charset=utf-8', 'rekap-academy.csv')  
}
  if (p === '/api/academy/backup' && get) {
    const [settings,
      q,
      material,
      announcement,
      classes,
      ss] = await Promise.all([config(d),
      bank(d),
      items(d, 'material'),
      items(d, 'announcement'),
      items(d, 'class'),
      students(d)]);
    const data = {
      version: '2.2',
      created: now(),
      settings,
      bank: q,
      content: {
        material,
        announcement,
        class: classes      
},
      students: ss    
};
    for (const t of ['academy_classes',
      'academy_tests',
      'progress',
      'attempts',
      'submissions',
      'issued_certificates',
      'academy_work']) data[t] = await d.all('SELECT * FROM ' + t);
    data.core_settings = await d.all("SELECT k,payload FROM academy_config WHERE k IN ('core_lessons','core_bank','core_target','certificate_settings')");
    return download(JSON.stringify(data, null, 2), 'application/json', 'backup-learning-data.json')  
}
  if (p === '/api/owner/admin' && get) {
    const [lessons,
      q,
      t,
      c,
      ss,
      eligible,
      certs] = await Promise.all([setting(d, 'core_lessons', {}),
      core(d),
      target(d),
      certSettings(d),
      students(d),
      eligibility(d),
      d.all('SELECT user_id,number FROM issued_certificates WHERE revoked=0')]);
    const cm = new Map(certs.map(x => [x.user_id,
    x.number]));
    return json({
      lessons,
      questions: q,
      target: t,
      certificate: c,
      students: ss.map(s => ({
        ...s,
        eligible: eligible.has(s.id),
        issued: cm.has(s.id),
        number: cm.get(s.id) || ''      
}))    
})  
}
  if (p === '/api/owner/lesson' && post) {
    const kind = choice(b.kind, ['cv',
      'letter']),
      major = choice(b.major, ['TKJ',
        'TSM']),
      title = text(b.title, 2, 120),
      custom = bool(b.custom),
      body = text(b.body, custom ? 1 : 0, 12000),
      lessons = await setting(d, 'core_lessons', {}),
      key = kind + '-' + major;
    if (custom) lessons[key] = {
      kind,
      major,
      title,
      custom,
      body    
};
    else delete lessons[key];
    await d.batch(store(d, 'core_lessons', lessons), audit(d, id, 'Materi utama ' + key + ' diperbarui'));
    return json(ok)  
}
  if (p === '/api/owner/quiz' && post) {
    await d.batch(store(d, 'core_bank', questionBank(b.questions)), store(d, 'core_target', num(b.target, 1, 100)), audit(d, id, 'Bank kuis utama diperbarui'));
    return json(ok)  
}
  if (p === '/api/owner/student' && get) {
    const [q,
      t,
      lessons,
      r,
      eligible] = await Promise.all([core(d),
      target(d),
      setting(d, 'core_lessons', {}),
      d.one('SELECT payload FROM issued_certificates WHERE user_id=? AND revoked=0', id),
      eligibility(d)]);
    return json({
      lessons: {
        cv: lessons['cv-' + u.major] || null,
        letter: lessons['letter-' + u.major] || null      
},
      questions: cleanQuestions(q),
      version: await version(q),
      target: t,
      certificate: r ? JSON.parse(r.payload) : null,
      eligible: eligible.has(id)    
})  
}
  if (p === '/api/owner/certificate-settings' && post) {
    const c = {
      title: text(b.title, 2, 120),
      body: text(b.body, 2, 500),
      signer: text(b.signer, 2, 120),
      position: text(b.position, 2, 120),
      city: text(b.city, 0, 80),
      signature: imageValue(b.signature),
      logo: imageValue(b.logo),
      enabled: bool(b.enabled)    
};
    if (c.enabled && !c.signature) fail(422, 'Unggah tanda tangan guru sebelum mengaktifkan penerbitan.');
    await d.batch(store(d, 'certificate_settings', c), audit(d, id, 'Pengaturan sertifikat diperbarui'));
    return json(ok)  
}
  if (p === '/api/owner/issue' && post) {
    const uid = num(b.user_id, 1),
      s = await student(d, uid),
      [c,
        settings,
        eligible] = await Promise.all([certSettings(d),
        config(d),
        eligibility(d)]);
    if (!c.enabled || !c.signature) fail(409, 'Aktifkan sertifikat dan unggah tanda tangan terlebih dahulu.');
    if (!eligible.has(uid)) fail(409, 'Siswa belum memenuhi syarat ketuntasan.');
    const cert = {
      ...c,
      number: 'VE-' + random(8).toUpperCase(),
      name: s.name,
      school: settings.school,
      issued: now(),
      revoked: false    
};
    const r = await d.run('INSERT INTO issued_certificates(number,user_id,payload,issued) VALUES(?,?,?,?) ON CONFLICT DO NOTHING', cert.number, uid, JSON.stringify(cert), cert.issued);
    if (!r.meta.changes) fail(409, 'Sertifikat sudah diterbitkan.');
    await d.batch(audit(d, id, 'Terbitkan sertifikat ' + cert.number));
    return json(ok)  
}
  if (p === '/api/owner/revoke' && post) {
    const uid = num(b.user_id, 1),
      reason = text(b.reason, 3, 300),
      r = await d.one('SELECT number,payload FROM issued_certificates WHERE user_id=? AND revoked=0', uid);
    if (!r) fail(404, 'Sertifikat aktif tidak ditemukan.');
    const cert = {
      ...JSON.parse(r.payload),
      revoked: true,
      reason,
      revoked_at: now()    
};
    await d.batch(d.stmt('UPDATE issued_certificates SET revoked=1,payload=? WHERE number=? AND revoked=0', JSON.stringify(cert), r.number), audit(d, id, 'Cabut sertifikat ' + r.number));
    return json(ok)  
}
  if (p === '/api/owner/profile' && post) {
    await limit(d, req, 'profile', 10);
    const name = text(b.name, 2, 80).trim(),
      un = username(b.username);
    if (!await verify(text(b.current_password, 1, 128), u.password, env)) fail(400, 'Kata sandi saat ini salah.');
    try {
      await d.batch(d.stmt('UPDATE users SET name=?,username=? WHERE id=?', name, un, id), audit(d, id, 'Profil admin diperbarui'))    
} catch (e) {
      if (/unique|constraint/i.test(String(e))) fail(409, 'Username sudah digunakan.');
      throw e    
}
    return json(ok)  
}
  fail(404, 'Tidak ditemukan.')
}
const publicFiles = new Set(['style.css',
  'portal.css',
  'script.js',
  'api.js',
  'auth.js',
  'admin.js',
  'student.js',
  'academy.css',
  'academy.js',
  'landing.js',
  'owner.js',
  'qr.js']);
async function asset(env, req, path) {
  const u = new URL(req.url);
  u.pathname = path;
  u.search = '';
  let r = await env.ASSETS.fetch(new Request(u, {
    method: req.method === 'HEAD' ? 'HEAD' : 'GET'  
}));
  if (r.status >= 300 && r.status < 400 && r.headers.get('location')) {
    const n = new URL(r.headers.get('location'), u);
    if (n.origin !== u.origin) fail(404, 'Halaman tidak ditemukan.');
    r = await env.ASSETS.fetch(new Request(n, {
      method: req.method === 'HEAD' ? 'HEAD' : 'GET'    
}))  
}
  return r
}
async function handle(req, env) {
  const url = new URL(req.url),
    p = url.pathname;
  if (p === '/ping') return json({
    ok: true,
    service: 'smart-career-academy',
    version: '2.3-workers'  
});
  if (req.method === 'GET' || req.method === 'HEAD') {
    if (p === '/' || p === '/welcome' || p === '/index.html') return asset(env, req, '/index.html');
    if (['/login',
      '/auth.html',
      '/auth'].includes(p)) return asset(env, req, '/auth.html');
    if (['/demo',
      '/demo.html'].includes(p)) return asset(env, req, '/demo.html');
    if (publicFiles.has(p.slice(1)) || /^\/(assets|templates)\/[A-Za-z0-9_.-]+$/.test(p)) return asset(env, req, p)  
}
  if (!env.DB) fail(503, 'Database belum terhubung. Pengelola: tambahkan binding D1 bernama DB.', 'D1_BINDING_MISSING');
  const d = dbTools(env.DB);
  await initialize(d);
  const page = p.match(/^\/(admin|studio|learn|academy)(?:\.html)?\/?$/);
  if (page && ['GET',
    'HEAD'].includes(req.method)) {
    const name = page[1],
      role = ['admin',
        'studio'].includes(name) ? 'admin' : 'student';
    if (p.endsWith('/')) return redirect('/' + name);
    let u;
    try {
      u = await user(d, req, role)    
} catch (e) {
      if (e instanceof AppError) return redirect(e.status === 403 ? (role === 'admin' ? '/learn' : '/admin') : '/login');
      throw e    
}
    if (u.must_change && name === 'academy') return redirect('/learn');
    return asset(env, req, '/' + name + '.html')  
}
  if (p !== '/healthz' && !p.startsWith('/api/')) fail(404, 'Tidak ditemukan.');
  let b = {};
  if (req.method === 'POST') {
    if (req.headers.get('x-requested-with') !== 'VEM' || req.headers.get('origin') !== url.origin || !/^application\/json(?:;|$)/i.test(req.headers.get('content-type') || '')) fail(403, 'Permintaan tidak valid.');
    const max = p === '/api/owner/certificate-settings' ? 1750000 : 65536;
    const declared = Number(req.headers.get('content-length') || 0);
    if (declared > max) fail(413, 'Data terlalu besar.');
    const reader = req.body?.getReader();
    let bytes = 0,
      parts = [];
    if (reader) {
      for (; ;) {
        const {
          done,
          value }
          = await reader.read();
        if (done) break;
        bytes += value.byteLength;
        if (bytes > max) {
          await reader.cancel();
          fail(413, 'Data terlalu besar.')        
}
        parts.push(value)      
}    
}
    try {
      const a = new Uint8Array(bytes);
      let i = 0;
      for (const x of parts) {
        a.set(x, i);
        i += x.length      
}
      b = JSON.parse(new TextDecoder().decode(a));
      if (!b || Array.isArray(b) || typeof b !== 'object') throw Error()    
} catch {
      fail(400, 'JSON tidak valid.')    
}  
}
  return api(req, env, d, p, b)
}
export default {
  async fetch(req, env) {
    let r;
    try {
      r = await handle(req, env)    
} catch (e) {
      if (e instanceof AppError) r = json({
        detail: e.message,
        code: e.code || undefined      
}, e.status);
      else {
        console.error('Cloudflare API failure:', e?.name || 'Error');
        r = json({
          detail: 'Layanan sementara tidak tersedia. Periksa binding D1, kuota, dan Logs Cloudflare.',
          'code': 'SERVER_ERROR'        
}, 503)      
}    
}
    const h = new Headers(r.headers);
    h.set('X-Content-Type-Options', 'nosniff');
    h.set('X-Frame-Options', 'DENY');
    h.set('Referrer-Policy', 'same-origin');
    h.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    h.set('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'");
    h.set('Cache-Control', 'no-store');
    return new Response(r.body, {
      status: r.status,
      headers: h    
})  
}
};
// Minimal Open XML spreadsheet, stored ZIP (no runtime package or Python needed).
const xml = s => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"']/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;'
}
[c]));
const crcTable = Array.from({
  length: 256
}, (_, n) => {
  for (let i = 0; i < 8; i++)n = (n & 1) ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0
});
function crc32(a) {
  let c = 0xffffffff;
  for (const b of a) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0
}
function zipStored(files) {
  const chunks = [],
    central = [];
  let offset = 0,
    cdSize = 0;
  for (const [name,
    body] of Object.entries(files)) {
    const n = enc.encode(name),
      b = enc.encode(body),
      crc = crc32(b),
      l = new Uint8Array(30 + n.length),
      lv = new DataView(l.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, b.length, true);
    lv.setUint32(22, b.length, true);
    lv.setUint16(26, n.length, true);
    l.set(n, 30);
    chunks.push(l, b);
    const c = new Uint8Array(46 + n.length),
      cv = new DataView(c.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, b.length, true);
    cv.setUint32(24, b.length, true);
    cv.setUint16(28, n.length, true);
    cv.setUint32(42, offset, true);
    c.set(n, 46);
    central.push(c);
    offset += l.length + b.length;
    cdSize += c.length  
}
  const end = new Uint8Array(22),
    ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, central.length, true);
  ev.setUint16(10, central.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, offset, true);
  const out = new Uint8Array(offset + cdSize + 22);
  let i = 0;
  for (const a of [...chunks,
  ...central,
    end]) {
    out.set(a, i);
    i += a.length  
}
  return out
}
function xlsx(rows) {
  const pre = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    ns = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main',
    rel = 'http://schemas.openxmlformats.org/package/2006/relationships',
    doc = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const cells = rows.map((r, i) => `<row r="${i + 1}">${r.map((v, j) => {
    const ref = String.fromCharCode(65 + j) + (i + 1);
    return typeof v === 'number' && Number.isFinite(v) ? `<c r="${ref}"><v>${v}</v></c>` : `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`  
}).join('')}</row>`).join('');
  return zipStored({
    '[Content_Types].xml': pre + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    '_rels/.rels': pre + `<Relationships xmlns="${rel}"><Relationship Id="rId1" Type="${doc}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': pre + `<workbook xmlns="${ns}" xmlns:r="${doc}"><sheets><sheet name="Rekap belajar" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': pre + `<Relationships xmlns="${rel}"><Relationship Id="rId1" Type="${doc}/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`,
    'xl/worksheets/sheet1.xml': pre + `<worksheet xmlns="${ns}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols><col min="1" max="10" width="22" customWidth="1"/></cols><sheetData>${cells}</sheetData><autoFilter ref="A1:J${rows.length}"/></worksheet>`  
})
}



