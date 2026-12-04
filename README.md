# FlowHire: a job portal with fluid mechanics

Group project built with plain HTML, CSS and JavaScript. No installation or libraries.

## Run
Unzip, then open `index.html` in Chrome, Edge or Firefox.

Demo logins (password `demo123`):
- Job seeker: `asha@demo.com`
- Company: `hr@aquatech.demo` or `hr@vortex.demo`

## Features
- **Job seekers:** register, profile, search/filter/sort jobs, skill match, save, apply, track status, withdraw
- **Companies:** register, profile, post/close/delete jobs, review applicants, update status
- **Career stories:** why someone joined or left, with reason, rating, anonymous option and company reply
- **Employee write-ups:** companies write about employees; public only after the employee approves
- **Interface:** responsive, light/dark, pause fluid, reduced-motion support

## Fluid mechanics (`js/fluid.js`)
The background solves the incompressible Navier-Stokes equations on an 80x80 grid
using Jos Stam's "Stable Fluids" method.

1. Momentum: du/dt = -(u . grad)u - grad(p)/rho + f
2. Incompressibility: div(u) = 0

| Step | Code | What it does |
|---|---|---|
| Add force and dye | `splat` | Mouse movement pushes the fluid |
| Advection | `advect` | Traces each cell backwards and interpolates (stable) |
| Pressure projection | `project` | Gauss-Seidel solve of laplacian(p) = div(u), then subtracts grad(p) |
| Walls | `bounds` | Reflects the velocity component normal to a wall |

Simplifications: there is no explicit viscosity step (damping and interpolation
smooth the flow), and density and units are arbitrary. It is a visual model, not
an engineering solver. The wave buttons and water tanks are CSS animations.

## Suggested team split (4 members)
| Member | Part | Files |
|---|---|---|
| 1 | UI and responsive design | `index.html`, `css/style.css` |
| 2 | Fluid simulation | `js/fluid.js` |
| 3 | Pages and data model | `js/views.js`, `js/data.js` |
| 4 | Actions, testing, report | `js/app.js`, `README.md` |

## Limitations
This is a front-end demo. Data stays in one browser's localStorage, passwords are
stored as plain text, and roles are not securely enforced. Use fictional data only.
A real portal needs a server, database, secure authentication, content moderation
and a privacy policy, especially for statements about named people and companies.
