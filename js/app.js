/* App: routing and every user action. */
const $ = s => document.querySelector(s);
const app = $('#app'), modal = $('#modal');
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const today = () => new Date().toLocaleDateString('en-CA');

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove('show'), 2600);
}

function route() {
  const [, page = 'home', id] = location.hash.split('/');
  const name = Object.hasOwn(views, page) ? page : 'home';
  const u = me();
  const links = [['home', 'Home'], ['jobs', 'Jobs'], ['companies', 'Companies'], ['stories', 'Career stories'], u ? ['dashboard', 'Dashboard'] : ['login', 'Log in']];
  $('#nav').innerHTML = links.map(([k, label]) => `<a href="#/${k}" class="${k === name ? 'active' : ''}">${label}</a>`).join('')
    + (u ? '<button class="btn small" data-act="logout">Log out</button>' : '');
  app.innerHTML = views[name](id);
  if (name === 'jobs') filterJobs();
}

function refresh() { const y = scrollY; save(); route(); scrollTo(0, y); }
function go(hash) { save(); if (location.hash === hash) route(); else location.hash = hash; }

function filterJobs() {
  const form = $('#filters');
  if (!form) return;
  const f = Object.fromEntries(new FormData(form));
  const q = f.q.trim().toLowerCase();
  const list = db.jobs.filter(j => j.open
    && (!q || `${j.title} ${j.skills} ${nameOf(j.companyId)}`.toLowerCase().includes(q))
    && ['location', 'type', 'mode'].every(k => !f[k] || j[k] === f[k]))
    .sort((a, b) => f.sort === 'pay' ? b.salary - a.salary : b.posted.localeCompare(a.posted));
  $('#results').innerHTML = list.map(jobCard).join('') || empty('No jobs match these filters.');
}

function showJob(id) {
  const j = byId('jobs', id), u = me();
  const applied = db.applications.some(a => a.jobId === id && a.userId === u?.id);
  let action = '<p><a href="#/login" data-act="close">Log in as a job seeker</a> to apply.</p>';
  if (u?.role === 'company') action = '<p class="muted">Company accounts cannot apply.</p>';
  if (u?.role === 'seeker') action = !j.open ? '<p class="muted">This job is closed.</p>'
    : applied ? '<p class="tag good">You have applied</p>'
    : `<form id="applyForm" data-job="${j.id}"><label>Cover note<textarea name="cover" rows="3" required></textarea></label><div class="row"><button class="btn primary">Apply now</button></div></form>`;
  modal.innerHTML = `<h2 style="margin-top:0">${esc(j.title)}</h2>
    <p class="muted">${esc(nameOf(j.companyId))} · ${esc(j.location)} · ${esc(j.mode)} · ${money(j.salary)}</p>
    <p>${esc(j.description)}</p><p><b>Skills:</b> ${esc(j.skills)}</p><p><b>Experience:</b> ${j.exp}+ years</p>
    ${action}<div class="row"><button class="btn small" data-act="close">Close</button></div>`;
  modal.showModal();
}

const actions = {
  close: () => modal.close(),
  logout: () => { db.session = null; go('#/home'); },
  'view-job': showJob,
  'save-job': id => {
    const u = me();
    u.saved = u.saved || [];
    u.saved = u.saved.includes(id) ? u.saved.filter(x => x !== id) : [...u.saved, id];
    if (location.hash.startsWith('#/jobs')) { save(); filterJobs(); } else refresh();
  },
  withdraw: id => { if (confirm('Withdraw this application?')) { db.applications = db.applications.filter(a => a.id !== id); refresh(); } },
  'toggle-job': id => { const j = byId('jobs', id); j.open = !j.open; refresh(); },
  'delete-job': id => {
    if (!confirm('Delete this job and its applications?')) return;
    db.jobs = db.jobs.filter(j => j.id !== id);
    db.applications = db.applications.filter(a => a.jobId !== id);
    db.users.forEach(u => { if (u.saved) u.saved = u.saved.filter(x => x !== id); });
    refresh();
  },
  'delete-story': id => { if (confirm('Delete this story?')) { db.stories = db.stories.filter(s => s.id !== id); refresh(); } },
  'reply-story': id => { const text = prompt('Your public reply:'); if (text?.trim()) { byId('stories', id).reply = text.trim(); refresh(); } },
  'review-status': (id, el) => { byId('reviews', id).status = el.dataset.v; refresh(); },
  'review-respond': id => { const text = prompt('Your response:'); if (text?.trim()) { byId('reviews', id).response = text.trim(); refresh(); } },
  'delete-review': id => { if (confirm('Delete this write-up?')) { db.reviews = db.reviews.filter(r => r.id !== id); refresh(); } }
};

