/**
 * setup-dynamo.js
 * Jalankan sekali untuk membuat semua tabel DynamoDB:
 *   node setup-dynamo.js
 */
require("dotenv").config();
const { DynamoDBClient, CreateTableCommand, ListTablesCommand } = require("@aws-sdk/client-dynamodb");

const client = new DynamoDBClient({
  region: process.env.AWS_REGION || "ap-southeast-1",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

const tables = [
  {
    TableName: "food_diary_users",
    KeySchema: [{ AttributeName: "user_id", KeyType: "HASH" }],
    AttributeDefinitions: [{ AttributeName: "user_id", AttributeType: "S" }],
    BillingMode: "PAY_PER_REQUEST",
  },
  {
    TableName: "food_diary_targets",
    KeySchema: [
      { AttributeName: "user_id",   KeyType: "HASH" },
      { AttributeName: "target_id", KeyType: "RANGE" },
    ],
    AttributeDefinitions: [
      { AttributeName: "user_id",   AttributeType: "S" },
      { AttributeName: "target_id", AttributeType: "S" },
    ],
    BillingMode: "PAY_PER_REQUEST",
  },
  {
    TableName: "food_diary_entries",
    KeySchema: [
      { AttributeName: "user_id", KeyType: "HASH" },
      { AttributeName: "date",    KeyType: "RANGE" },
    ],
    AttributeDefinitions: [
      { AttributeName: "user_id", AttributeType: "S" },
      { AttributeName: "date",    AttributeType: "S" },
    ],
    BillingMode: "PAY_PER_REQUEST",
  },
];

async function setup() {
  const existing = await client.send(new ListTablesCommand({}));
  for (const table of tables) {
    if (existing.TableNames.includes(table.TableName)) {
      console.log(`✅ Sudah ada: ${table.TableName}`);
      continue;
    }
    try {
      await client.send(new CreateTableCommand(table));
      console.log(`🆕 Dibuat:    ${table.TableName}`);
    } catch (err) {
      console.error(`❌ Gagal buat ${table.TableName}:`, err.message);
    }
  }
  console.log("\nSetup selesai.");
}

setup();
