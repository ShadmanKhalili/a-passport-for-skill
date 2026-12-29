/* A passport for skill: pages turn, one camera flies over one drawing. */
(() => {
  "use strict";
  const $ = (q, e = document) => e.querySelector(q), root = document.documentElement, world = $("#world"), cam = $("#cam"), book = $("#book");
  const pages = [...document.querySelectorAll(".page")], N = pages.length, q = new URLSearchParams(location.search), STILL = q.has("still");
  root.classList.add("js"); if (STILL) {                                          // the printed copy: no buttons, a link to this page instead
    root.classList.add("still", "calm"); const a = document.createElement("a"); a.className = "open"; a.href = "https://shadmankhalili.github.io/a-passport-for-skill/"; a.textContent = "Open the moving version"; $(".open").replaceWith(a);
  }
  // what the camera looks at on each page: x, y, width, height in the drawing; second line is for phones where it differs
  const LOOK = [[40,2,214,154],[16,-712,300,376],[118,24,50,36],[14,10,268,166],[84,178,132,112],[26,84,83,64],[106.5,84,83,64],[188,84,104,64],[22,-232,260,178],[18,12,260,142],[-60,-10,420,190],[-336,-72,296,228],[150,86,42,52],[324,6,226,154],[40,2,214,154],[-60,-10,420,190]];
  const TALL = { 1: [16,-712,300,376], 9: [20,84,256,68], 10: [20,54,256,102], 3: [20,54,256,114], 13: [324,28,226,130], 15: [20,54,256,102] };
  const lerp = (a, b, t) => a + (b - a) * t, ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  let vw, vh, tall, now = 0, V = null, raf = 0, guard = 0, calm = STILL, ready = false;

  function lay() {
    vw = STILL && +q.get("w") || innerWidth; vh = STILL && +q.get("h") || innerHeight; tall = vw / vh < 1.12 || vw < 760; root.classList.toggle("tall", tall); root.classList.toggle("widescreen", !tall);
    const s = root.style, wide = i => pages[i].classList.contains("wide"); let bl, bt, pw, bh, ww, f;
    if (tall) { bl = 16; pw = ww = vw - 32; bh = Math.round(vh * (vh < 700 ? .56 : .53)); bt = vh - bh - 74; f = Math.min(19, Math.max(15.5, vw * .042)); if (vw > 600) f = 19; }
    else { bt = Math.max(22, vh * .035); bh = vh - bt * 2; bl = Math.max(24, vw * .024); pw = Math.min(vw * .415, bh * .78); ww = vw - bl * 2; bl = Math.round(bl); f = Math.min(24, Math.max(12.5, Math.min(pw * .0325, bh * .0222))); }
    if (tall && now === 4) { bh = Math.round(vh * .4); bt = vh - bh - 74; }              // the game needs the room
    lay.wide = wide; Object.assign(lay, { bl, bt, pw, bh, ww });
    root.classList.toggle("widepage", !tall && wide(now)); s.setProperty("--bl", bl + "px"); s.setProperty("--bt", bt + "px"); s.setProperty("--pw", pw + "px"); s.setProperty("--ww", ww + "px"); s.setProperty("--bh", bh + "px"); s.setProperty("--f", f + "px"); s.setProperty("--bw", (wide(now) ? ww : pw) + "px");
    const r = region(4); s.setProperty("--rx", r[0] + "px"); s.setProperty("--ry", r[1] + "px"); s.setProperty("--rw", r[2] + "px"); s.setProperty("--rh", r[3] + "px"); fit();
  }
  // each page's words grow or shrink to fit the page they are printed on
  function fit() {
    pages.forEach((p, i) => { const n = $(".in", p); if (!i) return; if (tall) { p.style.fontSize = ""; return; } let a = .7, b = 1.42; for (let k = 0; k < 8; k++) { const m = (a + b) / 2; p.style.fontSize = m + "em"; n.scrollHeight - n.clientHeight > 1 || room(n) < 0 ? b = m : a = m; } p.style.fontSize = (a * (lay.wide(i) ? .97 : .995)).toFixed(3) + "em"; });
  }
  const room = n => { const l = n.lastElementChild; return l.classList.contains("src") && l.previousElementSibling ? l.getBoundingClientRect().top - l.previousElementSibling.getBoundingClientRect().bottom : 1; };
  function region(i) {
    const { bl, bt, pw, wide } = lay; if (tall) return [8, 8, vw - 16, bt - 24]; if (wide(i)) return [0, 0, vw, vh];
    const x = bl + pw + Math.max(26, vw * .022); return [x, 14, vw - x - 16, vh - 84];
  }
  // view = middle of the picture area on screen, and the point and width of the drawing shown there
  function viewOf(i) { const [x, y, w, h] = tall && TALL[i] || LOOK[i], r = region(i), s = Math.min(r[2] / w, r[3] / h); return [r[0] + r[2] / 2, r[1] + r[3] / 2, x + w / 2, y + h / 2, vw / s]; }
  function draw(v) { V = v; const s = vw / v[4]; cam.setAttribute("transform", `matrix(${s.toFixed(5)} 0 0 ${s.toFixed(5)} ${(v[0] - v[2] * s).toFixed(2)} ${(v[1] - v[3] * s).toFixed(2)})`); }
  // smooth zoom and pan (van Wijk and Nuij, 2003)
  function flight(a, b) {
    const dx = b[2] - a[2], dy = b[3] - a[3], w0 = a[4], w1 = b[4], d2 = dx * dx + dy * dy, r = 1.15, mix = (t, u, w) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), a[2] + u * dx, a[3] + u * dy, w];
    if (d2 < .5) { const S = Math.log(w1 / w0); return { len: Math.abs(S) / r, at: t => mix(t, t, w0 * Math.exp(S * t)) }; }
    const d = Math.sqrt(d2), r2 = r * r, r4 = r2 * r2, b0 = (w1 * w1 - w0 * w0 + r4 * d2) / (2 * w0 * r2 * d), b1 = (w1 * w1 - w0 * w0 - r4 * d2) / (2 * w1 * r2 * d), r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0), r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1), S = (r1 - r0) / r, c = Math.cosh(r0);
    return { len: Math.abs(S), at: t => { const s = t * S; return mix(t, w0 / (r2 * d) * (c * Math.tanh(r * s + r0) - Math.sinh(r0)), w0 * c / Math.cosh(r * s + r0)); } };
  }
  // the map and the wall are heavy, so they are drawn only while the camera can see them
  const HEAVY = { night: 1, wall: 8 }, been = new Set();
  const stage = () => { for (const k in HEAVY) $("#" + k).style.display = now === HEAVY[k] || been.has(HEAVY[k]) ? "" : "none"; };
  const more = () => { const n = $(".in", pages[now]); pages[now].classList.toggle("more", n.scrollHeight - n.clientHeight - n.scrollTop > 6); };
  function show(i, fresh) {
    pages.forEach((p, j) => { p.classList.toggle("turned", j < i); p.classList.toggle("later", j > i); p.classList.toggle("on", j === i); p.classList.toggle("fresh", j === i && fresh); p.inert = j !== i; });
    root.style.setProperty("--bw", (lay.wide(i) ? lay.ww : lay.pw) + "px"); world.dataset.s = i; world.classList.toggle("street", ![1, 4, 8].includes(i));
    root.classList.toggle("playing", i === 4); root.classList.toggle("widepage", !tall && lay.wide(i)); if (i === 4) game.reset();
    $("#count").textContent = `${i + 1} of ${N}`; $("#prev").disabled = !i; $("#next").disabled = i === N - 1; $(".in", pages[i]).scrollTop = 0; more();
    const h = $("h1,h2", pages[i]); $("#live").textContent = ready ? `Page ${i + 1} of ${N}. ${h.textContent}` : "";
    if (!STILL) history.replaceState(null, "", i ? `#${i + 1}` : location.pathname + location.search);
  }
  function go(i) {
    i = Math.max(0, Math.min(N - 1, i)); if (i === now && ready) return; cancelAnimationFrame(raf); clearTimeout(guard); root.classList.remove("hint"); const game4 = now === 4 || i === 4; been.add(now); now = i; stage(); if (tall && game4) lay(); show(i, !calm);
    const end = viewOf(i), rest = () => { been.clear(); stage(); }; if (calm || !V) { rest(); return draw(end); }
    const p = flight(V, end), dur = Math.min(2500, 950 + p.len * 480); let t0 = 0;
    const done = () => { cancelAnimationFrame(raf); clearTimeout(guard); draw(viewOf(now)); rest(); };
    guard = setTimeout(done, dur + 700);                                   // if frames stop coming, the view still arrives
    const tick = ms => { t0 = t0 || ms; const t = Math.min(1, (ms - t0) / dur); draw(p.at(ease(t))); t < 1 ? raf = requestAnimationFrame(tick) : done(); }; raf = requestAnimationFrame(tick);
  }

  /* the sorting game */
  const game = (() => {
    const C = ["#e8372c", "#1f6fe0", "#12935a", "#ffffff", "#ff8fb0", "#ffc52e"], BAG = [["bottle", 0], ["wrap", 1], ["cap", 2], ["jug", 0], ["bag", 1], ["bottle", 0], ["cap", 2], ["bag", 1], ["wrap", 1], ["jug", 0]], NAME = ["Hard", "Soft", "Caps"];
    const el = $("#piece"), use = $("use", el), say = $("#say"), btn = [...document.querySelectorAll(".bowls button")]; let deck = [], n = 0, right = 0, t0 = 0, busy = false, over = false;
    const put = () => { const [k] = deck[n]; use.setAttribute("href", "#i-" + k); el.style.color = C[(n * 5 + deck[0][0].length) % 6]; el.className = "come"; };
    function reset() { deck = BAG.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]); if (STILL) deck = BAG; n = right = t0 = 0; over = busy = false; say.textContent = STILL ? "Which bowl? Play this page in the moving version." : "Ten pieces. Which bowl?"; el.style.visibility = ""; put(); }
    function pick(k) {
      if (over) return reset(); if (busy) return; t0 = t0 || performance.now(); const good = deck[n][1] === k, b = btn[k]; right += good; busy = true;
      say.textContent = good ? `${NAME[k]}. ${9 - n} to go.` : `That one is ${NAME[deck[n][1]].toLowerCase()}. ${9 - n} to go.`; b.classList.remove("yes", "no"); void b.offsetWidth; b.classList.add(good ? "yes" : "no"); el.style.setProperty("--tx", (k - 1) * 90 + "%"); el.className = "go";
      setTimeout(() => { busy = false; if (++n < 10) return put(); over = true; el.style.visibility = "hidden"; const s = (performance.now() - t0) / 1000; say.textContent = `${right} of 10 right, in ${s.toFixed(1)} seconds. Now add colour, and keep going until evening. Tap a bowl to try again.`; }, calm ? 60 : 270);
    }
    btn.forEach((b, i) => b.onclick = e => { e.stopPropagation(); pick(i); }); return { reset, pick };
  })();

  /* hands */
  // Many office computers have animations switched off in Windows without anyone choosing it. Movement plays, and this button stops it.
  const mv = $("#motion"); mv.onclick = () => { calm = !calm; root.classList.toggle("calm", calm); mv.textContent = `Movement: ${calm ? "off" : "on"}`; mv.setAttribute("aria-pressed", String(!calm)); };
  const next = () => go(now + 1), prev = () => go(now - 1); $("#next").onclick = next; $("#prev").onclick = prev; if (!STILL) $(".open").onclick = next;
  addEventListener("keydown", e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return; const on = e.target.closest && e.target.closest("a,button");
    if (now === 4 && "123".includes(e.key)) return game.pick(+e.key - 1);
    if (["ArrowRight", "PageDown"].includes(e.key) || (e.key === " " || e.key === "Enter") && !on) { e.preventDefault(); next(); }
    else if (["ArrowLeft", "PageUp", "Backspace"].includes(e.key)) { e.preventDefault(); prev(); }
    else if (e.key === "Home") go(0); else if (e.key === "End") go(N - 1); else if (e.key === "f" || e.key === "F") full();
  });
  world.addEventListener("click", () => { if (now !== 4) next(); });
  let tx = 0, ty = 0; addEventListener("touchstart", e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  addEventListener("touchend", e => { const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.6) dx < 0 ? next() : prev(); }, { passive: true });
  const fb = $("#full"), full = () => document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen && root.requestFullscreen(); if (!root.requestFullscreen) fb.hidden = true; fb.onclick = full;
  addEventListener("resize", () => { cancelAnimationFrame(raf); clearTimeout(guard); lay(); more(); draw(viewOf(now)); });
  pages.forEach(p => $(".in", p).addEventListener("scroll", more, { passive: true })); addEventListener("hashchange", () => go((parseInt(location.hash.slice(1), 10) || 1) - 1));

  now = Math.max(0, Math.min(N - 1, (parseInt(q.get("s") || location.hash.slice(1), 10) || 1) - 1)); lay(); stage(); show(now, false); draw(viewOf(now)); ready = true; document.fonts && document.fonts.ready.then(() => { fit(); more(); }); if (!now) root.classList.add("hint");
  window.PASSPORT = { go, game, get now() { return now; } };
})();
