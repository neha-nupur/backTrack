const mongoose = require('mongoose');

const SUBMISSION_VERDICT = Object.freeze({
  ACCEPTED: 'ACCEPTED',
  PARTIAL: 'PARTIAL',
  WRONG_ANSWER: 'WRONG_ANSWER',
  COMPILATION_ERROR: 'COMPILATION_ERROR',
  RUNTIME_ERROR: 'RUNTIME_ERROR',
  TIME_LIMIT_EXCEEDED: 'TIME_LIMIT_EXCEEDED',
});

const codeSubmissionSchema = new mongoose.Schema(
  {
    contestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contest',
      required: true,
      index: true,
    },
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ContestQuestion',
      required: true,
      index: true,
    },
    participantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Participant',
      required: true,
      index: true,
    },
    language: {
      type: String,
      enum: ['java', 'cpp', 'python', 'javascript'],
      required: true,
    },
    sourceCode: {
      type: String,
      required: true,
    },
    verdict: {
      type: String,
      enum: Object.values(SUBMISSION_VERDICT),
      required: true,
    },
    passedCount: {
      type: Number,
      default: 0,
    },
    totalCount: {
      type: Number,
      default: 0,
    },
    score: {
      type: Number,
      default: 0,
    },
    executionTimeMs: {
      type: Number,
      default: 0,
    },
    memoryKb: {
      type: Number,
      default: 0,
    },
    errorMessage: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
  }
);

codeSubmissionSchema.index({ contestId: 1, participantId: 1, createdAt: -1 });
codeSubmissionSchema.index({ contestId: 1, questionId: 1, createdAt: -1 });

const CodeSubmission = mongoose.model('CodeSubmission', codeSubmissionSchema);
CodeSubmission.SUBMISSION_VERDICT = SUBMISSION_VERDICT;

module.exports = CodeSubmission;
