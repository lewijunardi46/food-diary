// ─── State ───────────────────────────────────────────────────────────────────
const state = {
  user: null,
  token: null,
  diary: null,
  targets: null,
  date: new Date().toISOString().slice(0, 10),
};

// ─── Auth ────────────────────────────────────────────────────────────────────
function saveAuth(token, user) {
  state.token = token;
  state.user  = user;
  localStorage.setItem("fd_token", token);
  localStorage.setItem("fd_user", JSON.stringify(user));
}

function clearAuth() {
  state.token = null;
  state.user  = null;
  localStorage.removeItem("fd_token");
  localStorage.removeItem("fd_user");
}

function loadAuth() {
  const token = localStorage.getItem("fd_token");
  const user  = localStorage.getItem("fd_user");
  if (token && user) {
    state.token = token;
    state.user  = JSON.parse(user);
    return true;
  }
  return false;
}

// ─── UI helpers ──────────────────────────────────────────────────────────────
function showPage(id) {
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  document.getElementById(id).classList.add("active");
}

function showToast(msg, type = "info") {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.className = `toast show toast-${type}`;
  setTimeout(() => t.classList.remove("show"), 3000);
}

function setLoading(btn, loading) {
  btn.disabled = loading;
  btn.dataset.orig = btn.dataset.orig || btn.textContent;
  btn.textContent = loading ? "Memproses…" : btn.dataset.orig;
}

// ─── Diary rendering ─────────────────────────────────────────────────────────
const MEAL_META = {
  pagi:    { label: "🌅 Pagi",    cls: "badge-pagi" },
  siang:   { label: "☀️ Siang",   cls: "badge-siang" },
  malam:   { label: "🌙 Malam",   cls: "badge-malam" },
  snack:   { label: "🍎 Snack",   cls: "badge-snack" },
  minuman: { label: "💧 Minuman", cls: "badge-minuman" },
};