const forms = {
  loginForm(data) {
    const u = db.users.find(x => x.email === data.email.trim().toLowerCase() && x.password === data.password);
    if (!u) return toast('Wrong email or password');
    db.session = u.id;
    go('#/dashboard');
  },
  registerForm(data) {
    const email = data.email.trim().toLowerCase();
    if (db.users.some(x => x.email === email)) return toast('That email is already registered');
    const base = data.role === 'company' ? { about: '', location: '' } : { headline: '', skills: '', experience: '', education: '', resume: '', saved: [] };
    const u = { id: uid('u'), ...base, ...data, name: data.name.trim(), email };
    db.users.push(u);
    db.session = u.id;
    go('#/dashboard');
  },
  profileForm(data) { Object.assign(me(), data); refresh(); toast('Profile saved'); },
  jobForm(data) {
    db.jobs.push({ id: uid('j'), companyId: me().id, ...data, salary: Number(data.salary), exp: Number(data.exp), open: true, posted: today() });
    refresh(); toast('Job posted'); Fluid.burst();
  },
  applyForm(data, form) {
    db.applications.push({ id: uid('a'), jobId: form.dataset.job, userId: me().id, cover: data.cover, status: 'Applied', date: today() });
    modal.close(); refresh(); toast('Application sent'); Fluid.burst();
  },
  storyForm(data) {
    const u = me();
    db.stories.push({ id: uid('st'), userId: u.id, author: u.name, ...data, rating: Number(data.rating), anonymous: data.anonymous === 'on', date: today(), reply: '' });
    refresh(); toast('Story published'); Fluid.burst();
  },
  reviewForm(data) {
    if (!data.employeeId) return toast('No job seeker selected');
    db.reviews.push({ id: uid('r'), companyId: me().id, ...data, rating: Number(data.rating), status: 'pending', response: '', date: today() });
    refresh(); toast('Sent to the employee for approval');
  }
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (el) actions[el.dataset.act](el.dataset.id, el);
});

document.addEventListener('submit', e => {
  e.preventDefault();
  const handler = forms[e.target.id];
  if (handler) handler(Object.fromEntries(new FormData(e.target)), e.target);
});

document.addEventListener('input', e => { if (e.target.closest('#filters')) filterJobs(); });

document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.status) { byId('applications', t.dataset.status).status = t.value; refresh(); toast('Status updated'); }
  if (t.id === 'kind') $('#reason').innerHTML = options(REASONS[t.value]);
  if (t.id === 'storyFilter') $('#storyList').innerHTML = db.stories.filter(s => !t.value || s.kind === t.value).reverse().map(storyCard).join('') || empty('No stories yet.');
});

$('#menuBtn').onclick = () => $('#nav').classList.toggle('open');
$('#nav').addEventListener('click', e => { if (e.target.closest('a')) $('#nav').classList.remove('open'); });
const labelFluid = () => $('#fluidToggle').textContent = Fluid.isPaused() ? 'Play fluid' : 'Pause fluid';
$('#fluidToggle').onclick = () => { Fluid.toggle(); labelFluid(); };
labelFluid();
$('#themeToggle').onclick = () => {
  const r = document.documentElement;
  r.dataset.theme = r.dataset.theme === 'light' ? 'dark' : 'light';
};
$('#resetData').onclick = () => {
  if (!confirm('Erase all changes and restore the demo data?')) return;
  db = seed(); save(); go('#/home');
};

addEventListener('hashchange', () => { if (modal.open) modal.close(); route(); scrollTo(0, 0); });
route();
