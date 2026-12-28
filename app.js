(function () {
  "use strict";
  const STORE_KEY = "mirror-match-stats-v1";
  const refEl = document.getElementById("ref-grid");
  const choicesEl = document.getElementById("choices");
  const statusEl = document.getElementById("status");
  let answerIdx = 0, locked = false, timer = null;

  function loadStats() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY)) || { played: 0, correct: 0, streak: 0, best: 0 }; }
    catch (_) { return { played: 0, correct: 0, streak: 0, best: 0 }; }
  }
  function saveStats(st) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(st)); } catch (_) {}
    document.getElementById("st-played").textContent = String(st.played);
    document.getElementById("st-streak").textContent = String(st.streak);
    document.getElementById("st-best").textContent = String(st.best);
    document.getElementById("st-acc").textContent = st.played ? `${Math.round((st.correct / st.played) * 100)}%` : "-";
  }
  const clone = (g) => g.map((r) => r.slice());
  const flipH = (g) => g.map((r) => r.slice().reverse());
  const flipV = (g) => g.slice().reverse().map((r) => r.slice());
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  function renderGrid(el, grid) {
    el.innerHTML = "";
    const cls = ["", "on-a", "on-b", "on-c"];
    grid.forEach((row) => row.forEach((v) => {
      const d = document.createElement("div");
      d.className = "cell" + (v ? " " + cls[v] : "");
      el.appendChild(d);
    }));
  }

  function mutate(g) {
    const m = clone(g);
    const swaps = 1 + Math.floor(Math.random() * 2);
    for (let i = 0; i < swaps; i++) {
      const r = Math.floor(Math.random() * 4), c = Math.floor(Math.random() * 4);
      m[r][c] = (m[r][c] + 1 + Math.floor(Math.random() * 2)) % 4;
    }
    return m;
  }

  function newRound() {
    clearTimeout(timer);
    locked = false;
    const axis = Math.random() > 0.5 ? "horizontal" : "vertical";
    document.getElementById("axis-pill").textContent = axis === "horizontal" ? "Horizontal" : "Vertical";
    document.getElementById("axis-name").textContent = axis === "horizontal" ? "HORIZONTAL (left-right)" : "VERTICAL (top-bottom)";

    let base;
    do {
      base = Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => (Math.random() < 0.48 ? 0 : 1 + Math.floor(Math.random() * 3))));
    } while (eq(base, flipH(base)) || eq(base, flipV(base)));

    const correct = axis === "horizontal" ? flipH(base) : flipV(base);
    const pool = [correct];
    const wrongAxis = axis === "horizontal" ? flipV(base) : flipH(base);
    if (!eq(wrongAxis, correct)) pool.push(wrongAxis);
    while (pool.length < 4) {
      const cand = mutate(correct);
      if (!pool.some((p) => eq(p, cand))) pool.push(cand);
    }
    // Shuffle
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    answerIdx = pool.findIndex((p) => eq(p, correct));

    renderGrid(refEl, base);
    choicesEl.innerHTML = "";
    pool.forEach((grid, idx) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "choice-btn";
      b.setAttribute("aria-label", `Candidate ${idx + 1}`);
      const mini = document.createElement("div"); mini.className = "mini-grid";
      renderGrid(mini, grid);
      b.appendChild(mini);
      b.addEventListener("click", () => pick(idx, b));
      choicesEl.appendChild(b);
    });
    statusEl.textContent = "Tap the exact mirror reflection.";
  }

  function pick(idx, btn) {
    if (locked) return;
    locked = true;
    const st = loadStats(); st.played += 1;
    const btns = Array.from(choicesEl.querySelectorAll(".choice-btn"));
    if (idx === answerIdx) {
      btn.classList.add("ok");
      st.correct += 1; st.streak += 1; st.best = Math.max(st.best, st.streak);
      statusEl.textContent = "Exact match! Loading next reflection...";
      timer = setTimeout(newRound, 800);
    } else {
      btn.classList.add("bad");
      btns[answerIdx].classList.add("ok");
      st.streak = 0;
      statusEl.textContent = "Not quite — green marks the true reflection.";
    }
    saveStats(st);
  }

  document.getElementById("btn-next").addEventListener("click", newRound);
  saveStats(loadStats());
  newRound();
})();
