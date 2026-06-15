require("dotenv").config();
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const mongoose = require("mongoose");

const analyticsRoutes = require("./routes/analytics");
const performanceRoutes = require("./routes/performance");
const attendanceRoutes = require("./routes/attendance");

const app = express();
const PORT = process.env.PORT || 5001;

// ─── Middleware ────────────────────────────────────────────────────────────────
app.use(cors({ origin: "*" }));
app.use(express.json());
app.use(morgan("dev"));

// ─── MongoDB Connection ────────────────────────────────────────────────────────
mongoose
  .connect(process.env.MONGODB_URI, {
    dbName: process.env.MONGODB_DB,
  })
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.error("❌ MongoDB error:", err));

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use("/api/analytics", analyticsRoutes);
app.use("/api/performance", performanceRoutes);
app.use("/api/attendance", attendanceRoutes);

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get("/", (req, res) => {
  res.json({
    service: "SIM Node.js Service",
    status: "running",
    port: PORT,
    endpoints: [
      "GET  /api/analytics/summary",
      "GET  /api/analytics/department-stats",
      "GET  /api/performance/logs",
      "POST /api/performance/logs",
      "GET  /api/attendance/summary",
    ],
  });
});

app.listen(PORT, () =>
  console.log(`🚀 Node.js SIM service running on http://localhost:${PORT}`)
);