function renderDiary() {
  const d = state.diary;
  const s = d?.summary || {};
  const t = state.targets?.targets || {};

  // Summary
  document.getElementById("sumCal").textContent     = s.total_calories_kcal || 0;
  document.getElementById("sumSugar").textContent   = s.total_sugar_g || 0;
  document.getElementById("sumProtein").textContent = s.total_protein_g || 0;
  document.getElementById("sumWater").textContent   = (s.total_water_ml || 0).toLocaleString("id-ID");

  const waterTarget = t.water_ml || 2000;
  const waterPct = Math.min(100, Math.round(((s.total_water_ml || 0) / waterTarget) * 100));
  document.getElementById("waterBar").style.width = waterPct + "%";
  document.getElementById("waterLabel").textContent =
    `${(s.total_water_ml || 0).toLocaleString("id-ID")} ml / ${waterTarget.toLocaleString("id-ID")} ml`;

  // Progress bars for targets
  if (t.calories_kcal) {
    const pct = Math.min(100, Math.round(((s.total_calories_kcal || 0) / t.calories_kcal) * 100));
    document.getElementById("calBar").style.width = pct + "%";
    document.getElementById("calTarget").textContent = `${s.total_calories_kcal || 0} / ${t.calories_kcal} kkal`;
  }

  // Meals
  const container = document.getElementById("mealsContainer");
  container.innerHTML = "";

  Object.keys(MEAL_META).forEach(mealKey => {
    const meta  = MEAL_META[mealKey];
    const items = (d?.meals || []).filter(m => m.type === mealKey).flatMap(m => m.items || []);
    const drinks = mealKey === "minuman" ? (d?.drinks || []) : [];
    const mealCal = items.reduce((s, i) => s + (i.nutrition?.calories_kcal || 0), 0);

    const sec = document.createElement("div");
    sec.className = "meal-section";

    let rows = "";
    items.forEach(item => {
      const n = item.nutrition || {};
      const pills = [
        n.calories_kcal ? `<span class="meta-pill pill-cal">${n.calories_kcal} kkal</span>` : "",
        n.sugar_g       ? `<span class="meta-pill pill-sugar">Gula ${n.sugar_g}g</span>` : "",
        n.protein_g     ? `<span class="meta-pill pill-protein">Protein ${n.protein_g}g</span>` : "",
        n.fat_g         ? `<span class="meta-pill pill-fat">Lemak ${n.fat_g}g</span>` : "",
        n.fiber_g       ? `<span class="meta-pill pill-fiber">Serat ${n.fiber_g}g</span>` : "",
      ].join("");
      rows += `<div class="food-row"><span class="food-name">${item.name}</span><div class="food-meta">${pills}</div></div>`;
    });
    drinks.forEach(d => {
      rows += `<div class="food-row"><span class="food-name">${d.name}</span>
        <div class="food-meta"><span class="meta-pill pill-water">${d.quantity_ml} ml</span></div></div>`;
    });
    if (!rows) rows = `<p class="empty-meal">Belum ada catatan…</p>`;

    sec.innerHTML = `
      <div class="meal-header open" onclick="toggleMeal(this)">
        <div class="meal-label">
          <span class="meal-badge ${meta.cls}">${meta.label}</span>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          ${mealCal > 0 ? `<span class="meal-cal-badge">${Math.round(mealCal)} kkal</span>` : ""}
          <span class="chevron open">▼</span>
        </div>
      </div>
      <div class="meal-body open">${rows}</div>
    `;
    container.appendChild(sec);
  });

  // Notes
  document.getElementById("notesText").textContent =
    d?.notes || "Belum ada catatan hari ini.";

  // Date display
  const dateObj = new Date(state.date + "T00:00:00");
  document.getElementById("dateSmall").textContent =
    dateObj.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

function toggleMeal(header) {
  const body = header.nextElementSibling;
  const isOpen = body.classList.toggle("open");
  header.classList.toggle("open", isOpen);
  header.querySelector(".chevron").classList.toggle("open", isOpen);
}

// ─── Load diary ───────────────────────────────────────────────────────────────
async function loadDiary(date) {
  state.date = date;
  document.getElementById("dateInput").value = date;
  try {
    state.diary = await api.getDiary(date);
    renderDiary();
  } catch (e) {
    state.diary = null;
    renderDiary();
  }
}

async function loadTargets() {
  try {
    const list = await api.getTargets();
    state.targets = list[0] || null;
  } catch {}
}

// ─── Add entry modal ──────────────────────────────────────────────────────────
function openModal() { document.getElementById("modalOverlay").classList.add("show"); }
function closeModal() {
  document.getElementById("modalOverlay").classList.remove("show");
  document.getElementById("entryForm").reset();
}

async function saveEntry() {
  const name  = document.getElementById("fName").value.trim();
  const meal  = document.getElementById("fMeal").value;
  const time  = document.getElementById("fTime").value;
  if (!name) { showToast("Nama makanan wajib diisi", "error"); return; }

  // Build current diary
  const diary = state.diary || { date: state.date, meals: [], drinks: [], notes: "" };

  const nutrition = {
    calories_kcal:    parseFloat(document.getElementById("fCal").value)     || 0,
    sugar_g:          parseFloat(document.getElementById("fSugar").value)   || 0,
    protein_g:        parseFloat(document.getElementById("fProtein").value) || 0,
    fat_g:            parseFloat(document.getElementById("fFat").value)     || 0,
    fat_saturated_g:  parseFloat(document.getElementById("fFatSat").value)  || 0,
    fiber_g:          parseFloat(document.getElementById("fFiber").value)   || 0,
    sodium_mg:        parseFloat(document.getElementById("fSodium").value)  || 0,
    water_ml:         0,
  };

  if (meal === "minuman") {
    const qty = parseFloat(document.getElementById("fWater").value) || 0;
    diary.drinks = diary.drinks || [];
    diary.drinks.push({
      drink_id: `drink_${Date.now()}`,
      name, time,
      quantity_ml: qty,
      caffeine_mg: parseFloat(document.getElementById("fCaffeine").value) || 0,
    });
  } else {
    diary.meals = diary.meals || [];
    let mealGroup = diary.meals.find(m => m.type === meal);
    if (!mealGroup) {
      mealGroup = { meal_id: `meal_${Date.now()}`, type: meal, time, items: [] };
      diary.meals.push(mealGroup);
    }
    mealGroup.items.push({
      item_id: `item_${Date.now()}`,
      name,
      quantity: parseFloat(document.getElementById("fQty").value) || 1,
      unit: document.getElementById("fUnit").value || "porsi",
      nutrition,
    });
  }

  const btn = document.getElementById("btnSave");
  setLoading(btn, true);
  try {
    state.diary = await api.saveDiary({ ...diary, target_id: state.targets?.target_id });
    closeModal();
    renderDiary();
    showToast("Entri disimpan!", "success");
  } catch (e) {
    showToast(e.message, "error");
  } finally {
    setLoading(btn, false);
  }
}

// ─── Auth handlers ────────────────────────────────────────────────────────────
async function handleLogin(e) {
  e.preventDefault();
  const btn = document.getElementById("btnLogin");
  setLoading(btn, true);
  try {
    const data = await api.login(
      document.getElementById("loginUser").value.trim(),
      document.getElementById("loginPass").value,
    );
    saveAuth(data.token, { user_id: data.user_id, name: data.name });
    await initApp();
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    setLoading(btn, false);
  }
}

async function handleRegister(e) {
  e.preventDefault();
  const btn = document.getElementById("btnRegister");
  setLoading(btn, true);
  try {
    const data = await api.register({
      username: document.getElementById("regUser").value.trim(),
      password: document.getElementById("regPass").value,
      name:     document.getElementById("regName").value.trim(),
    });
    saveAuth(data.token, { user_id: data.user_id, name: data.name });
    await initApp();
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    setLoading(btn, false);
  }
}

function handleLogout() {
  clearAuth();
  showPage("authPage");
}

// ─── Init ─────────────────────────────────────────────────────────────────────
async function initApp() {
  document.getElementById("userName").textContent = state.user?.name || "";
  showPage("appPage");
  await loadTargets();
  await loadDiary(state.date);
}

document.addEventListener("DOMContentLoaded", () => {
  if (loadAuth()) {
    initApp();
  } else {
    showPage("authPage");
  }

  document.getElementById("loginForm").addEventListener("submit", handleLogin);
  document.getElementById("registerForm").addEventListener("submit", handleRegister);
  document.getElementById("dateInput").addEventListener("change", e => loadDiary(e.target.value));
  document.getElementById("modalOverlay").addEventListener("click", e => {
    if (e.target === document.getElementById("modalOverlay")) closeModal();
  });
});
