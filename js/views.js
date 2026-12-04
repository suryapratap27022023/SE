/* Views: each function returns the HTML for one page. */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const me = () => db.users.find(u => u.id === db.session) || null;
const byId = (list, id) => db[list].find(x => x.id === id);
const nameOf = id => byId('users', id)?.name || 'Unknown';
const money = n => '₹' + (n / 100000).toFixed(1) + ' LPA';
const stars = n => '★'.repeat(n) + '☆'.repeat(5 - n);
const companies = () => db.users.filter(u => u.role === 'company');
const STAGES = ['Applied', 'Shortlisted', 'Interview', 'Hired', 'Rejected'];
const REASONS = {
  joined: ['Learning opportunity', 'Salary and benefits', 'Work culture', 'Career growth', 'Location / remote work', 'Company mission', 'Other'],
  left: ['Career growth', 'Better salary', 'Work-life balance', 'Management', 'Relocation', 'Higher studies', 'Layoff / contract ended', 'Other']
};
const options = (list, selected) => list.map(o => `<option ${o === selected ? 'selected' : ''}>${esc(o)}</option>`).join('');
const companyOptions = () => companies().map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('');
const tank = (value, level, label) => `<div class="tank"><div class="glass"><span class="water" style="--level:${Math.min(95, level)}%"></span><b>${value}</b></div>${label}</div>`;
const empty = text => `<p class="card muted">${text}</p>`;

