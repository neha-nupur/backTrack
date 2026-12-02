const mongoose = require('mongoose');
const AppError = require('../utils/appError');
const Contest = require('../models/Contest');
const ContestQuestion = require('../models/ContestQuestion');

const VALID_CONTEST_STATUSES = Object.values(Contest.CONTEST_STATUS);
const VALID_DIFFICULTIES = Object.values(ContestQuestion.DIFFICULTY_LEVELS);
const VALID_LANGUAGES = ['java', 'cpp', 'python', 'javascript'];
const MAX_SOURCE_CODE_BYTES = 65536; // 64 KB
const MAX_CUSTOM_INPUT_BYTES = 16384; // 16 KB

const validateObjectIdParam = (paramName) => (req, res, next) => {
  const id = req.params[paramName];
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError(`Invalid ${paramName} format.`, 400, 'INVALID_ID'));
  }
  next();
};

const validateCreateContest = (req, res, next) => {
  const {
    title,
    startTime,
    endTime,
    durationMinutes,
    maxParticipants,
    expectedQuestionCount,
    status,
  } = req.body || {};

  if (!title || typeof title !== 'string' || !title.trim()) {
    return next(new AppError('Contest title is required.', 400, 'MISSING_TITLE'));
  }

  const start = new Date(startTime);
  const end = new Date(endTime);
  if (!startTime || Number.isNaN(start.getTime())) {
    return next(new AppError('Valid startTime is required.', 400, 'INVALID_START_TIME'));
  }
  if (!endTime || Number.isNaN(end.getTime())) {
    return next(new AppError('Valid endTime is required.', 400, 'INVALID_END_TIME'));
  }
  if (end <= start) {
    return next(new AppError('endTime must be after startTime.', 400, 'INVALID_TIME_RANGE'));
  }

  const duration = Number(durationMinutes);
  if (!Number.isFinite(duration) || duration < 1) {
    return next(new AppError('durationMinutes must be at least 1.', 400, 'INVALID_DURATION'));
  }

  if (maxParticipants !== undefined && maxParticipants !== null && maxParticipants !== '') {
    const maxP = Number(maxParticipants);
    if (!Number.isInteger(maxP) || maxP < 1) {
      return next(new AppError('maxParticipants must be a positive integer.', 400, 'INVALID_MAX_PARTICIPANTS'));
    }
  }

  if (expectedQuestionCount !== undefined && expectedQuestionCount !== null) {
    const qCount = Number(expectedQuestionCount);
    if (!Number.isInteger(qCount) || qCount < 1) {
      return next(new AppError('expectedQuestionCount must be at least 1.', 400, 'INVALID_QUESTION_COUNT'));
    }
  }

  if (status !== undefined && !VALID_CONTEST_STATUSES.includes(status)) {
    return next(new AppError(`Invalid contest status. Allowed: ${VALID_CONTEST_STATUSES.join(', ')}.`, 400, 'INVALID_STATUS'));
  }

  next();
};

const validateUpdateContest = (req, res, next) => {
  const { title, startTime, endTime, durationMinutes, maxParticipants, expectedQuestionCount, status } = req.body || {};

  if (title !== undefined && (typeof title !== 'string' || !title.trim())) {
    return next(new AppError('Contest title cannot be empty.', 400, 'INVALID_TITLE'));
  }

  if (startTime !== undefined && Number.isNaN(new Date(startTime).getTime())) {
    return next(new AppError('Invalid startTime format.', 400, 'INVALID_START_TIME'));
  }
  if (endTime !== undefined && Number.isNaN(new Date(endTime).getTime())) {
    return next(new AppError('Invalid endTime format.', 400, 'INVALID_END_TIME'));
  }
  if (startTime !== undefined && endTime !== undefined && new Date(endTime) <= new Date(startTime)) {
    return next(new AppError('endTime must be after startTime.', 400, 'INVALID_TIME_RANGE'));
  }

  if (durationMinutes !== undefined) {
    const duration = Number(durationMinutes);
    if (!Number.isFinite(duration) || duration < 1) {
      return next(new AppError('durationMinutes must be at least 1.', 400, 'INVALID_DURATION'));
    }
  }

  if (maxParticipants !== undefined && maxParticipants !== null && maxParticipants !== '') {
    const maxP = Number(maxParticipants);
    if (!Number.isInteger(maxP) || maxP < 1) {
      return next(new AppError('maxParticipants must be a positive integer.', 400, 'INVALID_MAX_PARTICIPANTS'));
    }
  }

  if (expectedQuestionCount !== undefined && expectedQuestionCount !== null) {
    const qCount = Number(expectedQuestionCount);
    if (!Number.isInteger(qCount) || qCount < 1) {
      return next(new AppError('expectedQuestionCount must be at least 1.', 400, 'INVALID_QUESTION_COUNT'));
    }
  }

  if (status !== undefined && !VALID_CONTEST_STATUSES.includes(status)) {
    return next(new AppError(`Invalid contest status. Allowed: ${VALID_CONTEST_STATUSES.join(', ')}.`, 400, 'INVALID_STATUS'));
  }

  next();
};

