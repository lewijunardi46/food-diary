const { docClient } = require("../lib/dynamo");
const { PutCommand, GetCommand, QueryCommand, DeleteCommand } = require("@aws-sdk/lib-dynamodb");

const TABLE_DIARY = "food_diary_entries";

function sendJSON(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}

// GET /api/diary?date=2026-06-08
async function handleGetDiary(user, query, res) {
  const date = query.get("date");
  if (date) {
    // Single day
    const result = await docClient.send(new GetCommand({
      TableName: TABLE_DIARY,
      Key: { user_id: user.user_id, date },
    }));
    return sendJSON(res, 200, result.Item || null);
  }

  // List semua diary user
  const result = await docClient.send(new QueryCommand({
    TableName: TABLE_DIARY,
    KeyConditionExpression: "user_id = :uid",
    ExpressionAttributeValues: { ":uid": user.user_id },
    ScanIndexForward: false,
    Limit: 30,
  }));
  return sendJSON(res, 200, result.Items || []);
}

// POST /api/diary — create atau update full day
async function handleSaveDiary(user, body, res) {
  const { date, meals, drinks, notes, weight_kg, mood, energy_level } = body;
  if (!date) return sendJSON(res, 400, { error: "date wajib diisi" });

  // Hitung summary otomatis
  const summary = computeSummary(meals || [], drinks || []);

  const item = {
    user_id: user.user_id,
    date,
    target_id: body.target_id || null,
    weight_kg: weight_kg || null,
    mood: mood || null,
    energy_level: energy_level || null,
    notes: notes || "",
    meals: meals || [],
    drinks: drinks || [],
    summary,
    updated_at: new Date().toISOString(),
  };

  await docClient.send(new PutCommand({ TableName: TABLE_DIARY, Item: item }));
  return sendJSON(res, 200, item);
}

// DELETE /api/diary?date=2026-06-08
async function handleDeleteDiary(user, query, res) {
  const date = query.get("date");
  if (!date) return sendJSON(res, 400, { error: "date wajib diisi" });
  await docClient.send(new DeleteCommand({
    TableName: TABLE_DIARY,
    Key: { user_id: user.user_id, date },
  }));
  return sendJSON(res, 200, { deleted: true, date });
}

function computeSummary(meals, drinks) {
  let cal = 0, sugar = 0, protein = 0, fat = 0, fiber = 0, water = 0, sodium = 0;
  meals.forEach(meal => {
    (meal.items || []).forEach(item => {
      const n = item.nutrition || {};
      cal     += n.calories_kcal    || 0;
      sugar   += n.sugar_g          || 0;
      protein += n.protein_g        || 0;
      fat     += n.fat_g            || 0;
      fiber   += n.fiber_g          || 0;
      sodium  += n.sodium_mg        || 0;
      water   += n.water_ml         || 0;
    });
  });
  drinks.forEach(d => { water += d.quantity_ml || 0; });
  return {
    total_calories_kcal: Math.round(cal * 10) / 10,
    total_sugar_g:       Math.round(sugar * 10) / 10,
    total_protein_g:     Math.round(protein * 10) / 10,
    total_fat_g:         Math.round(fat * 10) / 10,
    total_fiber_g:       Math.round(fiber * 10) / 10,
    total_water_ml:      Math.round(water),
    total_sodium_mg:     Math.round(sodium),
  };
}

module.exports = { handleGetDiary, handleSaveDiary, handleDeleteDiary };
