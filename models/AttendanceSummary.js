const mongoose = require("mongoose");

const attendanceSummarySchema = new mongoose.Schema(
  {
    studentId: { type: Number, required: true },
    studentName: { type: String },
    rollNumber: { type: String },
    courseId: { type: Number },
    courseName: { type: String },
    totalClasses: { type: Number, default: 0 },
    attended: { type: Number, default: 0 },
    percentage: { type: Number, default: 0 },
    status: { type: String, enum: ["GOOD", "WARNING", "DETAINED"], default: "GOOD" },
    lastUpdated: { type: Date, default: Date.now },
  },
  { collection: "attendance_summaries" }
);

module.exports = mongoose.model("AttendanceSummary", attendanceSummarySchema);
