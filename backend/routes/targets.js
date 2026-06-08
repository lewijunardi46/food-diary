const { docClient } = require("../lib/dynamo");
const { PutCommand, GetCommand, QueryCommand } = require("@aws-sdk/lib-dynamodb");

const TABLE_TARGETS = "food_diary_targets";

function sendJSON(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}

// GET /api/targets — semua target milik user
async function handleGetTargets(user, res) {
  const result = await docClient.send(new QueryCommand({
    TableName: TABLE_TARGETS,
    KeyConditionExpression: "user_id = :uid",
    ExpressionAttributeValues: { ":uid": user.user_id },
  }));
  return sendJSON(res, 200, result.Items || []);
}

// POST /api/targets — tambah target baru
async function handleSaveTarget(user, body, res) {
  const { label, effective_from, targets } = body;
  if (!label || !effective_from || !targets) {
    return sendJSON(res, 400, { error: "label, effective_from, targets wajib diisi" });
  }

  const targetId = `target_${user.user_id}_${Date.now()}`;
  const item = {
    target_id: targetId,
    user_id: user.user_id,
    label,
    effective_from,
    effective_until: body.effective_until || null,
    targets: {
      calories_kcal: targets.calories_kcal || 2000,
      water_ml:      targets.water_ml      || 2000,
      protein_g:     targets.protein_g     || 60,
      sugar_g:       targets.sugar_g       || 25,
      fat_g:         targets.fat_g         || 65,
      fiber_g:       targets.fiber_g       || 25,
      caffeine_mg:   targets.caffeine_mg   || 200,
    },
  };

  await docClient.send(new PutCommand({ TableName: TABLE_TARGETS, Item: item }));

  // Tandai sebagai target aktif di profil user
  if (body.set_as_active) {
    const { PutCommand: Put } = require("@aws-sdk/lib-dynamodb");
    await docClient.send(new Put({
      TableName: "food_diary_users",
      Item: { user_id: user.user_id, target_id: targetId },
      ConditionExpression: "attribute_exists(user_id)",
    })).catch(() => {});
  }

  return sendJSON(res, 201, item);
}

module.exports = { handleGetTargets, handleSaveTarget };
