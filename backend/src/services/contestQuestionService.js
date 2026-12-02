const Contest = require('../models/Contest');
const ContestQuestion = require('../models/ContestQuestion');
const AppError = require('../utils/appError');

const formatAdminQuestion = (doc) => ({
  id: doc._id,
  contestId: doc.contestId,
  order: doc.order,
  title: doc.title,
  description: doc.description,
  difficulty: doc.difficulty,
  inputFormat: doc.inputFormat || '',
  outputFormat: doc.outputFormat || '',
  constraints: doc.constraints || '',
  sampleCases: doc.sampleCases || [],
  hiddenCases: doc.hiddenCases || [],
  hints: doc.hints || [],
  points: doc.points,
  timeLimitMs: doc.timeLimitMs,
  memoryLimitMb: doc.memoryLimitMb,
  starterCode: doc.starterCode || { java: '', cpp: '', python: '', javascript: '' },
  createdAt: doc.createdAt,
  updatedAt: doc.updatedAt,
});

const syncContestQuestionSummary = async (contestId) => {
  const questions = await ContestQuestion.find({ contestId }).select('points').lean();
  const questionCount = questions.length;
  const totalMarks = questions.reduce((sum, q) => sum + (Number(q.points) || 0), 0);
  await Contest.findByIdAndUpdate(contestId, { questionCount, totalMarks });
  return { questionCount, totalMarks };
};

const listQuestionsByContest = async (contestId) => {
  const contest = await Contest.findById(contestId).lean();
  if (!contest) {
    throw new AppError('Contest not found.', 404, 'CONTEST_NOT_FOUND');
  }

  const docs = await ContestQuestion.find({ contestId }).sort({ order: 1, createdAt: 1 }).lean();
  return docs.map(formatAdminQuestion);
};

const getQuestionById = async (contestId, questionId) => {
  const question = await ContestQuestion.findOne({ _id: questionId, contestId }).lean();
  if (!question) {
    throw new AppError('Question not found in this contest.', 404, 'QUESTION_NOT_FOUND');
  }
  return formatAdminQuestion(question);
};

const sanitizeCases = (cases = [], withExplanation = false) =>
  cases
    .filter((c) => c && (c.output !== undefined && c.output !== null && String(c.output).trim() !== ''))
    .map((c) => {
      const base = {
        input: String(c.input ?? ''),
        output: String(c.output),
      };
      if (withExplanation) {
        base.explanation = String(c.explanation ?? '').trim();
      }
      return base;
    });

const createQuestion = async (contestId, payload) => {
  const contest = await Contest.findById(contestId);
  if (!contest) {
    throw new AppError('Contest not found.', 404, 'CONTEST_NOT_FOUND');
  }

  const existingCount = await ContestQuestion.countDocuments({ contestId });
  const order = payload.order ? Number(payload.order) : existingCount + 1;

  const question = await ContestQuestion.create({
    contestId,
    order,
    title: payload.title.trim(),
    description: payload.description.trim(),
    difficulty: payload.difficulty || ContestQuestion.DIFFICULTY_LEVELS.EASY,
    inputFormat: (payload.inputFormat || '').trim(),
    outputFormat: (payload.outputFormat || '').trim(),
    constraints: (payload.constraints || '').trim(),
    sampleCases: sanitizeCases(payload.sampleCases, true),
    hiddenCases: sanitizeCases(payload.hiddenCases, false),
    hints: Array.isArray(payload.hints) ? payload.hints.map((h) => String(h).trim()).filter(Boolean) : [],
    points: payload.points ? Number(payload.points) : 100,
    timeLimitMs: payload.timeLimitMs ? Number(payload.timeLimitMs) : 2000,
    memoryLimitMb: payload.memoryLimitMb ? Number(payload.memoryLimitMb) : 256,
    starterCode: {
      java: payload.starterCode?.java || '',
      cpp: payload.starterCode?.cpp || '',
      python: payload.starterCode?.python || '',
      javascript: payload.starterCode?.javascript || '',
    },
  });

  await syncContestQuestionSummary(contestId);
  return formatAdminQuestion(question);
};

