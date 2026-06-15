const express = require("express");
const router = express.Router();
const AttendanceSummary = require("../models/AttendanceSummary");

// Helper: compute status from percentage
function computeStatus(percentage) {
  if (percentage >= 75) return "GOOD";
  if (percentage >= 60) return "WARNING";
  return "DETAINED";
}

// GET — all attendance summaries (with filters)
router.get("/summary", async (req, res) => {
  try {
    const { studentId, status, courseId } = req.query;
    const filter = {};
    if (studentId) filter.studentId = Number(studentId);
    if (status)    filter.status    = status.toUpperCase();
    if (courseId)  filter.courseId  = Number(courseId);

    const summaries = await AttendanceSummary.find(filter).sort({ percentage: 1 });
    res.json({ success: true, count: summaries.length, data: summaries });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST — upsert attendance summary for a student+course
router.post("/summary", async (req, res) => {
  try {
    const { studentId, courseId, totalClasses, attended, studentName, rollNumber, courseName } = req.body;

    if (!studentId || !courseId || totalClasses === undefined || attended === undefined) {
      return res.status(400).json({ success: false, message: "studentId, courseId, totalClasses, attended required" });
    }

    const percentage = totalClasses > 0 ? Math.round((attended / totalClasses) * 100) : 0;
    const status     = computeStatus(percentage);

    const record = await AttendanceSummary.findOneAndUpdate(
      { studentId: Number(studentId), courseId: Number(courseId) },
      {
        studentName,
        rollNumber,
        courseName,
        totalClasses: Number(totalClasses),
        attended: Number(attended),
        percentage,
        status,
        lastUpdated: new Date(),
      },
      { upsert: true, new: true }
    );

    res.json({ success: true, data: record });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// POST — bulk upsert attendance summaries
router.post("/summary/bulk", async (req, res) => {
  try {
    const { records } = req.body;
    if (!Array.isArray(records) || records.length === 0) {
      return res.status(400).json({ success: false, message: "records array required" });
    }

    const ops = records.map((r) => {
      const percentage = r.totalClasses > 0 ? Math.round((r.attended / r.totalClasses) * 100) : 0;
      const status     = computeStatus(percentage);
      return {
        updateOne: {
          filter: { studentId: r.studentId, courseId: r.courseId },
          update: { $set: { ...r, percentage, status, lastUpdated: new Date() } },
          upsert: true,
        },
      };
    });

    const result = await AttendanceSummary.bulkWrite(ops);
    res.json({ success: true, result });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// GET — students below 75% (at-risk)
router.get("/at-risk", async (req, res) => {
  try {
    const atRisk = await AttendanceSummary.find({ percentage: { $lt: 75 } }).sort({ percentage: 1 });
    res.json({ success: true, count: atRisk.length, data: atRisk });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET — overall attendance stats
router.get("/stats", async (req, res) => {
  try {
    const total    = await AttendanceSummary.countDocuments();
    const good     = await AttendanceSummary.countDocuments({ status: "GOOD" });
    const warning  = await AttendanceSummary.countDocuments({ status: "WARNING" });
    const detained = await AttendanceSummary.countDocuments({ status: "DETAINED" });
    const avgPct   = await AttendanceSummary.aggregate([
      { $group: { _id: null, avg: { $avg: "$percentage" } } },
    ]);

    res.json({
      success: true,
      data: {
        total,
        good,
        warning,
        detained,
        averagePercentage: avgPct[0]?.avg?.toFixed(1) || 0,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE — remove a summary by id
router.delete("/summary/:id", async (req, res) => {
  try {
    await AttendanceSummary.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "Deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
