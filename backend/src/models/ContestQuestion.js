const mongoose = require('mongoose');

const DIFFICULTY_LEVELS = Object.freeze({
  EASY: 'EASY',
  MEDIUM: 'MEDIUM',
  HARD: 'HARD',
});

const sampleCaseSchema = new mongoose.Schema(
  {
    input: { type: String, default: '' },
    output: { type: String, required: [true, 'Sample output is required'] },
    explanation: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const hiddenCaseSchema = new mongoose.Schema(
  {
    input: { type: String, default: '' },
    output: { type: String, required: [true, 'Hidden test case output is required'] },
  },
  { _id: false }
);

const contestQuestionSchema = new mongoose.Schema(
  {
    contestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contest',
      required: [true, 'Contest ID reference is required'],
      index: true,
    },
    order: {
      type: Number,
      required: true,
      min: 1,
    },
    title: {
      type: String,
      required: [true, 'Question title is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Problem description is required'],
      trim: true,
    },
    difficulty: {
      type: String,
      enum: Object.values(DIFFICULTY_LEVELS),
      default: DIFFICULTY_LEVELS.EASY,
    },
    inputFormat: {
      type: String,
      default: '',
      trim: true,
    },
    outputFormat: {
      type: String,
      default: '',
      trim: true,
    },
    constraints: {
      type: String,
      default: '',
      trim: true,
    },
    sampleCases: {
      type: [sampleCaseSchema],
      default: [],
    },
    hiddenCases: {
      type: [hiddenCaseSchema],
      default: [],
    },
    hints: {
      type: [String],
      default: [],
    },
    points: {
      type: Number,
      required: true,
      default: 100,
      min: [1, 'Points must be at least 1'],
    },
    timeLimitMs: {
      type: Number,
      default: 2000,
      min: [100, 'Time limit must be at least 100ms'],
      max: [30000, 'Time limit cannot exceed 30000ms'],
    },
    memoryLimitMb: {
      type: Number,
      default: 256,
      min: [16, 'Memory limit must be at least 16MB'],
      max: [1024, 'Memory limit cannot exceed 1024MB'],
    },
    starterCode: {
      java: { type: String, default: '' },
      cpp: { type: String, default: '' },
      python: { type: String, default: '' },
      javascript: { type: String, default: '' },
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
  }
);

contestQuestionSchema.index({ contestId: 1, order: 1 });

const ContestQuestion = mongoose.model('ContestQuestion', contestQuestionSchema);
ContestQuestion.DIFFICULTY_LEVELS = DIFFICULTY_LEVELS;

module.exports = ContestQuestion;
