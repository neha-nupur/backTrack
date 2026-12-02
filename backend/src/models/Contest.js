const mongoose = require('mongoose');

const CONTEST_STATUS = Object.freeze({
  DRAFT: 'DRAFT',
  PUBLISHED: 'PUBLISHED',
  ACTIVE: 'ACTIVE',
  COMPLETED: 'COMPLETED',
});

const contestSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Contest title is required'],
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    bannerUrl: {
      type: String,
      default: '',
      trim: true,
    },
    startTime: {
      type: Date,
      required: [true, 'Contest start time is required'],
    },
    endTime: {
      type: Date,
      required: [true, 'Contest end time is required'],
    },
    durationMinutes: {
      type: Number,
      required: [true, 'Contest duration is required'],
      min: [1, 'Duration must be at least 1 minute'],
    },
    registrationOpen: {
      type: Boolean,
      default: true,
    },
    maxParticipants: {
      type: Number,
      default: null,
      min: [1, 'Maximum participants must be at least 1'],
    },
    status: {
      type: String,
      enum: Object.values(CONTEST_STATUS),
      default: CONTEST_STATUS.DRAFT,
    },
    expectedQuestionCount: {
      type: Number,
      default: 5,
      min: [1, 'Expected question count must be at least 1'],
    },
    questionCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalMarks: {
      type: Number,
      default: 0,
      min: 0,
    },
    scoringRules: {
      mode: {
        type: String,
        enum: ['STANDARD', 'PARTIAL'],
        default: 'STANDARD',
      },
      penaltyMinutes: {
        type: Number,
        default: 0,
        min: 0,
      },
      notes: {
        type: String,
        default: '',
        trim: true,
      },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      default: null,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
  }
);

contestSchema.index({ status: 1, startTime: 1, endTime: 1 });
contestSchema.index({ title: 1 });

const Contest = mongoose.model('Contest', contestSchema);
Contest.CONTEST_STATUS = CONTEST_STATUS;

module.exports = Contest;
