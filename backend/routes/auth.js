const { docClient } = require("../lib/dynamo");
const { PutCommand, GetCommand, QueryCommand } = require("@aws-sdk/lib-dynamodb");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const TABLE_USERS = "food_diary_users";
const TABLE_TARGETS = "food_diary_targets";

async function handleRegister(body, res) {
  const { username, password, name, age, weight_kg, height_cm, activity_level } = body;

  if (!username || !password || !name) {
    return sendJSON(res, 400, { error: "username, password, name wajib diisi" });
  }

  // Cek user sudah ada
  const existing = await docClient.send(new GetCommand({
    TableName: TABLE_USERS,
    Key: { user_id: username },
  }));
  if (existing.Item) return sendJSON(res, 409, { error: "Username sudah dipakai" });

  const hashed = await bcrypt.hash(password, 10);
  const userId = username;
  const targetId = `target_${userId}_default`;
  const now = new Date().toISOString().slice(0, 10);

  await docClient.send(new PutCommand({
    TableName: TABLE_USERS,
    Item: {
      user_id: userId,
      name,
      age: age || null,
      weight_kg: weight_kg || null,
      height_cm: height_cm || null,
      activity_level: activity_level || "moderate",
      password_hash: hashed,
      target_id: targetId,
      created_at: now,
    },
  }));

  await docClient.send(new PutCommand({
    TableName: TABLE_TARGETS,
    Item: {
      target_id: targetId,
      user_id: userId,
      label: "Default",
      effective_from: now,
      effective_until: null,
      targets: {
        calories_kcal: 2000,
        water_ml: 2000,
        protein_g: 60,
        sugar_g: 25,
        fat_g: 65,
        fiber_g: 25,
        caffeine_mg: 200,
      },
    },
  }));

  const token = jwt.sign({ user_id: userId, name }, process.env.JWT_SECRET, { expiresIn: "7d" });
  return sendJSON(res, 201, { token, user_id: userId, name });
}

async function handleLogin(body, res) {
  const { username, password } = body;
  if (!username || !password) {
    return sendJSON(res, 400, { error: "username dan password wajib diisi" });
  }

  const result = await docClient.send(new GetCommand({
    TableName: TABLE_USERS,
    Key: { user_id: username },
  }));

  if (!result.Item) return sendJSON(res, 401, { error: "Username atau password salah" });

  const valid = await bcrypt.compare(password, result.Item.password_hash);
  if (!valid) return sendJSON(res, 401, { error: "Username atau password salah" });

  const token = jwt.sign(
    { user_id: result.Item.user_id, name: result.Item.name },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );

  return sendJSON(res, 200, {
    token,
    user_id: result.Item.user_id,
    name: result.Item.name,
    target_id: result.Item.target_id,
  });
}

async function handleGetProfile(user, res) {
  const result = await docClient.send(new GetCommand({
    TableName: TABLE_USERS,
    Key: { user_id: user.user_id },
  }));
  if (!result.Item) return sendJSON(res, 404, { error: "User tidak ditemukan" });
  const { password_hash, ...safe } = result.Item;
  return sendJSON(res, 200, safe);
}

function sendJSON(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}

module.exports = { handleRegister, handleLogin, handleGetProfile };
