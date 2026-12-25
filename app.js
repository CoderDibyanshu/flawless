(function () {
  const KEY = "flawless_habits_v1";
  const THEME_KEY = "flawless_theme";

  function todayIso(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().slice(0, 10);
  }

  function load() {
    try {
      const parsed = JSON.parse(localStorage.getItem(KEY) || "null");
      if (Array.isArray(parsed)) return parsed;
    } catch (_) {}
    return [
      { id: crypto.randomUUID ? crypto.randomUUID() : "h1", name: "Code for 30 minutes", dates: [todayIso()] },
      { id: crypto.randomUUID ? crypto.randomUUID() : "h2", name: "Read 20 pages", dates: [] },
    ];
  }

  let habits = load();
  if (localStorage.getItem(THEME_KEY) === "light") document.body.classList.add("light");

  function save() {
    localStorage.setItem(KEY, JSON.stringify(habits));
  }

  function computeStreak(dates) {
    const set = new Set(dates);
    let streak = 0;
    let offset = set.has(todayIso(0)) ? 0 : -1;
    while (set.has(todayIso(offset))) {
      streak += 1;
      offset -= 1;
    }
    return streak;
  }

  function render() {
    const statsEl = document.getElementById("stats");
    const habitsEl = document.getElementById("habits");
    const heatmapEl = document.getElementById("heatmap");
    const today = todayIso();

    const doneToday = habits.filter((h) => h.dates.includes(today)).length;
    const totalCheckins = habits.reduce((acc, h) => acc + h.dates.length, 0);
    const bestStreak = habits.reduce((max, h) => Math.max(max, computeStreak(h.dates)), 0);

    statsEl.innerHTML = `
      <div class="stat-card"><div class="stat-label">Completed Today</div><div class="stat-value">${doneToday} / ${habits.length}</div></div>
      <div class="stat-card"><div class="stat-label">Best Active Streak</div><div class="stat-value">${bestStreak} day${bestStreak === 1 ? "" : "s"}</div></div>
      <div class="stat-card"><div class="stat-label">Total Check-ins</div><div class="stat-value">${totalCheckins}</div></div>
    `;

    habitsEl.innerHTML = "";
    habits.forEach((habit) => {
      const checked = habit.dates.includes(today);
      const streak = computeStreak(habit.dates);
      const card = document.createElement("div");
      card.className = "habit";

      const info = document.createElement("div");
      const name = document.createElement("div");
      name.className = "habit-name";
      name.textContent = habit.name;
      const meta = document.createElement("div");
      meta.className = "habit-meta";
      meta.textContent = `Streak: ${streak} day${streak === 1 ? "" : "s"} · Total: ${habit.dates.length}`;
      info.appendChild(name);
      info.appendChild(meta);

      const actions = document.createElement("div");
      actions.className = "habit-actions";

      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = checked ? "primary" : "";
      toggleBtn.textContent = checked ? "Done Today" : "Mark Done";
      toggleBtn.addEventListener("click", () => {
        if (habit.dates.includes(today)) {
          habit.dates = habit.dates.filter((d) => d !== today);
        } else {
          habit.dates.push(today);
        }
        save();
        render();
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.textContent = "Delete";
      delBtn.addEventListener("click", () => {
        habits = habits.filter((h) => h.id !== habit.id);
        save();
        render();
      });

      actions.appendChild(toggleBtn);
      actions.appendChild(delBtn);
      card.appendChild(info);
      card.appendChild(actions);
      habitsEl.appendChild(card);
    });

    const dailyCounts = {};
    habits.forEach((h) => h.dates.forEach((d) => { dailyCounts[d] = (dailyCounts[d] || 0) + 1; }));

    heatmapEl.innerHTML = "";
    const totalDays = 84;
    for (let w = 0; w < 12; w++) {
      const col = document.createElement("div");
      col.className = "week-col";
      for (let r = 0; r < 7; r++) {
        const offset = w * 7 + r - (totalDays - 1);
        const iso = todayIso(offset);
        const count = dailyCounts[iso] || 0;
        const cell = document.createElement("div");
        const lvl = count === 0 ? "" : count === 1 ? "l1" : count === 2 ? "l2" : count === 3 ? "l3" : "l4";
        cell.className = "cell " + lvl;
        cell.title = `${iso}: ${count} habit${count === 1 ? "" : "s"} completed`;
        col.appendChild(cell);
      }
      heatmapEl.appendChild(col);
    }
  }

  document.getElementById("habit-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("habit-input");
    const name = input.value.trim();
    if (!name) return;
    habits.push({ id: String(Date.now()), name, dates: [] });
    input.value = "";
    save();
    render();
  });

  document.getElementById("btn-theme").addEventListener("click", () => {
    document.body.classList.toggle("light");
    localStorage.setItem(THEME_KEY, document.body.classList.contains("light") ? "light" : "dark");
  });

  document.getElementById("btn-export").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(habits, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "flawless-habits.json";
    a.click();
    URL.revokeObjectURL(url);
  });

  render();
})();
