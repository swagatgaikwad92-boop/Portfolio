(() => {
  "use strict";

  /* Which fingertip glows: "thumb", "index", "middle", "ring" or "pinky" */
  const GLOW_FINGER = "index";

  const $ = (s) => document.querySelector(s);
  const L = {};
  document.querySelectorAll(".layer").forEach((el) => (L[el.dataset.k] = el));

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = (t) => t * t * (3 - 2 * t);
  const out = (t) => 1 - Math.pow(1 - t, 3);
  const lerp = (a, b, t) => a + (b - a) * t;
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /* width / height of each cut-out, so layout never shifts while loading */
  const AR = { sky: 2720 / 1530, sun: 1603 / 1479, colA: 458 / 1411, colB: 603 / 1456, ban1: 755 / 1300, ban2: 775 / 1318,
    platform: 2379 / 622, emperor: 1422 / 1388, audience: 2720 / 887, hand: 1425 / 2179 };
  /* points on the hand image, as fractions of its size */
  const TIPS = { thumb: [0.052, 0.403], index: [0.342, 0.086], middle: [0.571, 0.034], ring: [0.752, 0.092], pinky: [0.942, 0.236], palm: [0.55, 0.64] };

  /* ---------- cinematic typography ---------- */
  const welcome = $("#welcome"), portfolio = $("#portfolio");

  function letters(parent, text, n = 0) {
    [...text].forEach((c) => {
      const s = document.createElement("span");
      s.className = "ch";
      s.dataset.c = s.textContent = c;
      s._i = n++;
      parent.appendChild(s);
    });
    return n;
  }
  function setWords(el, lines, kicker) {
    el.textContent = "";
    let n = 0;
    lines.forEach((word, i) => {
      const line = document.createElement("span");
      line.className = kicker && i === 0 ? "line kicker" : "line";
      line.setAttribute("aria-hidden", "true");
      n = letters(line, word, n);
      el.appendChild(line);
    });
  }
  letters($("#startBtn .word"), "START");

  function fit(el, maxW, maxH) {
    el.style.fontSize = "100px";
    const lines = [...el.children];
    const w = Math.max(...lines.map((l) => l.offsetWidth));
    const h = lines.reduce((a, l) => a + l.offsetHeight, 0);
    el.style.fontSize = 100 * Math.min(maxW / w, maxH / h) + "px";
  }

  /* ---------- scraps ---------- */
  function makeScraps(parent, n) {
    const cols = ["#f5ead0", "#f2b21b", "#c4161c", "#2945d4", "#e7ddc7"];
    return Array.from({ length: n }, (_, i) => {
      const el = document.createElement("i");
      const d = { el, x: rnd(), y: rnd(), s: 10 + rnd() * 24, r: rnd() * 360, depth: 0.3 + rnd() };
      el.style.cssText = `width:${d.s}px;height:${d.s * (0.6 + rnd() * 0.6)}px;--c:${cols[i % cols.length]}`;
      parent.appendChild(el);
      return d;
    });
  }
  const scraps = makeScraps($("#scraps"), 12);
  const bits = makeScraps($("#bits"), 16);
  const shards = makeScraps($("#shards"), 30);

  /* ---------- layout ---------- */
  let W = 0, H = 0, portrait = true, G = {};
  const apps = [...document.querySelectorAll(".app")];
  const stage = $("#stage");

  function size(el, w, ar) { el.style.width = w + "px"; el.style.height = w / ar + "px"; return { w, h: w / ar }; }
  /* place a layer by its centre */
  function put(el, d, cx, cy, s = 1, r = 0, flip = 1) {
    el.style.transform = `translate3d(${cx - d.w / 2}px,${cy - d.h / 2}px,0) scale(${s * flip},${s}) rotate(${r}deg)`;
  }

  function layout() {
    W = stage.clientWidth; H = stage.clientHeight;
    portrait = W / H < 0.9;

    const skyH = Math.max(H * 1.24, (W * 1.2) / AR.sky);
    G.sky = size(L.sky, skyH * AR.sky, AR.sky);
    const empW = portrait ? Math.min(W * 1.1, H * 0.56 * AR.emperor) : H * 0.68 * AR.emperor;
    G.emp = size(L.emperor, empW, AR.emperor);
    G.plat = size(L.platform, portrait ? Math.max(W * 1.55, empW * 1.35) : Math.max(empW * 1.9, W * 0.74), AR.platform);
    G.platBottom = H * (portrait ? 0.87 : 1.04);
    G.aud = size(L.audience, portrait ? Math.max(W * 1.8, H * 0.85) : Math.max(W * 1.05, H * 1.2), AR.audience);
    size(L.audSoft, G.aud.w, AR.audience);
    G.sun = size(L.sun, Math.min(empW * 0.95, H * 0.55), AR.sun);

    const colH = H * (portrait ? 0.82 : 1.06);
    G.col = size(L.colL, colH * AR.colB, AR.colB); size(L.colR, G.col.w, AR.colB);
    G.colIn = size(L.colInL, colH * 0.72 * AR.colA, AR.colA); size(L.colInR, G.colIn.w, AR.colA);
    const banW = portrait ? Math.min(W * 0.22, H * 0.13) : Math.min(W * 0.11, H * 0.22);
    G.ban = size(L.banL, banW, AR.ban1); size(L.banR, banW, AR.ban1);
    G.ban2 = size(L.ban2L, banW * 0.66, AR.ban2); size(L.ban2R, banW * 0.66, AR.ban2);

    const handW = portrait ? Math.min(W * 0.84, H * 0.72 * AR.hand) : H * 0.78 * AR.hand;
    G.hand = size(L.hand, handW, AR.hand);
    const hx = (W - handW) / 2, hy = H - G.hand.h + 2;
    put(L.hand, G.hand, hx + handW / 2, hy + G.hand.h / 2);
    const at = (k) => [hx + TIPS[k][0] * handW, hy + TIPS[k][1] * G.hand.h];

    const icon = Math.max(38, Math.min(68, handW * 0.14));
    apps.forEach((a) => {
      const k = a.dataset.tip, [x, y] = at(k);
      const dx = { thumb: -0.25, index: -0.5, middle: 0, ring: 0.28, pinky: 0.3 }[k] * icon;
      a.style.width = a.style.height = icon + "px";
      a._x = Math.min(W - icon - 8, Math.max(8, x + dx - icon / 2));
      a._y = y - icon * (k === GLOW_FINGER ? 1.5 : 1.22);
    });
    const gs = handW * 0.25, [px, py] = at("palm");
    const gh = $("#gh");
    gh.style.cssText = `width:${gs}px;height:${gs}px;transform:translate(${px - gs / 2}px,${py - gs / 2}px)`;
    const [tx, ty] = at(GLOW_FINGER);
    const tipY = ty + handW * 0.035;
    $("#glow").style.transform = `translate(${tx}px,${tipY}px)`;
    $("#tip").style.transform = `translate(${tx}px,${tipY}px)`;

    setWords(welcome, portrait ? ["WEL", "COME"] : ["WELCOME"]);
    const l = welcome.querySelectorAll(".ch")[2];
    const hi = document.createElement("span");
    hi.className = "hindi"; hi.lang = "hi"; hi.textContent = "स्वागत";
    l.appendChild(hi);
    setWords(portfolio, portrait ? ["MY", "PORT", "FOLIO"] : ["MY", "PORTFOLIO"], true);
    fit(welcome, W * 0.88, H * 0.66);
    fit(portfolio, W * 0.86, H * 0.78);
    /* the camera flies through the hole of the O */
    const o = welcome.querySelectorAll(".ch")[4];
    const ox = o.offsetParent === welcome ? o.offsetLeft : o.offsetLeft + o.parentNode.offsetLeft;
    const oy = o.offsetParent === welcome ? o.offsetTop : o.offsetTop + o.parentNode.offsetTop;
    welcome.style.transformOrigin = `${ox + o.offsetWidth / 2}px ${oy + o.offsetHeight / 2}px`;
    G.hole = [ox + o.offsetWidth / 2, oy + o.offsetHeight / 2];
  }

  /* ---------- camera ---------- */
  function imperial(p) {
    const m = reduced ? 0 : 1;
    const c = ease(seg(p, 0.015, 0.23)) * m;
    const drift = seg(p, 0.23, 0.44) * m;

    put(L.sky, G.sky, W / 2, H / 2 - H * 0.05 + H * 0.07 * c, 1 + 0.03 * drift);

    const baseEmpBottom = G.platBottom - G.plat.h * 0.84;
    const s = 1 + 0.14 * c + 0.05 * drift;
    const baseCy = baseEmpBottom - G.emp.h / 2;
    const cy = lerp(baseCy, H * (portrait ? 0.53 : 0.54), c);
    const cx = W / 2 - G.emp.w * 0.02;
    put(L.emperor, G.emp, cx, cy, s);
    const feet = cy + (G.emp.h / 2) * s;
    const ps = 1 + 0.08 * c;
    put(L.platform, G.plat, W / 2, feet + G.plat.h * ps * 0.34, ps);

    /* sun sits behind the raised hand */
    const sx = cx + (0.42 - 0.5) * G.emp.w * s;
    const sy = Math.max(H * 0.08, cy - G.emp.h * s * 0.46) - H * 0.015 * c;
    put(L.sun, G.sun, sx, sy, 1 + 0.1 * c, p * 90 * m);
    const rays = $("#rays"), R = rays.offsetWidth / 2;
    rays.style.transform = `translate3d(${sx - R}px,${sy - R}px,0) rotate(${p * -40 * m}deg)`;

    const colY = G.platBottom - G.col.h / 2 + H * 0.085 * c;
    const inset = portrait ? G.col.w * 0.06 : W * 0.075;
    const spread = W * 0.07 * c + W * 0.04 * drift;
    put(L.colL, G.col, inset - spread, colY, 1 + 0.07 * c);
    put(L.colR, G.col, W - inset + spread, colY, 1 + 0.07 * c, 0, -1);
    const inY = G.platBottom - G.colIn.h / 2 - H * 0.08 + H * 0.045 * c;
    const inX = W * (portrait ? 0.2 : 0.23);
    put(L.colInL, G.colIn, inX - spread * 0.4, inY);
    put(L.colInR, G.colIn, W - inX + spread * 0.4, inY, 1, 0, -1);

    const bx = portrait ? G.ban.w * 0.62 : W * 0.085;
    const by = G.ban.h / 2 + H * 0.07 + H * 0.12 * c;
    const sway = Math.sin(p * 40) * 1.2 * m;
    put(L.banL, G.ban, bx - spread * 0.8, by, 1 + 0.08 * c, sway);
    put(L.banR, G.ban, W - bx + spread * 0.8, by, 1 + 0.08 * c, -sway);
    const b2x = portrait ? W * 0.245 : W * 0.215;
    put(L.ban2L, G.ban2, b2x - spread * 0.4, H * (portrait ? 0.46 : 0.42) + H * 0.07 * c);
    put(L.ban2R, G.ban2, W - b2x + spread * 0.4, H * (portrait ? 0.46 : 0.42) + H * 0.07 * c);

    const ay = H - G.aud.h / 2 + G.aud.h * (portrait ? 0.05 : 0.2) + G.aud.h * 0.42 * c + H * 0.08 * drift;
    put(L.audience, G.aud, W / 2, ay, 1 + 0.16 * c);
    put(L.audSoft, G.aud, W / 2, ay, 1 + 0.16 * c);
    L.audience.style.opacity = 1 - seg(c, 0.25, 0.9);
    L.audSoft.style.visibility = c > 0.01 ? "visible" : "hidden";

    scraps.forEach((d, i) => {
      const x = (i % 2 ? 0.04 + d.x * 0.22 : 0.74 + d.x * 0.22) * W;
      const y = d.y * H * 0.8 + c * H * 0.22 * d.depth + drift * H * 0.1 * d.depth;
      d.el.style.transform = `translate3d(${x}px,${y}px,0) rotate(${d.r + p * 200 * d.depth * m}deg)`;
    });
  }

  function titles(p) {
    /* WELCOME */
    const zoom = seg(p, 0.39, 0.5);
    const wOn = p > 0.215 && zoom < 1;
    welcome.style.visibility = wOn ? "visible" : "hidden";
    if (wOn) {
      welcome.style.transform = reduced ? "none" : `scale(${1 + 0.06 * seg(p, 0.3, 0.39) + Math.pow(zoom, 2.6) * 16})`;
      welcome.style.opacity = 1 - seg(zoom, reduced ? 0 : 0.62, 0.95);
      welcome.style.setProperty("--shine", `${lerp(100, 0, seg(p, 0.27, 0.41))}%`);
      welcome.querySelectorAll(".ch").forEach((ch) => {
        const t = out(seg(p, 0.22 + ch._i * 0.007, 0.3 + ch._i * 0.007));
        ch.style.opacity = t;
        ch.style.transform = reduced ? "none" : `perspective(6em) translateY(${(1 - t) * 0.25}em) rotateX(${(1 - t) * -55}deg) scale(${lerp(1.35, 1, t)})`;
      });
    }

    /* MY PORTFOLIO */
    const exit = seg(p, 0.66, 0.765);
    const pOn = p > 0.465 && exit < 1;
    portfolio.style.visibility = pOn ? "visible" : "hidden";
    if (pOn) {
      portfolio.style.transform = reduced ? "none"
        : `perspective(1100px) rotateX(${lerp(16, 0, out(seg(p, 0.47, 0.6)))}deg) rotateY(${lerp(-9, 7, seg(p, 0.47, 0.7)) * (1 - exit)}deg) scale(${1 + 0.07 * seg(p, 0.56, 0.66) + Math.pow(exit, 2.4) * 9})`;
      portfolio.style.setProperty("--shine", `${lerp(100, 0, seg(p, 0.54, 0.68))}%`);
      portfolio.style.opacity = 1 - seg(exit, reduced ? 0 : 0.45, 0.95);
      portfolio.querySelectorAll(".ch").forEach((ch) => {
        const t = out(seg(p, 0.47 + ch._i * 0.006, 0.545 + ch._i * 0.006));
        ch.style.opacity = t;
        ch.style.transform = reduced ? "none" : `perspective(5em) translateY(${(1 - t) * 0.35}em) rotateY(${(1 - t) * 70}deg) scale(${lerp(0.55, 1, t)})`;
      });
    }
  }

  function render(p) {
    const worldGone = p > 0.505;
    $("#imperial").style.visibility = worldGone ? "hidden" : "visible";
    if (!worldGone) imperial(p);
    $("#veil").style.opacity = worldGone ? 0 : 0.5 * ease(seg(p, 0.215, 0.3));

    /* cobalt installation opens out of the O */
    const cob = $("#cobalt");
    const open = ease(seg(p, 0.425, 0.502));
    cob.style.visibility = open > 0 && p < 0.86 ? "visible" : "hidden";
    if (open > 0 && p < 0.86) {
      if (reduced) { cob.style.clipPath = "none"; cob.style.opacity = open; }
      else cob.style.clipPath = open >= 1 ? "none" : `circle(${open * Math.hypot(W, H)}px at ${G.hole[0]}px ${G.hole[1]}px)`;
      const t = seg(p, 0.43, 0.8) * (reduced ? 0 : 1);
      document.querySelectorAll(".strip").forEach((s, i) => {
        s.style.transform = `translate3d(${(i % 2 ? 1 : -1) * t * W * 0.16}px,${(i ? 1 : -1) * t * H * 0.07}px,0) scale(${1 + t * 0.12 * (i + 1)})`;
      });
      bits.forEach((d) => {
        /* pieces stream outward past the camera */
        const k = 1 + t * 2.4 * d.depth;
        const x = W / 2 + (d.x - 0.5) * W * k, y = H / 2 + (d.y - 0.5) * H * k;
        d.el.style.transform = `translate3d(${x}px,${y}px,0) rotate(${d.r + t * 260}deg) scale(${k * 0.8})`;
      });
    }

    titles(p);

    /* the hand */
    const hs = $("#handScene");
    const inT = out(seg(p, 0.715, 0.85));
    hs.style.visibility = p > 0.715 ? "visible" : "hidden";
    if (p > 0.715) {
      $("#rig").style.opacity = seg(p, 0.715, 0.75);
      $("#rig").style.transform = reduced ? "none" : `translate3d(0,${(1 - inT) * H * 0.6}px,0) scale(${lerp(0.72, 1, inT)})`;
      $("#halo").style.opacity = inT;
      apps.forEach((a, i) => {
        const t = out(seg(p, 0.795 + i * 0.012, 0.835 + i * 0.012));
        a.style.opacity = t;
        a.style.transform = `translate(${a._x}px,${a._y + (reduced ? 0 : (1 - t) * 26)}px) scale(${reduced ? 1 : lerp(0.4, 1, t)})`;
      });
      $("#gh").style.opacity = seg(p, 0.79, 0.83);
      const g = ease(seg(p, 0.86, 0.975));
      const glow = $("#glow");
      glow.style.opacity = Math.min(1, g * 1.8);
      glow.firstElementChild.style.transform = `scale(${0.25 + g * 0.85 * Math.min(1.2, G.hand.w / 330)})`;
      $("#cliff").style.opacity = seg(p, 0.945, 0.99);
      $("#tip").disabled = p < 0.93;
    }
    hs.classList.toggle("lit", p > 0.8);
    $("#hint").style.opacity = 1 - seg(p, 0.01, 0.05);
  }

  /* ---------- scroll loop: only runs while something is moving ---------- */
  let target = 0, current = 0, raf = 0, last = 0;
  const progress = () => clamp(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight));

  function tick(now) {
    const dt = Math.min(50, now - last || 16);
    last = now;
    current = reduced ? target : lerp(current, target, 1 - Math.exp(-dt / 90));
    if (Math.abs(target - current) < 0.0004) current = target;
    render(current);
    raf = current === target ? 0 : requestAnimationFrame(tick);
  }
  function wake() {
    target = progress();
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }
  addEventListener("scroll", wake, { passive: true });
  addEventListener("resize", () => { layout(); render(current); wake(); });

  /* ---------- scene 0: START ---------- */
  const start = $("#start"), startBtn = $("#startBtn"), burst = $("#burst"), load = $("#load");

  function scatter() {
    shards.forEach((d) => {
      const a = d.x * Math.PI * 2, rad = 0.36 + d.y * 0.34;
      d.tx = innerWidth / 2 + Math.cos(a) * innerWidth * rad * 1.15;
      d.ty = innerHeight / 2 + Math.sin(a) * innerHeight * rad;
      d.el.style.transform = `translate(${d.tx}px,${d.ty}px) rotate(${d.r}deg) scale(${0.6 + d.depth})`;
    });
  }

  function reveal() {
    start.remove();
    document.documentElement.classList.remove("locked");
    scrollTo(0, 0);
    wake();
  }

  startBtn.addEventListener("click", () => {
    startBtn.disabled = true;
    load.style.visibility = "hidden";
    if (reduced || !start.animate) {
      if (start.animate) start.animate({ opacity: [1, 0] }, { duration: 500, fill: "forwards" }).onfinish = reveal;
      else reveal();
      return;
    }
    const cx = innerWidth / 2, cy = innerHeight / 2;
    shards.forEach((d, i) => {
      d.el.animate(
        [{ transform: d.el.style.transform }, { transform: `translate(${cx}px,${cy}px) rotate(${d.r + 540}deg) scale(0)` }],
        { duration: 650 + d.y * 350, delay: (i % 8) * 25, easing: "cubic-bezier(.45,0,.75,.35)", fill: "forwards" });
    });
    startBtn.animate(
      [{ transform: "scale(1) rotate(0)" }, { transform: "scale(1.09) rotate(2deg)", offset: 0.25 }, { transform: "scale(.08) rotate(-28deg)" }],
      { duration: 1100, easing: "cubic-bezier(.55,0,.85,.35)", fill: "forwards" });
    setTimeout(() => {
      burst.style.visibility = "visible";
      burst.animate(
        [{ opacity: 0, transform: "scale(.05) rotate(-20deg)" }, { opacity: 1, transform: "scale(1.25) rotate(0)" }],
        { duration: 340, easing: "cubic-bezier(.2,.8,.3,1)", fill: "forwards" }).onfinish = () => {
        reveal();
        burst.animate(
          [{ opacity: 1, transform: "scale(1.25)" }, { opacity: 0, transform: "scale(2.4)" }],
          { duration: 700, easing: "ease-out", fill: "forwards" }).onfinish = () => (burst.style.visibility = "hidden");
      };
    }, 1050);
  });

  const tip = $("#tip");
  tip.addEventListener("click", () => {
    tip.classList.remove("go");
    void tip.offsetWidth;
    tip.classList.add("go");
    $("#cliff span").textContent = "Chapter II is coming";
  });

  /* ---------- boot ---------- */
  history.scrollRestoration = "manual";
  scrollTo(0, 0);

  const imgs = [...document.images];
  let done = 0;
  const loaded = imgs.map((img) => new Promise((res) => {
    const finish = (ok) => {
      if (!ok) {
        img.parentElement.classList.add("missing");
        img.parentElement.dataset.file = img.getAttribute("src").split("/").pop();
        console.warn("Missing asset:", img.getAttribute("src"));
      }
      load.textContent = `Gathering paper… ${Math.round((++done / imgs.length) * 100)}%`;
      res();
    };
    if (img.complete) finish(img.naturalWidth > 0);
    else { img.onload = () => finish(true); img.onerror = () => finish(false); }
  }));
  const fonts = document.fonts
    ? Promise.all([document.fonts.load("100px Title"), document.fonts.load('700 20px Body', "Aस्वागत")]).catch(() => {})
    : Promise.resolve();

  layout(); scatter(); render(0);
  Promise.all([...loaded, fonts]).then(() => {
    layout(); scatter(); render(0);
    startBtn.disabled = false;
    load.textContent = "Tap to enter";
  });
})();
