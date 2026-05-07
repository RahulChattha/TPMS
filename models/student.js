import mongoose,{Schema} from "mongoose";

const studentSchema = new Schema({
 //personalInfo
  personalInfo: {
    firstName: {
      type: String,
      required: true,
      trim: true
    },
    lastName: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    phone: {
      type: String,
      required: true
    },
    dateOfBirth: {
      type: Date,
      required: true
    },
    gender: {
      type: String,
      enum: ['Male', 'Female', 'Other'],
      required: true
    },
    address: {
      street: String,
      city: String,
      state: String,
      pincode: String
    }
  },


  // Academic Information
  academicInfo: {
    enrollmentNumber: {
      type: String,
      required: true,
      unique: true
    },
    course: {
      type: String,
      required: true 
    },
    branch: {
      type: String,
      required: true 
    },
    semester: {
      type: Number,
      required: true
    },
    yearOfAdmission: {
      type: Number,
      required: true
    },
    expectedGraduationYear: {
      type: Number,
      required: true
    },
    cgpa: {
      type: Number,
      required: true,
      min: 0,
      max: 10
    },
    backlogs: {
      type: Number,
      default: 0
    }
  },

  // Previous Education
  previousEducation: {
    XthMarks: {
      percentage: {
        type: Number,
        required: true
      },
      board: String,
      yearOfPassing: Number
    },
    XIIthMarks: {
      percentage: {
        type: Number,
        required: true
      },
      board: String,
      stream: String, // Science, Commerce, Arts
      yearOfPassing: Number
    },
    diploma: {
      hasCompleted: {
        type: Boolean,
        default: false
      },
      percentage: Number,
      specialization: String,
      yearOfPassing: Number
    }
  },

  

  // Placement Related
  placementInfo: {
    isPlacementEligible: {
      type: Boolean,
      default: true
    },
    appliedCompanies: [{
      companyId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Company'
      },
      appliedAt: {
        type: Date,
        default: Date.now
      },
      status: {
        type: String,
        enum: ['Applied', 'Shortlisted', 'Interview Scheduled', 'Selected', 'Rejected'],
        default: 'Applied'
      }
    }],
    resume: {
      fileName: String,
      fileUrl: String,
      uploadedAt: Date
    },
    placementStatus: {
      type: String,
      enum: ['Not Placed', 'Placed', 'Higher Studies', 'Not Interested'],
      default: 'Not Placed'
    },
    placedCompany: {
      companyId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Company'
      },
      companyName: String,
      package: Number,
      role: String,
      joiningDate: Date,
      offerLetterUrl: String
    }
  },

  // Account Information
  accountInfo: {
    password: {
      type: String,
      required: true
    },
    isActive: {
      type: Boolean,
      default: true
    },
    isVerified: {
      type: Boolean,
      default: false
    },
    lastLogin: {
      type: Date
    }
  }
}, {
  timestamps: true  // Adds createdAt and updatedAt
});

// Indexes for better query performance
// Note: email and enrollmentNumber already have indexes from unique: true
studentSchema.index({ 'academicInfo.branch': 1 });
studentSchema.index({ 'placementInfo.placementStatus': 1 });

// Virtual for full name
studentSchema.virtual('fullName').get(function() {
  return `${this.personalInfo.firstName} ${this.personalInfo.lastName}`;
});



export const Student = mongoose.models.Student || mongoose.model("Student", studentSchema);

