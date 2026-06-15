const express = require("express");
const router = express.Router();
const AnalyticsData = require("../models/AnalyticsData");
const PerformanceLog = require("../models/PerformanceLog");
const AttendanceSummary = require("../models/AttendanceSummary");

// GET — overall dashboard summary
router.get("/summary", async (req, res) => {
  try {
    const totalLogs      = await PerformanceLog.countDocuments();
    const totalStudents  = await PerformanceLog.distinct("studentId");
    const avgMarks       = await PerformanceLog.aggregate([
      { $group: { _id: null, avg: { $avg: "$totalMarks" } } },
    ]);
    const gradeA         = await PerformanceLog.countDocuments({ grade: "A" });
    const gradeB         = await PerformanceLog.countDocuments({ grade: "B" });
    const gradeC         = await PerformanceLog.countDocuments({ grade: "C" });
    const gradeF         = await PerformanceLog.countDocuments({ grade: { $in: ["F", "FAIL"] } });
    const lowAttendance  = await AttendanceSummary.countDocuments({ status: "DETAINED" });
    const warnAttendance = await AttendanceSummary.countDocuments({ status: "WARNING" });

    res.json({
      success: true,
      data: {
        totalPerformanceLogs: totalLogs,
        uniqueStudents: totalStudents.length,
        averageTotalMarks: avgMarks[0]?.avg?.toFixed(2) || 0,
        gradeBreakdown: { A: gradeA, B: gradeB, C: gradeC, F: gradeF },
        attendanceAlerts: { detained: lowAttendance, warning: warnAttendance },
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET — department-wise performance stats
router.get("/department-stats", async (req, res) => {
  try {
    const result = await PerformanceLog.aggregate([
      {
        $group: {
          _id: "$department",
          avgMarks: { $avg: "$totalMarks" },
          studentCount: { $addToSet: "$studentId" },
          totalRecords: { $sum: 1 },
        },
      },
      {
        $project: {
          department: "$_id",
          avgMarks: { $round: ["$avgMarks", 2] },
          studentCount: { $size: "$studentCount" },
          totalRecords: 1,
        },
      },
      { $sort: { avgMarks: -1 } },
    ]);
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET — course-wise performance stats
router.get("/course-stats", async (req, res) => {
  try {
    const result = await PerformanceLog.aggregate([
      {
        $group: {
          _id: { courseId: "$courseId", courseName: "$courseName" },
          avgTotal: { $avg: "$totalMarks" },
          avgInternal: { $avg: "$internalMarks" },
          avgExternal: { $avg: "$externalMarks" },
          passCount: { $sum: { $cond: [{ $gte: ["$totalMarks", 50] }, 1, 0] } },
          failCount: { $sum: { $cond: [{ $lt: ["$totalMarks", 50] }, 1, 0] } },
          total: { $sum: 1 },
        },
      },
      { $sort: { avgTotal: -1 } },
    ]);
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET — all stored analytics records
router.get("/records", async (req, res) => {
  try {
    const records = await AnalyticsData.find().sort({ generatedAt: -1 }).limit(50);
    res.json({ success: true, data: records });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST — store an analytics snapshot
router.post("/records", async (req, res) => {
  try {
    const record = new AnalyticsData(req.body);
    await record.save();
    res.status(201).json({ success: true, data: record });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

module.exports = router;
