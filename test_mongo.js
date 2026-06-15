/**
 * MongoDB Atlas Connection Test for SIM Project
 * 
 * BEFORE RUNNING:
 *   1. Open Stdbackend/Stdnodejs/.env
 *   2. Replace MONGODB_URI with your Atlas string
 *   3. Run: node test_mongo.js
 */
require("dotenv").config();
const mongoose = require("mongoose");

const URI = process.env.MONGODB_URI;
const DB  = process.env.MONGODB_DB || "studentdb";

if (!URI || URI.includes("YOUR_USERNAME")) {
  console.error("\n[ERROR] MONGODB_URI not set in .env file!");
  console.error("\nSteps to fix:");
  console.error("  1. Go to https://cloud.mongodb.com");
  console.error("  2. Click your Cluster -> Connect -> Drivers -> Node.js");
  console.error("  3. Copy the connection string");
  console.error("  4. Open: Stdbackend/Stdnodejs/.env");
  console.error("  5. Replace the MONGODB_URI line with your string");
  console.error("  6. Run this script again\n");
  process.exit(1);
}

console.log("\nConnecting to MongoDB Atlas...");
console.log("DB:", DB);
console.log("-".repeat(50));

mongoose
  .connect(URI, {
    dbName: DB,
    serverSelectionTimeoutMS: 10000,
  })
  .then(async () => {
    console.log("\n[OK] MongoDB Atlas Connected Successfully!");
    const db = mongoose.connection.db;

    // Auto-create all needed collections
    const needed = [
      "performance_logs",
      "analytics_data",
      "attendance_summaries",
      "student_embeddings",
    ];

    const existing = (await db.listCollections().toArray()).map((c) => c.name);
    console.log("\nSetting up collections...");

    for (const col of needed) {
      if (!existing.includes(col)) {
        await db.createCollection(col);
        console.log("  [CREATED] " + col);
      } else {
        const count = await db.collection(col).countDocuments();
        console.log("  [EXISTS]  " + col.padEnd(25) + count + " documents");
      }
    }

    console.log("\n[DONE] MongoDB Atlas is ready!");
    console.log("  Now start Node.js: npm run dev");
    process.exit(0);
  })
  .catch((err) => {
    console.error("\n[FAILED] Cannot connect to MongoDB Atlas!");
    console.error("Reason:", err.message);
    console.error("\nCommon fixes:");
    console.error("  1. Check your Atlas password has no special chars (encode them)");
    console.error("  2. Go to Atlas -> Network Access -> Add IP -> 0.0.0.0/0 (Allow All)");
    console.error("  3. Make sure your cluster is not paused");
    process.exit(1);
  });
