/* Real-time 2D fluid simulation (Jos Stam, "Stable Fluids").
   Solves the incompressible Navier-Stokes equations on a grid:
   advect velocity -> project (make divergence-free) -> advect dye. */
(() => {
  const canvas = document.getElementById('fluid');
  const ctx = canvas.getContext('2d');
  const N = 80;                       // grid cells per side
  const S = (N + 2) * (N + 2);
  const IX = (x, y) => x + (N + 2) * y;

  let u = new Float32Array(S), v = new Float32Array(S), u0 = new Float32Array(S), v0 = new Float32Array(S);
  let d = new Float32Array(S), d0 = new Float32Array(S);
  const p = new Float32Array(S), div = new Float32Array(S);

  const small = document.createElement('canvas');
  small.width = small.height = N;
  const sctx = small.getContext('2d');
  const img = sctx.createImageData(N, N);

  // Walls: b=1 flips x velocity, b=2 flips y velocity, b=0 copies the neighbour
  function bounds(b, x) {
    for (let i = 1; i <= N; i++) {
      x[IX(0, i)] = b === 1 ? -x[IX(1, i)] : x[IX(1, i)];
      x[IX(N + 1, i)] = b === 1 ? -x[IX(N, i)] : x[IX(N, i)];
      x[IX(i, 0)] = b === 2 ? -x[IX(i, 1)] : x[IX(i, 1)];
      x[IX(i, N + 1)] = b === 2 ? -x[IX(i, N)] : x[IX(i, N)];
    }
  }

  // Semi-Lagrangian advection: trace each cell backwards and interpolate
  function advect(b, out, src, vx, vy, dt) {
    for (let j = 1; j <= N; j++) for (let i = 1; i <= N; i++) {
      const k = IX(i, j);
      const x = Math.min(N + .5, Math.max(.5, i - dt * vx[k]));
      const y = Math.min(N + .5, Math.max(.5, j - dt * vy[k]));
      const i0 = x | 0, j0 = y | 0, s = x - i0, t = y - j0;
      out[k] = (1 - s) * ((1 - t) * src[IX(i0, j0)] + t * src[IX(i0, j0 + 1)]) +
               s * ((1 - t) * src[IX(i0 + 1, j0)] + t * src[IX(i0 + 1, j0 + 1)]);
    }
    bounds(b, out);
  }

  // Pressure projection (Gauss-Seidel) keeps the fluid incompressible
  function project() {
    for (let j = 1; j <= N; j++) for (let i = 1; i <= N; i++) {
      div[IX(i, j)] = -.5 * (u[IX(i + 1, j)] - u[IX(i - 1, j)] + v[IX(i, j + 1)] - v[IX(i, j - 1)]);
      p[IX(i, j)] = 0;
    }
    bounds(0, div); bounds(0, p);
    for (let n = 0; n < 16; n++) {
      for (let j = 1; j <= N; j++) for (let i = 1; i <= N; i++) {
        p[IX(i, j)] = (div[IX(i, j)] + p[IX(i - 1, j)] + p[IX(i + 1, j)] + p[IX(i, j - 1)] + p[IX(i, j + 1)]) / 4;
      }
      bounds(0, p);
    }
    for (let j = 1; j <= N; j++) for (let i = 1; i <= N; i++) {
      u[IX(i, j)] -= .5 * (p[IX(i + 1, j)] - p[IX(i - 1, j)]);
      v[IX(i, j)] -= .5 * (p[IX(i, j + 1)] - p[IX(i, j - 1)]);
    }
    bounds(1, u); bounds(2, v);
  }

  function splat(cx, cy, fx, fy, amount) {
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      const x = cx + i, y = cy + j;
      if (x < 1 || y < 1 || x > N || y > N) continue;
      const k = IX(x, y), w = Math.exp(-(i * i + j * j) / 3);
      u[k] += fx * w; v[k] += fy * w;
      d[k] = Math.min(1, d[k] + amount * w);
    }
  }

  let last = null;
  addEventListener('pointermove', e => {
    const x = Math.round(e.clientX / innerWidth * N), y = Math.round(e.clientY / innerHeight * N);
    if (last) splat(x, y, (x - last.x) * 2, (y - last.y) * 2, .35);
    last = { x, y };
  });
  addEventListener('pointerdown', e => {
    const x = Math.round(e.clientX / innerWidth * N), y = Math.round(e.clientY / innerHeight * N);
    for (let a = 0; a < 8; a++) {
      const dx = Math.cos(a * Math.PI / 4), dy = Math.sin(a * Math.PI / 4);
      splat(Math.round(x + dx * 3), Math.round(y + dy * 3), dx * 5, dy * 5, .3);
    }
  });

  let t = 0, paused = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function step() {
    const dt = .4;
    t += .012;
    // two slow ambient "pumps" so the fluid keeps moving
    splat(Math.round(N * (.5 + .38 * Math.sin(t))), Math.round(N * .75), Math.cos(t * 1.7) * .5, -.5, .05);
    splat(Math.round(N * (.5 + .38 * Math.cos(t * .8))), Math.round(N * .25), Math.sin(t * 1.3) * .5, .5, .05);

    u0.set(u); v0.set(v);
    advect(1, u, u0, u0, v0, dt);
    advect(2, v, v0, u0, v0, dt);
    project();
    d0.set(d);
    advect(0, d, d0, u, v, dt);
    for (let k = 0; k < S; k++) { u[k] *= .995; v[k] *= .995; d[k] *= .988; }
  }

  function draw() {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const a = d[IX(i + 1, j + 1)], o = (j * N + i) * 4;
      img.data[o] = 30 + a * 70;
      img.data[o + 1] = 100 + a * 140;
      img.data[o + 2] = 200 + a * 55;
      img.data[o + 3] = Math.min(230, a * 600);
    }
    sctx.putImageData(img, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(small, 0, 0, canvas.width, canvas.height);
  }

  function resize() { canvas.width = innerWidth / 2; canvas.height = innerHeight / 2; draw(); }
  addEventListener('resize', resize);
  resize();

  (function loop() {
    if (!paused && !document.hidden) { step(); draw(); }
    requestAnimationFrame(loop);
  })();

  window.Fluid = {
    burst() { for (let i = 1; i < 8; i++) splat(Math.round(N * i / 8), N - 4, 0, -9, .8); },
    toggle() { paused = !paused; return paused; },
    isPaused: () => paused
  };
})();
