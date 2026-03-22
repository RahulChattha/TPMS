import mongoose,{Schema} from "mongoose";
const companySchema = new Schema({
  companyName: {
    type: String,
    required: true,
    trim: true
  },
  
  description: {
    type: String,
    required: true
  },
  website: {
    type: String
  },
  industry: {
    type: String,
    required: true // IT, Finance, Manufacturing, etc.
  },
  
  // Job Details
  jobDetails: {
    jobRole: {
      type: String,
      required: true
    },
    jobDescription: {
      type: String,
      required: true
    },
    jobType: {
      type: String,
      enum: ['Full-Time', 'Internship', 'Part-Time', 'Contract'],
      default: 'Full-Time'
    },
    workMode: {
      type: String,
      enum: ['On-site', 'Remote', 'Hybrid'],
      default: 'On-site'
    },
    locations: [{
      type: String
    }]
  },

  // Package Details // not required as intern aur full time 
  packageDetails: {
    ctc: {
      type: Number,
      required: true 
    },
    baseSalary: {
      type: Number
    },
    stipend: {
      type: Number 
    },
    bond: {
      hasBond: {
        type: Boolean,
        default: false
      },
      duration: Number, 
      amount: Number
    }
  },

  // Eligibility Criteria
  eligibilityCriteria: {
    courses: [{
      type: String 
    }],
    branches: [{
      type: String 
    }],
    minimumCGPA: {
      type: Number,
      required: true,
      default: 6.0
    },
    allowedBacklogs: {
      type: Number,
      default: 0
    },
    graduationYear: [{
      type: Number 
    }],
    gapYearAllowed: {
      type: Boolean,
      default: false
    }
  },

  // Selection Process
  selectionProcess: {
    rounds: [{
      roundName: String, 
      description: String
    }],
    requiredDocuments: [{
      type: String 
    }]
  },

  // Important Dates
  timeline: {
    postingDate: {
      type: Date,
      default: Date.now
    },
    registrationStartDate: {
      type: Date,
      required: true
    },
    registrationEndDate: {
      type: Date,
      required: true
    },
    driveDate: {
      type: Date
    }
  },

  // Status and Applications
  status: {
    type: String,
    enum: ['Active', 'Closed', 'Completed', 'Cancelled'],
    default: 'Active'
  },
  
  appliedStudents: [{
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student'
    },
    appliedAt: {
      type: Date,
      default: Date.now
    }
  }],

  selectedStudents: [{
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student'
    },
    selectedAt: Date
  }],

  // Communications/Updates
  communications: [{
    message: {
      type: String,
      required: true
    },
    sentBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      required: true
    },
    sentAt: {
      type: Date,
      default: Date.now
    },
    recipientCount: {
      type: Number,
      default: 0
    }
  }],

  // Additional Info
  contactPerson: {
    name: String,
    email: String,
    phone: String
  },

  selectedStudentsFile: {
    fileName: String,
    fileUrl: String,
    uploadedAt: Date
  },
  
  postedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin',
    required: true
  }
}, {
  timestamps: true
});

companySchema.index({ companyName: 1 });
companySchema.index({ status: 1 });
companySchema.index({ 'timeline.registrationEndDate': 1 });

// Method to check if registration is open
companySchema.methods.isRegistrationOpen = function() {
  const now = new Date();
  return now >= this.timeline.registrationStartDate && 
         now <= this.timeline.registrationEndDate &&
         this.status === 'Active';
};

export const Company = mongoose.models.Company || mongoose.model('Company', companySchema);