const updateQuestion = async (contestId, questionId, payload) => {
  const question = await ContestQuestion.findOne({ _id: questionId, contestId });
  if (!question) {
    throw new AppError('Question not found in this contest.', 404, 'QUESTION_NOT_FOUND');
  }

  if (payload.title !== undefined) question.title = payload.title.trim();
  if (payload.description !== undefined) question.description = payload.description.trim();
  if (payload.difficulty !== undefined) question.difficulty = payload.difficulty;
  if (payload.inputFormat !== undefined) question.inputFormat = payload.inputFormat.trim();
  if (payload.outputFormat !== undefined) question.outputFormat = payload.outputFormat.trim();
  if (payload.constraints !== undefined) question.constraints = payload.constraints.trim();
  if (payload.sampleCases !== undefined) question.sampleCases = sanitizeCases(payload.sampleCases, true);
  if (payload.hiddenCases !== undefined) question.hiddenCases = sanitizeCases(payload.hiddenCases, false);
  if (payload.hints !== undefined) {
    question.hints = Array.isArray(payload.hints) ? payload.hints.map((h) => String(h).trim()).filter(Boolean) : [];
  }
  if (payload.points !== undefined) question.points = Number(payload.points);
  if (payload.timeLimitMs !== undefined) question.timeLimitMs = Number(payload.timeLimitMs);
  if (payload.memoryLimitMb !== undefined) question.memoryLimitMb = Number(payload.memoryLimitMb);
  if (payload.order !== undefined) question.order = Number(payload.order);
  if (payload.starterCode !== undefined) {
    question.starterCode = {
      java: payload.starterCode.java ?? question.starterCode?.java ?? '',
      cpp: payload.starterCode.cpp ?? question.starterCode?.cpp ?? '',
      python: payload.starterCode.python ?? question.starterCode?.python ?? '',
      javascript: payload.starterCode.javascript ?? question.starterCode?.javascript ?? '',
    };
  }

  await question.save();
  await syncContestQuestionSummary(contestId);
  return formatAdminQuestion(question);
};

const deleteQuestion = async (contestId, questionId) => {
  const contest = await Contest.findById(contestId).lean();
  if (!contest) {
    throw new AppError('Contest not found.', 404, 'CONTEST_NOT_FOUND');
  }

  if (
    contest.status === Contest.CONTEST_STATUS.ACTIVE ||
    contest.status === Contest.CONTEST_STATUS.COMPLETED
  ) {
    throw new AppError(
      'Cannot delete questions from an ACTIVE or COMPLETED contest.',
      400,
      'CONTEST_LOCKED_FOR_DELETE'
    );
  }

  const deleted = await ContestQuestion.findOneAndDelete({ _id: questionId, contestId });
  if (!deleted) {
    throw new AppError('Question not found in this contest.', 404, 'QUESTION_NOT_FOUND');
  }

  // Re-normalize remaining question order 1..N
  const remaining = await ContestQuestion.find({ contestId }).sort({ order: 1, createdAt: 1 });
  for (let i = 0; i < remaining.length; i += 1) {
    if (remaining[i].order !== i + 1) {
      remaining[i].order = i + 1;
      await remaining[i].save();
    }
  }

  await syncContestQuestionSummary(contestId);
  return { deletedId: questionId };
};

const reorderQuestions = async (contestId, orderedQuestionIds) => {
  const questions = await ContestQuestion.find({ contestId });
  if (questions.length === 0) {
    throw new AppError('Contest has no questions to reorder.', 400, 'NO_QUESTIONS');
  }

  const questionMap = new Map(questions.map((q) => [q._id.toString(), q]));
  const seen = new Set();

  for (const id of orderedQuestionIds) {
    if (!questionMap.has(id)) {
      throw new AppError(`Question ${id} does not belong to this contest.`, 400, 'QUESTION_NOT_IN_CONTEST');
    }
    if (seen.has(id)) {
      throw new AppError(`Duplicate question ID in order list: ${id}`, 400, 'DUPLICATE_QUESTION_ID');
    }
    seen.add(id);
  }

  if (seen.size !== questions.length) {
    throw new AppError('orderedQuestionIds must include every question in the contest.', 400, 'INCOMPLETE_ORDER_LIST');
  }

  await Promise.all(
    orderedQuestionIds.map((id, index) =>
      ContestQuestion.findByIdAndUpdate(id, { order: index + 1 })
    )
  );

  return listQuestionsByContest(contestId);
};

module.exports = {
  formatAdminQuestion,
  listQuestionsByContest,
  getQuestionById,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  reorderQuestions,
};
