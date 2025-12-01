import mongoose,{Schema} from "mongoose";
const notificationSchema = new Schema({
  recipientType: {
    type: String,
    enum: ['Student', 'Admin', 'All Students', 'Specific Branch', 'Specific Year'],
    required: true
  },
  
  recipients: [{
    type: mongoose.Schema.Types.ObjectId,
    refPath: 'recipientType'
  }],

  filters: {
    branches: [String],
    graduationYears: [Number],
    courses: [String]
  },

  title: {
    type: String,
    required: true
  },
  
  message: {
    type: String,
    required: true
  },

  type: {
    type: String,
    enum: ['Company Alert', 'Interview Schedule', 'Result', 'General', 'Urgent'],
    default: 'General'
  },

  relatedCompany: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company'
  },

  isRead: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId
    },
    readAt: Date
  }],

  sentBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin'
  }
}, {
  timestamps: true
});

notificationSchema.index({ recipientType: 1 });
notificationSchema.index({ createdAt: -1 });

export const Notification = mongoose.model.Notification || mongoose.model('Notification', notificationSchema);