const validateContestStatusUpdate = (req, res, next) => {
  const { status } = req.body || {};
  if (!status || !VALID_CONTEST_STATUSES.includes(status)) {
    return next(new AppError(`Valid status is required: ${VALID_CONTEST_STATUSES.join(', ')}.`, 400, 'INVALID_STATUS'));
  }
  next();
};

const validateCreateQuestion = (req, res, next) => {
  const { title, description, difficulty, points, timeLimitMs, memoryLimitMb, sampleCases, hiddenCases } = req.body || {};

  if (!title || typeof title !== 'string' || !title.trim()) {
    return next(new AppError('Question title is required.', 400, 'MISSING_TITLE'));
  }
  if (!description || typeof description !== 'string' || !description.trim()) {
    return next(new AppError('Problem description is required.', 400, 'MISSING_DESCRIPTION'));
  }
  if (difficulty !== undefined && !VALID_DIFFICULTIES.includes(difficulty)) {
    return next(new AppError(`Invalid difficulty. Allowed: ${VALID_DIFFICULTIES.join(', ')}.`, 400, 'INVALID_DIFFICULTY'));
  }
  if (points !== undefined && (!Number.isFinite(Number(points)) || Number(points) < 1)) {
    return next(new AppError('points must be at least 1.', 400, 'INVALID_POINTS'));
  }
  if (timeLimitMs !== undefined && (!Number.isFinite(Number(timeLimitMs)) || Number(timeLimitMs) < 100 || Number(timeLimitMs) > 30000)) {
    return next(new AppError('timeLimitMs must be between 100 and 30000.', 400, 'INVALID_TIME_LIMIT'));
  }
  if (memoryLimitMb !== undefined && (!Number.isFinite(Number(memoryLimitMb)) || Number(memoryLimitMb) < 16 || Number(memoryLimitMb) > 1024)) {
    return next(new AppError('memoryLimitMb must be between 16 and 1024.', 400, 'INVALID_MEMORY_LIMIT'));
  }
  if (sampleCases !== undefined && !Array.isArray(sampleCases)) {
    return next(new AppError('sampleCases must be an array.', 400, 'INVALID_SAMPLE_CASES'));
  }
  if (hiddenCases !== undefined && !Array.isArray(hiddenCases)) {
    return next(new AppError('hiddenCases must be an array.', 400, 'INVALID_HIDDEN_CASES'));
  }

  next();
};

