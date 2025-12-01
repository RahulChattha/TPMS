import mongoose,{Schema} from "mongoose";

const placementStatsSchema = new mongoose.Schema({
  academicYear: {
    type: String,
    required: true,
    unique: true // e.g., "2024-2025"
  },

  totalStudents: {
    type: Number,
    required: true
  },

  eligibleStudents: {
    type: Number,
    required: true
  },

  placedStudents: {
    type: Number,
    default: 0
  },

  companiesVisited: {
    type: Number,
    default: 0
  },

  highestPackage: {
    type: Number,
    default: 0
  },

  averagePackage: {
    type: Number,
    default: 0
  },

  branchWiseStats: [{
    branch: String,
    totalStudents: Number,
    placedStudents: Number,
    averagePackage: Number
  }],

  topRecruiters: [{
    companyName: String,
    studentsHired: Number
  }]
}, {
  timestamps: true
});

export const PlacementStats = mongoose.models.PlacementStats || mongoose.model('PlacementStats', placementStatsSchema);