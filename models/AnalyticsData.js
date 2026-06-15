const mongoose = require("mongoose");

const analyticsDataSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["department_summary", "course_summary", "grade_distribution", "attendance_summary"],
      required: true,
    },
    label: { type: String, required: true },
    data: { type: mongoose.Schema.Types.Mixed },
    generatedAt: { type: Date, default: Date.now },
  },
  { collection: "analytics_data" }
);

module.exports = mongoose.model("AnalyticsData", analyticsDataSchema);
