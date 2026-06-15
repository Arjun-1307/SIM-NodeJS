const mongoose = require("mongoose");

const performanceLogSchema = new mongoose.Schema(
  {
    studentId: { type: Number, required: true },
    studentName: { type: String, required: true },
    rollNumber: { type: String },
    department: { type: String },
    courseId: { type: Number },
    courseName: { type: String },
    internalMarks: { type: Number },
    externalMarks: { type: Number },
    totalMarks: { type: Number },
    grade: { type: String },
    semester: { type: String },
    academicYear: { type: String },
    remarks: { type: String },
    loggedAt: { type: Date, default: Date.now },
  },
  { collection: "performance_logs" }
);

module.exports = mongoose.model("PerformanceLog", performanceLogSchema);