function matchScore(job, user) {
  if (!user || user.role !== 'seeker') return null;
  const mine = (user.skills || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
  const need = job.skills.toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
  return need.length ? Math.round(need.filter(s => mine.includes(s)).length / need.length * 100) : 0;
}

function jobCard(j) {
  const u = me(), score = matchScore(j, u);
  const saved = u?.saved?.includes(j.id);
  return `<article class="card">
    <h3>${esc(j.title)}</h3>
    <a href="#/company/${j.companyId}">${esc(nameOf(j.companyId))}</a>
    <p class="muted">${esc(j.location)} · ${esc(j.mode)} · ${money(j.salary)}</p>
    <div class="row"><span class="tag">${esc(j.type)}</span><span class="tag">${j.exp}+ yrs</span>
      ${score !== null ? `<span class="tag good">${score}% skill match</span>` : ''}
      ${j.open ? '' : '<span class="tag bad">Closed</span>'}</div>
    <div class="row"><button class="btn small" data-act="view-job" data-id="${j.id}">Details</button>
      ${u?.role === 'seeker' ? `<button class="btn small" data-act="save-job" data-id="${j.id}">${saved ? '♥ Saved' : '♡ Save'}</button>` : ''}</div>
  </article>`;
}

function storyCard(s) {
  const u = me();
  return `<article class="card">
    <div class="row between"><h3>${esc(s.title)}</h3><span>${stars(s.rating)}</span></div>
    <p class="muted">${s.anonymous ? 'Anonymous' : esc(s.author)} · <a href="#/company/${s.companyId}">${esc(nameOf(s.companyId))}</a> · ${s.date}</p>
    <div class="row"><span class="tag ${s.kind === 'joined' ? 'good' : 'bad'}">Why I ${s.kind}</span><span class="tag">${esc(s.reason)}</span></div>
    <p>${esc(s.text)}</p>
    ${s.reply ? `<p class="muted"><b>Company reply:</b> ${esc(s.reply)}</p>` : ''}
    <div class="row">
      ${u?.id === s.companyId && !s.reply ? `<button class="btn small" data-act="reply-story" data-id="${s.id}">Reply</button>` : ''}
      ${u?.id === s.userId ? `<button class="btn small" data-act="delete-story" data-id="${s.id}">Delete</button>` : ''}
    </div>
  </article>`;
}

function reviewCard(r) {
  const u = me(), mine = u?.id === r.employeeId;
  return `<article class="card">
    <div class="row between"><h3>${esc(nameOf(r.employeeId))} · ${esc(r.role)}</h3><span>${stars(r.rating)}</span></div>
    <p class="muted">Written by ${esc(nameOf(r.companyId))} · ${r.date}</p>
    <p>${esc(r.text)}</p>
    ${r.response ? `<p class="muted"><b>Employee response:</b> ${esc(r.response)}</p>` : ''}
    <div class="row"><span class="tag">${esc({ pending: 'Awaiting employee approval', approved: 'Approved by employee', declined: 'Declined by employee' }[r.status])}</span>
      ${mine && r.status !== 'approved' ? `<button class="btn small" data-act="review-status" data-id="${r.id}" data-v="approved">Approve</button>` : ''}
      ${mine && r.status !== 'declined' ? `<button class="btn small" data-act="review-status" data-id="${r.id}" data-v="declined">${r.status === 'approved' ? 'Hide' : 'Decline'}</button>` : ''}
      ${mine ? `<button class="btn small" data-act="review-respond" data-id="${r.id}">Respond</button>` : ''}
      ${u?.id === r.companyId ? `<button class="btn small" data-act="delete-review" data-id="${r.id}">Delete</button>` : ''}
    </div>
  </article>`;
}

const views = {
  home() {
    const open = db.jobs.filter(j => j.open);
    return `<section class="hero"><h1>Let your career flow</h1>
      <p class="muted">Find jobs, hear why people joined or left, and build a trusted work history.</p>
      <div class="row" style="justify-content:center"><a class="btn primary" href="#/jobs">Browse jobs</a><a class="btn" href="#/stories">Read career stories</a></div></section>
      <div class="tanks">${tank(open.length, open.length * 12, 'Open jobs')}${tank(companies().length, companies().length * 20, 'Companies')}${tank(db.stories.length, db.stories.length * 15, 'Career stories')}</div>
      <h2>Latest jobs</h2><div class="grid">${open.slice(-3).reverse().map(jobCard).join('') || empty('No open jobs yet.')}</div>`;
  },

  jobs() {
    const places = [...new Set(db.jobs.map(j => j.location))];
    return `<h1>Jobs</h1>
      <form class="filters" id="filters">
        <input name="q" placeholder="Search title, skill, company" aria-label="Search">
        <select name="location" aria-label="Location"><option value="">All locations</option>${options(places)}</select>
        <select name="type" aria-label="Job type"><option value="">All types</option>${options(['Full-time', 'Part-time', 'Internship', 'Contract'])}</select>
        <select name="mode" aria-label="Work mode"><option value="">Any work mode</option>${options(['On-site', 'Hybrid', 'Remote'])}</select>
        <select name="sort" aria-label="Sort"><option value="new">Newest first</option><option value="pay">Highest salary</option></select>
      </form>
      <div class="grid" id="results"></div>`;
  },

  companies() {
    return `<h1>Companies</h1><div class="grid">${companies().map(c => {
      const st = db.stories.filter(s => s.companyId === c.id);
      const avg = st.length ? (st.reduce((a, s) => a + s.rating, 0) / st.length).toFixed(1) + ' ★' : 'No ratings';
      return `<article class="card"><h3><a href="#/company/${c.id}">${esc(c.name)}</a></h3><p class="muted">${esc(c.location)} · ${avg}</p><p>${esc(c.about)}</p></article>`;
    }).join('')}</div>`;
  },

  company(id) {
    const c = byId('users', id);
    if (!c || c.role !== 'company') return empty('Company not found.');
    const st = db.stories.filter(s => s.companyId === id);
    const rv = db.reviews.filter(r => r.companyId === id && r.status === 'approved');
    const joined = st.filter(s => s.kind === 'joined').length;
    const pct = st.length ? Math.round(joined / st.length * 100) : 0;
    return `<h1>${esc(c.name)}</h1><p class="muted">${esc(c.location)}</p><p>${esc(c.about)}</p>
      ${st.length ? `<div class="tanks">${tank(joined, pct, '"Why I joined"')}${tank(st.length - joined, 100 - pct, '"Why I left"')}</div>` : ''}
      <h2>Open jobs</h2><div class="grid">${db.jobs.filter(j => j.companyId === id && j.open).map(jobCard).join('') || empty('No open jobs.')}</div>
      <h2>Career stories</h2>${st.map(storyCard).join('') || empty('No stories yet.')}
      <h2>What the company says about its people</h2>${rv.map(reviewCard).join('') || empty('No approved write-ups yet.')}`;
  },

  stories() {
    const u = me();
    return `<h1>Career stories</h1><p class="muted">Why people joined a company, and why they left.</p>
      ${u?.role === 'seeker' ? `<form class="card" id="storyForm"><h3>Share your experience</h3>
        <label>Company<select name="companyId">${companyOptions()}</select></label>
        <label>This story is about<select name="kind" id="kind"><option value="joined">Why I joined</option><option value="left">Why I left</option></select></label>
        <label>Main reason<select name="reason" id="reason">${options(REASONS.joined)}</select></label>
        <label>Headline<input name="title" required maxlength="80"></label>
        <label>Your experience<textarea name="text" required rows="4" maxlength="1500"></textarea></label>
        <label>Rating<select name="rating"><option>5</option><option>4</option><option>3</option><option>2</option><option>1</option></select></label>
        <label><input type="checkbox" name="anonymous" style="width:auto"> Post anonymously</label>
        <div class="row"><button class="btn primary">Publish story</button></div></form>`
      : empty(u ? 'Only job seeker accounts can post stories.' : '<a href="#/login">Log in as a job seeker</a> to share your story.')}
      <div class="filters"><select id="storyFilter" aria-label="Filter stories"><option value="">All stories</option><option value="joined">Why people joined</option><option value="left">Why people left</option></select></div>
      <div id="storyList">${[...db.stories].reverse().map(storyCard).join('') || empty('No stories yet.')}</div>`;
  },

  login() {
    return `<div class="grid">
      <form class="card" id="loginForm"><h2>Log in</h2>
        <label>Email<input name="email" type="email" required></label>
        <label>Password<input name="password" type="password" required></label>
        <div class="row"><button class="btn primary">Log in</button></div>
        <p class="muted">Demo seeker: asha@demo.com<br>Demo company: hr@aquatech.demo<br>Password for both: demo123</p></form>
      <form class="card" id="registerForm"><h2>Create account</h2>
        <label>I am a<select name="role"><option value="seeker">Job seeker</option><option value="company">Company</option></select></label>
        <label>Name<input name="name" required></label>
        <label>Email<input name="email" type="email" required></label>
        <label>Password (6+ characters, use a throwaway one)<input name="password" type="password" minlength="6" required></label>
        <div class="row"><button class="btn primary">Register</button></div></form></div>`;
  },

  dashboard() {
    const u = me();
    if (!u) return views.login();
    return u.role === 'company' ? companyDashboard(u) : seekerDashboard(u);
  }
};

function seekerDashboard(u) {
  const apps = db.applications.filter(a => a.userId === u.id);
  const fields = ['headline', 'skills', 'experience', 'education', 'resume'];
  const done = Math.round(fields.filter(f => u[f]).length / fields.length * 100);
  return `<h1>Hi, ${esc(u.name)}</h1>
    <div class="tanks">${tank(done + '%', done, 'Profile complete')}${tank(apps.length, apps.length * 20, 'Applications')}${tank((u.saved || []).length, (u.saved || []).length * 20, 'Saved jobs')}</div>
    <h2>My applications</h2>${apps.map(a => {
      const j = byId('jobs', a.jobId);
      return `<div class="card"><h3>${esc(j?.title || 'Removed job')}</h3><p class="muted">${esc(j ? nameOf(j.companyId) : '')} · Applied ${a.date}</p>
        <div class="row between"><span class="tag ${a.status === 'Rejected' ? 'bad' : 'good'}">${a.status}</span><button class="btn small" data-act="withdraw" data-id="${a.id}">Withdraw</button></div></div>`;
    }).join('') || empty('No applications yet. <a href="#/jobs">Browse jobs</a>.')}
    <h2>Saved jobs</h2><div class="grid">${db.jobs.filter(j => u.saved?.includes(j.id)).map(jobCard).join('') || empty('Nothing saved yet.')}</div>
    <h2>What companies wrote about me</h2>${db.reviews.filter(r => r.employeeId === u.id).map(reviewCard).join('') || empty('No write-ups yet.')}
    <h2>My profile</h2><form class="card" id="profileForm">
      <label>Name<input name="name" required value="${esc(u.name)}"></label>
      <label>Headline<input name="headline" value="${esc(u.headline)}"></label>
      <label>Skills (comma separated)<input name="skills" value="${esc(u.skills)}"></label>
      <label>Experience<textarea name="experience" rows="3">${esc(u.experience)}</textarea></label>
      <label>Education<input name="education" value="${esc(u.education)}"></label>
      <label>Resume link<input name="resume" type="url" value="${esc(u.resume)}"></label>
      <div class="row"><button class="btn primary">Save profile</button></div></form>`;
}

function companyDashboard(u) {
  const jobs = db.jobs.filter(j => j.companyId === u.id);
  const apps = db.applications.filter(a => jobs.some(j => j.id === a.jobId));
  const hired = apps.filter(a => a.status === 'Hired');
  const seekers = db.users.filter(x => x.role === 'seeker');
  return `<h1>${esc(u.name)}</h1>
    <div class="tanks">${tank(jobs.filter(j => j.open).length, jobs.length * 20, 'Open jobs')}${tank(apps.length, apps.length * 15, 'Applicants')}${tank(hired.length, hired.length * 25, 'Hired')}</div>
    <h2>Applicants</h2>${apps.map(a => {
      const s = byId('users', a.userId);
      return `<div class="card"><h3>${esc(s.name)} → ${esc(byId('jobs', a.jobId).title)}</h3>
        <p class="muted">${esc(s.email)} · ${esc(s.headline)} · Skills: ${esc(s.skills)}</p>
        <p class="muted">Experience: ${esc(s.experience)} · Education: ${esc(s.education)}</p>
        <p>${esc(a.cover)}</p>
        ${/^https?:\/\//i.test(s.resume || '') ? `<a href="${esc(s.resume)}" target="_blank" rel="noopener">Resume</a>` : ''}
        <label>Status<select data-status="${a.id}">${options(STAGES, a.status)}</select></label></div>`;
    }).join('') || empty('No applicants yet.')}
    <h2>My job posts</h2>${jobs.map(j => `<div class="card row between"><span><b>${esc(j.title)}</b> <span class="tag">${j.open ? 'Open' : 'Closed'}</span></span>
      <span class="row"><button class="btn small" data-act="toggle-job" data-id="${j.id}">${j.open ? 'Close' : 'Reopen'}</button><button class="btn small" data-act="delete-job" data-id="${j.id}">Delete</button></span></div>`).join('') || empty('No jobs posted.')}
    <h2>Post a job</h2><form class="card" id="jobForm">
      <label>Title<input name="title" required></label>
      <label>Location<input name="location" required></label>
      <label>Type<select name="type">${options(['Full-time', 'Part-time', 'Internship', 'Contract'])}</select></label>
      <label>Work mode<select name="mode">${options(['On-site', 'Hybrid', 'Remote'])}</select></label>
      <label>Salary (₹ per year)<input name="salary" type="number" min="0" required></label>
      <label>Minimum experience (years)<input name="exp" type="number" min="0" value="0" required></label>
      <label>Skills (comma separated)<input name="skills" required></label>
      <label>Description<textarea name="description" rows="3" required></textarea></label>
      <div class="row"><button class="btn primary">Post job</button></div></form>
    <h2>Write about an employee</h2>
    <p class="muted">The employee must approve a write-up before it appears publicly.</p>
    <form class="card" id="reviewForm">
      <label>Employee (registered job seeker)<select name="employeeId">${seekers.map(s => `<option value="${s.id}">${esc(s.name)} (${esc(s.email)})</option>`).join('')}</select></label>
      <label>Their role<input name="role" required></label>
      <label>Rating<select name="rating"><option>5</option><option>4</option><option>3</option><option>2</option><option>1</option></select></label>
      <label>About their work<textarea name="text" rows="4" required maxlength="1500"></textarea></label>
      <div class="row"><button class="btn primary">Send for approval</button></div></form>
    <h2>My write-ups</h2>${db.reviews.filter(r => r.companyId === u.id).map(reviewCard).join('') || empty('None yet.')}
    <h2>Stories about us</h2>${db.stories.filter(s => s.companyId === u.id).map(storyCard).join('') || empty('None yet.')}
    <h2>Company profile</h2><form class="card" id="profileForm">
      <label>Name<input name="name" required value="${esc(u.name)}"></label>
      <label>Location<input name="location" value="${esc(u.location)}"></label>
      <label>About<textarea name="about" rows="3">${esc(u.about)}</textarea></label>
      <div class="row"><button class="btn primary">Save profile</button></div></form>`;
}
