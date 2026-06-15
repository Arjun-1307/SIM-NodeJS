const express = require("express");
const router = express.Router();
const PerformanceLog = require("../models/PerformanceLog");

// GET all performance logs (with optional filters)
router.get("/logs", async (req, res) => {
  try {
    const { studentId, courseId, grade, department, limit = 100 } = req.query;
    const filter = {};
    if (studentId) filter.studentId = Number(studentId);
    if (courseId)  filter.courseId  = Number(courseId);
    if (grade)     filter.grade     = grade.toUpperCase();
    if (department) filter.department = { $regex: department, $options: "i" };

    const logs = await PerformanceLog.find(filter)
      .sort({ loggedAt: -1 })
      .limit(Number(limit));

    res.json({ success: true, count: logs.length, data: logs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST — create a new performance log entry
router.post("/logs", async (req, res) => {
  try {
    const log = new PerformanceLog(req.body);
    await log.save();
    res.status(201).json({ success: true, data: log });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// POST — bulk insert (sync from PostgreSQL marks)
router.post("/logs/bulk", async (req, res) => {
  try {
    const { logs } = req.body;
    if (!Array.isArray(logs) || logs.length === 0) {
      return res.status(400).json({ success: false, message: "logs array required" });
    }
    const inserted = await PerformanceLog.insertMany(logs, { ordered: false });
    res.status(201).json({ success: true, count: inserted.length, data: inserted });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// GET — grade distribution analytics
router.get("/grade-distribution", async (req, res) => {
  try {
    const result = await PerformanceLog.aggregate([
      { $group: { _id: "$grade", count: { $sum: 1 }, avgTotal: { $avg: "$totalMarks" } } },
      { $sort: { _id: 1 } },
    ]);
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET — top performers
router.get("/top-performers", async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    const result = await PerformanceLog.aggregate([
      {
        $group: {
          _id: { studentId: "$studentId", studentName: "$studentName", rollNumber: "$rollNumber" },
          avgTotal: { $avg: "$totalMarks" },
          courses: { $addToSet: "$courseName" },
        },
      },
      { $sort: { avgTotal: -1 } },
      { $limit: Number(limit) },
    ]);
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET — weak students (totalMarks < threshold per course)
router.get("/weak-students", async (req, res) => {
  try {
    const threshold = Number(req.query.threshold) || 50;
    const result = await PerformanceLog.find({ totalMarks: { $lt: threshold } })
      .sort({ totalMarks: 1 })
      .limit(50);
    res.json({ success: true, count: result.length, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE — clear all logs
router.delete("/logs", async (req, res) => {
  try {
    await PerformanceLog.deleteMany({});
    res.json({ success: true, message: "All logs deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