const validateUpdateQuestion = (req, res, next) => {
  const { title, description, difficulty, points, timeLimitMs, memoryLimitMb, sampleCases, hiddenCases } = req.body || {};

  if (title !== undefined && (typeof title !== 'string' || !title.trim())) {
    return next(new AppError('Question title cannot be empty.', 400, 'INVALID_TITLE'));
  }
  if (description !== undefined && (typeof description !== 'string' || !description.trim())) {
    return next(new AppError('Problem description cannot be empty.', 400, 'INVALID_DESCRIPTION'));
  }
  if (difficulty !== undefined && !VALID_DIFFICULTIES.includes(difficulty)) {
    return next(new AppError(`Invalid difficulty. Allowed: ${VALID_DIFFICULTIES.join(', ')}.`, 400, 'INVALID_DIFFICULTY'));
  }
  if (points !== undefined && (!Number.isFinite(Number(points)) || Number(points) < 1)) {
    return next(new AppError('points must be at least 1.', 400, 'INVALID_POINTS'));
  }
  if (timeLimitMs !== undefined && (!Number.isFinite(Number(timeLimitMs)) || Number(timeLimitMs) < 100 || Number(timeLimitMs) > 30000)) {
    return next(new AppError('timeLimitMs must be between 100 and 30000.', 400, 'INVALID_TIME_LIMIT'));
  }
  if (memoryLimitMb !== undefined && (!Number.isFinite(Number(memoryLimitMb)) || Number(memoryLimitMb) < 16 || Number(memoryLimitMb) > 1024)) {
    return next(new AppError('memoryLimitMb must be between 16 and 1024.', 400, 'INVALID_MEMORY_LIMIT'));
  }
  if (sampleCases !== undefined && !Array.isArray(sampleCases)) {
    return next(new AppError('sampleCases must be an array.', 400, 'INVALID_SAMPLE_CASES'));
  }
  if (hiddenCases !== undefined && !Array.isArray(hiddenCases)) {
    return next(new AppError('hiddenCases must be an array.', 400, 'INVALID_HIDDEN_CASES'));
  }

  next();
};

const validateReorderQuestions = (req, res, next) => {
  const { orderedQuestionIds } = req.body || {};
  if (!Array.isArray(orderedQuestionIds) || orderedQuestionIds.length === 0) {
    return next(new AppError('orderedQuestionIds must be a non-empty array.', 400, 'INVALID_ORDER_PAYLOAD'));
  }
  for (const id of orderedQuestionIds) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new AppError(`Invalid question ID in orderedQuestionIds: ${id}`, 400, 'INVALID_ID'));
    }
  }
  next();
};

const validateDraftSave = (req, res, next) => {
  const { language, sourceCode } = req.body || {};
  if (!language || typeof language !== 'string' || !VALID_LANGUAGES.includes(language.toLowerCase().trim())) {
    return next(new AppError(`Invalid language. Supported: ${VALID_LANGUAGES.join(', ')}.`, 400, 'INVALID_LANGUAGE'));
  }
  if (typeof sourceCode !== 'string') {
    return next(new AppError('sourceCode must be a string.', 400, 'INVALID_SOURCE_CODE'));
  }
  if (Buffer.byteLength(sourceCode, 'utf8') > MAX_SOURCE_CODE_BYTES) {
    return next(new AppError('Source code exceeds maximum allowed size (64 KB).', 400, 'SOURCE_TOO_LARGE'));
  }
  req.body.language = language.toLowerCase().trim();
  next();
};

const validateRunOrSubmitCode = (req, res, next) => {
  const { language, sourceCode, customInput } = req.body || {};
  if (!language || typeof language !== 'string' || !VALID_LANGUAGES.includes(language.toLowerCase().trim())) {
    return next(new AppError(`Invalid language. Supported: ${VALID_LANGUAGES.join(', ')}.`, 400, 'INVALID_LANGUAGE'));
  }
  if (typeof sourceCode !== 'string' || !sourceCode.trim()) {
    return next(new AppError('Source code cannot be empty.', 400, 'EMPTY_SOURCE_CODE'));
  }
  if (Buffer.byteLength(sourceCode, 'utf8') > MAX_SOURCE_CODE_BYTES) {
    return next(new AppError('Source code exceeds maximum allowed size (64 KB).', 400, 'SOURCE_TOO_LARGE'));
  }
  if (customInput !== undefined && customInput !== null) {
    if (typeof customInput !== 'string') {
      return next(new AppError('customInput must be a string.', 400, 'INVALID_CUSTOM_INPUT'));
    }
    if (Buffer.byteLength(customInput, 'utf8') > MAX_CUSTOM_INPUT_BYTES) {
      return next(new AppError('Custom input exceeds maximum allowed size (16 KB).', 400, 'INPUT_TOO_LARGE'));
    }
  }
  req.body.language = language.toLowerCase().trim();
  next();
};

module.exports = {
  validateObjectIdParam,
  validateCreateContest,
  validateUpdateContest,
  validateContestStatusUpdate,
  validateCreateQuestion,
  validateUpdateQuestion,
  validateReorderQuestions,
  validateDraftSave,
  validateRunOrSubmitCode,
};
