const mongoose = require('mongoose');

const PARTICIPATION_STATUS = Object.freeze({
  REGISTERED: 'REGISTERED',
  IN_PROGRESS: 'IN_PROGRESS',
  SUBMITTED: 'SUBMITTED',
});

const QUESTION_PROGRESS_STATUS = Object.freeze({
  NOT_ATTEMPTED: 'NOT_ATTEMPTED',
  ATTEMPTED: 'ATTEMPTED',
  SOLVED: 'SOLVED',
  SUBMITTED: 'SUBMITTED',
});

const questionProgressSchema = new mongoose.Schema(
  {
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ContestQuestion',
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(QUESTION_PROGRESS_STATUS),
      default: QUESTION_PROGRESS_STATUS.NOT_ATTEMPTED,
    },
    selectedLanguage: {
      type: String,
      enum: ['java', 'cpp', 'python', 'javascript'],
      default: 'python',
    },
    draftCode: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    bestScore: {
      type: Number,
      default: 0,
    },
    submissionCount: {
      type: Number,
      default: 0,
    },
    lastSubmittedAt: {
      type: Date,
      default: null,
    },
  },
  { _id: false }
);

const contestParticipationSchema = new mongoose.Schema(
  {
    contestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contest',
      required: true,
      index: true,
    },
    participantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Participant',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: Object.values(PARTICIPATION_STATUS),
      default: PARTICIPATION_STATUS.REGISTERED,
    },
    registeredAt: {
      type: Date,
      default: Date.now,
    },
    startedAt: {
      type: Date,
      default: null,
    },
    submittedAt: {
      type: Date,
      default: null,
    },
    timeSpentSeconds: {
      type: Number,
      default: 0,
    },
    totalScore: {
      type: Number,
      default: 0,
    },
    questionProgress: {
      type: [questionProgressSchema],
      default: [],
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
  }
);

contestParticipationSchema.index({ contestId: 1, participantId: 1 }, { unique: true });
contestParticipationSchema.index({ contestId: 1, totalScore: -1, timeSpentSeconds: 1 });

const ContestParticipation = mongoose.model('ContestParticipation', contestParticipationSchema);
ContestParticipation.PARTICIPATION_STATUS = PARTICIPATION_STATUS;
ContestParticipation.QUESTION_PROGRESS_STATUS = QUESTION_PROGRESS_STATUS;

module.exports = ContestParticipation;
