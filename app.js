(function () {
  const KEY = "hokkaido_2027_filming_state_v1";
  const data = window.FILMING_GUIDE;
  const allShots = data.days.flatMap((d) =>
    d.shots.map((s) => ({ ...s, dayId: d.id, dayShort: d.short, dayDate: d.date, dayTheme: d.theme }))
  );

  let state = loadState();
  let activeDay = "all";
  let activeFilter = "all";

  const dayStrip = document.getElementById("dayStrip");
  const listEl = document.getElementById("shotList");
  const headerProg = document.getElementById("headerProg");
  const statDone = document.getElementById("statDone");
  const chipsEl = document.getElementById("filterChips");

  function loadState() {
    try {
      return JSON.parse(localStorage.getItem(KEY) || "{}");
    } catch {
      return {};
    }
  }
  function saveState() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {}
    updateProgress();
    renderDayStrip();
  }

  function isDone(id) {
    return !!(state[id] && state[id].done);
  }
  function getNote(id) {
    return (state[id] && state[id].note) || "";
  }

  function updateProgress() {
    const done = allShots.filter((s) => isDone(s.id)).length;
    const total = allShots.length;
    const pct = Math.round((done / total) * 100);
    headerProg.textContent = `${done} / ${total} 鏡 (${pct}%)`;
    if (statDone) statDone.textContent = `${done} / ${total}`;
  }

  function renderDayStrip() {
    const totalDone = allShots.filter((s) => isDone(s.id)).length;
    const btns = [
      `<button type="button" class="day-btn ${activeDay === "all" ? "active" : ""}" data-day="all">全部 8 天 <span class="cnt">${totalDone}/${allShots.length}</span></button>`
    ];
    for (const d of data.days) {
      const done = d.shots.filter((s) => isDone(s.id)).length;
      const allDoneCls = done === d.shots.length ? "all-done" : "";
      btns.push(
        `<button type="button" class="day-btn ${activeDay === d.id ? "active" : ""} ${allDoneCls}" data-day="${d.id}">${d.short} ${d.date.split("（")[0]} <span class="cnt">${done}/${d.shots.length}</span></button>`
      );
    }
    dayStrip.innerHTML = btns.join("");
  }

  function gearPill(g) {
    if (g === "iPhone") return `<span class="pill-tag t-iphone">📱 iPhone</span>`;
    if (g === "DJI") return `<span class="pill-tag t-dji">🎥 DJI</span>`;
    if (g === "X5") return `<span class="pill-tag t-x5">🌐 X5</span>`;
    return `<span class="pill-tag t-spec">${g}</span>`;
  }

  function matchesFilter(shot) {
    if (activeFilter === "all") return true;
    if (activeFilter === "todo") return !isDone(shot.id);
    if (activeFilter === "vfx") return !!shot.vfx;
    return shot.gears.includes(activeFilter);
  }

  function renderList() {
    const daysToShow = activeDay === "all" ? data.days : data.days.filter((d) => d.id === activeDay);
    const html = [];
    let visibleCount = 0;

    for (const d of daysToShow) {
      const matched = d.shots.filter(matchesFilter);
      if (!matched.length) continue;
      visibleCount += matched.length;
      html.push(`<div class="day-block">
        <div class="day-head">
          <div class="day-head-title">${d.short} · ${d.date}｜${d.theme}</div>
          <div class="day-head-meta">🏨 ${d.stay}</div>
        </div>`);

      for (const s of matched) {
        const checked = isDone(s.id);
        const note = getNote(s.id).replace(/"/g, "&quot;");
        html.push(`
          <div class="shot-card ${checked ? "done" : ""}" data-id="${s.id}">
            <div class="shot-top">
              <label class="shot-label">
                <input type="checkbox" class="shot-chk" data-id="${s.id}" ${checked ? "checked" : ""}>
                <div>
                  <span class="shot-id">${s.id}</span><span class="shot-title">${s.title}</span>
                  <span class="shot-spot">📍 ${s.spot}</span>
                </div>
              </label>
              <div class="tag-row">
                ${s.gears.map(gearPill).join("")}
                <span class="pill-tag t-spec">${s.spec}</span>
                ${s.vfx ? `<span class="pill-tag t-vfx">✨ ${s.vfx}</span>` : ""}
              </div>
            </div>
            <div class="shot-how">${s.how}</div>
            <div class="shot-note-row">
              <span>備註</span>
              <input type="text" class="shot-note" data-id="${s.id}" value="${note}" placeholder="可填實際拍攝檔名、餐廳或亮點心得…">
            </div>
          </div>`);
      }
      html.push(`</div>`);
    }

    if (!visibleCount) {
      listEl.innerHTML = `<div class="empty-state">這個篩選條件下沒有任務囉！可以切回「全部 8 天」或「全部器材」查看。</div>`;
    } else {
      listEl.innerHTML = html.join("");
    }
  }

  dayStrip.addEventListener("click", (e) => {
    const btn = e.target.closest(".day-btn");
    if (!btn) return;
    activeDay = btn.dataset.day;
    renderDayStrip();
    renderList();
  });

  chipsEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".chip");
    if (!btn) return;
    activeFilter = btn.dataset.filter;
    chipsEl.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", c === btn));
    renderList();
  });

  listEl.addEventListener("change", (e) => {
    const chk = e.target.closest(".shot-chk");
    if (!chk) return;
    const id = chk.dataset.id;
    state[id] = { ...(state[id] || {}), done: chk.checked };
    chk.closest(".shot-card").classList.toggle("done", chk.checked);
    saveState();
    if (activeFilter === "todo" && chk.checked) renderList();
  });

  listEl.addEventListener("input", (e) => {
    const inp = e.target.closest(".shot-note");
    if (!inp) return;
    const id = inp.dataset.id;
    state[id] = { ...(state[id] || {}), note: inp.value };
    saveState();
  });

  // Visual gallery tabs
  document.getElementById("visTabs").addEventListener("click", (e) => {
    const tab = e.target.closest(".vis-tab");
    if (!tab) return;
    const target = tab.dataset.vis;
    document.querySelectorAll(".vis-tab").forEach((b) => b.classList.toggle("active", b === tab));
    document.querySelectorAll(".vis-panel").forEach((p) => p.classList.toggle("active", p.dataset.vis === target));
  });

  // Copy progress
  document.getElementById("btnCopy").addEventListener("click", async () => {
    const doneCount = allShots.filter((s) => isDone(s.id)).length;
    const lines = [`❄️ 2027 北海道冬日旅拍進度回報（${doneCount} / ${allShots.length} 鏡）：`];
    for (const d of data.days) {
      lines.push(`\n【${d.short} ${d.date}｜${d.theme}】`);
      for (const s of d.shots) {
        const mark = isDone(s.id) ? "✅" : "⬜";
        const note = getNote(s.id).trim();
        lines.push(`${mark} ${s.id} ${s.title}${note ? "（" + note + "）" : ""}`);
      }
    }
    const text = lines.join("\n");
    try {
      await navigator.clipboard.writeText(text);
      alert("已複製完整進度清單！可以直接貼到 LINE 回報囉 🎬");
    } catch {
      prompt("請全選複製以下進度：", text);
    }
  });

  // Reset
  document.getElementById("btnReset").addEventListener("click", () => {
    if (!confirm("確定要清空手機上所有勾選與備註紀錄嗎？")) return;
    state = {};
    try { localStorage.removeItem(KEY); } catch {}
    updateProgress();
    renderDayStrip();
    renderList();
  });

  // Lightbox zoom for illustrations
  const lb = document.getElementById("lightbox");
  const lbImg = document.getElementById("lightboxImg");
  document.body.addEventListener("click", (e) => {
    const img = e.target.closest(".fig img");
    if (img) {
      lbImg.src = img.src;
      lbImg.alt = img.alt;
      lb.classList.add("open");
    }
  });
  lb.addEventListener("click", () => lb.classList.remove("open"));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") lb.classList.remove("open");
  });

  updateProgress();
  renderDayStrip();
  renderList();
})();
