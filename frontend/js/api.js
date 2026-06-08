const api = {
  _token() { return localStorage.getItem("fd_token"); },

  async _fetch(path, options = {}) {
    const token = this._token();
    const res = await fetch(`${CONFIG.API_BASE}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Request gagal");
    return data;
  },

  // Auth
  login(username, password) {
    return this._fetch("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });
  },
  register(payload) {
    return this._fetch("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  getProfile() { return this._fetch("/api/me"); },

  // Diary
  getDiary(date) {
    return this._fetch(`/api/diary${date ? `?date=${date}` : ""}`);
  },
  saveDiary(payload) {
    return this._fetch("/api/diary", { method: "POST", body: JSON.stringify(payload) });
  },
  deleteDiary(date) {
    return this._fetch(`/api/diary?date=${date}`, { method: "DELETE" });
  },

  // Targets
  getTargets()      { return this._fetch("/api/targets"); },
  saveTarget(data)  {
    return this._fetch("/api/targets", { method: "POST", body: JSON.stringify(data) });
  },
};
