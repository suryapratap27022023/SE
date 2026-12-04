/* Data layer: seed data + localStorage. All people and companies are fictional. */
const KEY = 'flowhire_v1';

function seed() {
  const company = (id, name, email, about, location) => ({ id, role: 'company', name, email, password: 'demo123', about, location });
  const job = (id, companyId, title, location, type, mode, salary, exp, skills, description) =>
    ({ id, companyId, title, location, type, mode, salary, exp, skills, description, open: true, posted: '2026-11-' + (10 + id.length + Number(id.slice(1))) });
  return {
    session: null,
    users: [
      company('c1', 'AquaTech Labs', 'hr@aquatech.demo', 'Water-quality sensors and analytics.', 'Bengaluru'),
      company('c2', 'Vortex Studios', 'hr@vortex.demo', 'Design and web development studio.', 'Pune'),
      { id: 's1', role: 'seeker', name: 'Asha Verma', email: 'asha@demo.com', password: 'demo123', headline: 'Front-end developer', skills: 'HTML, CSS, JavaScript', experience: '2 years building web apps', education: 'B.Tech, Computer Science', resume: '', saved: [] }
    ],
    jobs: [
      job('j1', 'c1', 'Frontend Developer', 'Bengaluru', 'Full-time', 'Hybrid', 900000, 2, 'HTML, CSS, JavaScript', 'Build dashboards for live sensor data.'),
      job('j2', 'c1', 'Data Analyst', 'Bengaluru', 'Full-time', 'On-site', 800000, 1, 'SQL, Python, Excel', 'Turn water-quality readings into reports.'),
      job('j3', 'c2', 'UI/UX Designer', 'Pune', 'Full-time', 'Remote', 750000, 1, 'Figma, Prototyping', 'Design interfaces for client products.'),
      job('j4', 'c2', 'Web Development Intern', 'Pune', 'Internship', 'Remote', 180000, 0, 'HTML, CSS', 'Learn by shipping real websites.')
    ],
    applications: [],
    stories: [
      { id: 'st1', userId: 's1', author: 'Asha Verma', companyId: 'c2', kind: 'left', reason: 'Career growth', title: 'Left to work on bigger products', text: 'Supportive team, but projects were short and I wanted long-term ownership.', rating: 4, anonymous: false, date: '2026-10-02', reply: '' }
    ],
    reviews: [
      { id: 'r1', companyId: 'c2', employeeId: 's1', role: 'Junior Developer', rating: 5, text: 'Reliable, learns quickly and helps teammates.', status: 'approved', response: '', date: '2026-10-05' }
    ]
  };
}

let db;
try { db = JSON.parse(localStorage.getItem(KEY)) || seed(); } catch (e) { db = seed(); }

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); }
  catch (e) { console.warn('Could not save data', e); }
}
