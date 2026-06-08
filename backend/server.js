require("dotenv").config();
const http = require("http");
const { authMiddleware } = require("./middleware/auth");
const { handleRegister, handleLogin, handleGetProfile } = require("./routes/auth");
const { handleGetDiary, handleSaveDiary, handleDeleteDiary } = require("./routes/diary");
const { handleGetTargets, handleSaveTarget } = require("./routes/targets");

const PORT = process.env.PORT || 3000;
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || "*";

// ─── Helpers ────────────────────────────────────────────────────────────────

function sendJSON(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}

function setCORSHeaders(res, origin) {
  const allowed = FRONTEND_ORIGIN === "*" ? "*" : FRONTEND_ORIGIN;
  res.setHeader("Access-Control-Allow-Origin", allowed);
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", chunk => (data += chunk));
    req.on("end", () => {
      try { resolve(data ? JSON.parse(data) : {}); }
      catch { reject(new Error("Invalid JSON")); }
    });
    req.on("error", reject);
  });
}

// ─── Router ─────────────────────────────────────────────────────────────────

async function router(req, res) {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const path = url.pathname;
  const method = req.method;

  setCORSHeaders(res, req.headers.origin);

  // Preflight
  if (method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  try {
    // ── Auth routes (public) ────────────────────────────────────────────────
    if (path === "/api/auth/register" && method === "POST") {
      const body = await readBody(req);
      return handleRegister(body, res);
    }

    if (path === "/api/auth/login" && method === "POST") {
      const body = await readBody(req);
      return handleLogin(body, res);
    }

    // ── Protected routes ────────────────────────────────────────────────────
    const user = authMiddleware(req);
    if (!user) return sendJSON(res, 401, { error: "Unauthorized" });

    // Profile
    if (path === "/api/me" && method === "GET") {
      return handleGetProfile(user, res);
    }

    // Diary
    if (path === "/api/diary") {
      if (method === "GET")    return handleGetDiary(user, url.searchParams, res);
      if (method === "POST")   { const b = await readBody(req); return handleSaveDiary(user, b, res); }
      if (method === "DELETE") return handleDeleteDiary(user, url.searchParams, res);
    }

    // Targets
    if (path === "/api/targets") {
      if (method === "GET")  return handleGetTargets(user, res);
      if (method === "POST") { const b = await readBody(req); return handleSaveTarget(user, b, res); }
    }

    // Health check
    if (path === "/api/health" && method === "GET") {
      return sendJSON(res, 200, { status: "ok", ts: new Date().toISOString() });
    }

    sendJSON(res, 404, { error: "Route tidak ditemukan" });

  } catch (err) {
    console.error("Server error:", err);
    sendJSON(res, 500, { error: "Internal server error" });
  }
}

// ─── Start ───────────────────────────────────────────────────────────────────

const server = http.createServer(router);
server.listen(PORT, () => {
  console.log(`🚀 Food Diary API berjalan di port ${PORT}`);
});
