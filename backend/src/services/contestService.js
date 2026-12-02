const Contest = require('../models/Contest');
const ContestQuestion = require('../models/ContestQuestion');
const ContestParticipation = require('../models/ContestParticipation');
const CodeSubmission = require('../models/CodeSubmission');
const AppError = require('../utils/appError');

const formatContest = (doc) => ({
  id: doc._id,
  title: doc.title,
  description: doc.description || '',
  bannerUrl: doc.bannerUrl || '',
  startTime: doc.startTime,
  endTime: doc.endTime,
  durationMinutes: doc.durationMinutes,
  registrationOpen: Boolean(doc.registrationOpen),
  maxParticipants: doc.maxParticipants ?? null,
  status: doc.status,
  expectedQuestionCount: doc.expectedQuestionCount ?? 5,
  questionCount: doc.questionCount ?? 0,
  totalMarks: doc.totalMarks ?? 0,
  scoringRules: doc.scoringRules || { mode: 'STANDARD', penaltyMinutes: 0, notes: '' },
  createdBy: doc.createdBy || null,
  createdAt: doc.createdAt,
  updatedAt: doc.updatedAt,
});

const listAdminContests = async (query = {}) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 25));
  const skip = (page - 1) * limit;

  const filter = {};
  if (query.status && Object.values(Contest.CONTEST_STATUS).includes(query.status)) {
    filter.status = query.status;
  }

  if (query.search && query.search.trim()) {
    const escaped = query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ title: regex }, { description: regex }];
  }

  const [total, docs] = await Promise.all([
    Contest.countDocuments(filter),
    Contest.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
  ]);

  return {
    contests: docs.map(formatContest),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
};

const getAdminContestById = async (contestId) => {
  const contest = await Contest.findById(contestId).lean();
  if (!contest) {
    throw new AppError('Contest not found.', 404, 'CONTEST_NOT_FOUND');
  }
  return formatContest(contest);
};

const createContest = async (payload, adminId = null) => {
  const contest = await Contest.create({
    title: payload.title.trim(),
    description: (payload.description || '').trim(),
    bannerUrl: (payload.bannerUrl || '').trim(),
    startTime: new Date(payload.startTime),
    endTime: new Date(payload.endTime),
    durationMinutes: Number(payload.durationMinutes),
    registrationOpen: payload.registrationOpen !== undefined ? Boolean(payload.registrationOpen) : true,
    maxParticipants:
      payload.maxParticipants !== undefined && payload.maxParticipants !== null && payload.maxParticipants !== ''
        ? Number(payload.maxParticipants)
        : null,
    status: payload.status || Contest.CONTEST_STATUS.DRAFT,
    expectedQuestionCount: payload.expectedQuestionCount ? Number(payload.expectedQuestionCount) : 5,
    totalMarks: payload.totalMarks !== undefined ? Number(payload.totalMarks) : 0,
    scoringRules: {
      mode: payload.scoringRules?.mode || 'STANDARD',
      penaltyMinutes: Number(payload.scoringRules?.penaltyMinutes || 0),
      notes: (payload.scoringRules?.notes || '').trim(),
    },
    createdBy: adminId || null,
  });

  return formatContest(contest);
};

const updateContest = async (contestId, payload) => {
  const contest = await Contest.findById(contestId);
  if (!contest) {
    throw new AppError('Contest not found.', 404, 'CONTEST_NOT_FOUND');
  }

  const nextStart = payload.startTime !== undefined ? new Date(payload.startTime) : contest.startTime;
  const nextEnd = payload.endTime !== undefined ? new Date(payload.endTime) : contest.endTime;
  if (nextEnd <= nextStart) {
    throw new AppError('endTime must be after startTime.', 400, 'INVALID_TIME_RANGE');
  }

  if (payload.title !== undefined) contest.title = payload.title.trim();
  if (payload.description !== undefined) contest.description = payload.description.trim();
  if (payload.bannerUrl !== undefined) contest.bannerUrl = payload.bannerUrl.trim();
  if (payload.startTime !== undefined) contest.startTime = nextStart;
  if (payload.endTime !== undefined) contest.endTime = nextEnd;
  if (payload.durationMinutes !== undefined) contest.durationMinutes = Number(payload.durationMinutes);
  if (payload.registrationOpen !== undefined) contest.registrationOpen = Boolean(payload.registrationOpen);
  if (payload.maxParticipants !== undefined) {
    contest.maxParticipants =
      payload.maxParticipants === null || payload.maxParticipants === '' ? null : Number(payload.maxParticipants);
  }
  if (payload.expectedQuestionCount !== undefined) {
    contest.expectedQuestionCount = Number(payload.expectedQuestionCount);
  }
  if (payload.totalMarks !== undefined) {
    contest.totalMarks = Number(payload.totalMarks);
  }
  if (payload.scoringRules !== undefined) {
    contest.scoringRules = {
      mode: payload.scoringRules.mode || contest.scoringRules?.mode || 'STANDARD',
      penaltyMinutes:
        payload.scoringRules.penaltyMinutes !== undefined
          ? Number(payload.scoringRules.penaltyMinutes)
          : contest.scoringRules?.penaltyMinutes || 0,
      notes:
        payload.scoringRules.notes !== undefined
          ? payload.scoringRules.notes.trim()
          : contest.scoringRules?.notes || '',
    };
  }
  if (payload.status !== undefined) {
    contest.status = payload.status;
  }

  await contest.save();
  return formatContest(contest);
};

const updateContestStatus = async (contestId, targetStatus) => {
  const contest = await Contest.findById(contestId);
  if (!contest) {
    throw new AppError('Contest not found.', 404, 'CONTEST_NOT_FOUND');
  }

  if (
    (targetStatus === Contest.CONTEST_STATUS.PUBLISHED || targetStatus === Contest.CONTEST_STATUS.ACTIVE) &&
    contest.questionCount < 1
  ) {
    const actualCount = await ContestQuestion.countDocuments({ contestId });
    if (actualCount < 1) {
      throw new AppError(
        'Cannot publish or activate a contest with zero questions. Add at least one question first.',
        400,
        'NO_QUESTIONS_IN_CONTEST'
      );
    }
    contest.questionCount = actualCount;
  }

  contest.status = targetStatus;
  await contest.save();
  return formatContest(contest);
};

const deleteContest = async (contestId) => {
  const contest = await Contest.findById(contestId);
  if (!contest) {
    throw new AppError('Contest not found.', 404, 'CONTEST_NOT_FOUND');
  }

  if (contest.status === Contest.CONTEST_STATUS.ACTIVE) {
    throw new AppError('Cannot delete an ACTIVE contest. Complete or revert it to DRAFT first.', 400, 'CONTEST_ACTIVE');
  }

  const participationCount = await ContestParticipation.countDocuments({ contestId });
  if (participationCount > 0) {
    throw new AppError(
      'Cannot delete a contest that already has participant registrations or submissions.',
      400,
      'CONTEST_HAS_PARTICIPANTS'
    );
  }

  await ContestQuestion.deleteMany({ contestId });
  await Contest.findByIdAndDelete(contestId);
  return { deletedId: contestId };
};

const getContestParticipants = async (contestId) => {
  const contest = await Contest.findById(contestId).lean();
  if (!contest) {
    throw new AppError('Contest not found.', 404, 'CONTEST_NOT_FOUND');
  }

  const participations = await ContestParticipation.find({ contestId })
    .populate('participantId', 'name email status')
    .sort({ registeredAt: -1 })
    .lean();

  return participations.map((p) => ({
    id: p._id,
    participant: p.participantId
      ? {
          id: p.participantId._id,
          name: p.participantId.name,
          email: p.participantId.email,
          status: p.participantId.status,
        }
      : null,
    status: p.status,
    registeredAt: p.registeredAt,
    startedAt: p.startedAt,
    submittedAt: p.submittedAt,
    timeSpentSeconds: p.timeSpentSeconds,
    totalScore: p.totalScore,
    questionProgress: p.questionProgress || [],
  }));
};

const getContestSubmissions = async (contestId, query = {}) => {
  const contest = await Contest.findById(contestId).lean();
  if (!contest) {
    throw new AppError('Contest not found.', 404, 'CONTEST_NOT_FOUND');
  }

  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 50));
  const filter = { contestId };
  if (query.verdict) filter.verdict = query.verdict;
  if (query.language) filter.language = query.language;

  const submissions = await CodeSubmission.find(filter)
    .populate('participantId', 'name email')
    .populate('questionId', 'title order points')
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

  return submissions.map((s) => ({
    id: s._id,
    participant: s.participantId ? { id: s.participantId._id, name: s.participantId.name, email: s.participantId.email } : null,
    question: s.questionId ? { id: s.questionId._id, title: s.questionId.title, order: s.questionId.order, points: s.questionId.points } : null,
    language: s.language,
    verdict: s.verdict,
    passedCount: s.passedCount,
    totalCount: s.totalCount,
    score: s.score,
    executionTimeMs: s.executionTimeMs,
    memoryKb: s.memoryKb,
    errorMessage: s.errorMessage,
    createdAt: s.createdAt,
  }));
};

const getContestStats = async (contestId) => {
  const contest = await Contest.findById(contestId).lean();
  if (!contest) {
    throw new AppError('Contest not found.', 404, 'CONTEST_NOT_FOUND');
  }

  const [registeredCount, submittedCount, totalSubmissions, acceptedSubmissions] = await Promise.all([
    ContestParticipation.countDocuments({ contestId }),
    ContestParticipation.countDocuments({ contestId, status: ContestParticipation.PARTICIPATION_STATUS.SUBMITTED }),
    CodeSubmission.countDocuments({ contestId }),
    CodeSubmission.countDocuments({ contestId, verdict: CodeSubmission.SUBMISSION_VERDICT.ACCEPTED }),
  ]);

  return {
    contestId,
    title: contest.title,
    status: contest.status,
    questionCount: contest.questionCount,
    totalMarks: contest.totalMarks,
    registeredCount,
    submittedCount,
    totalSubmissions,
    acceptedSubmissions,
    acceptanceRate: totalSubmissions > 0 ? Math.round((acceptedSubmissions / totalSubmissions) * 1000) / 10 : 0,
  };
};

const getContestLeaderboard = async (contestId) => {
  const contest = await Contest.findById(contestId).lean();
  if (!contest) {
    throw new AppError('Contest not found.', 404, 'CONTEST_NOT_FOUND');
  }

  const participations = await ContestParticipation.find({ contestId })
    .populate('participantId', 'name email')
    .sort({ totalScore: -1, timeSpentSeconds: 1, submittedAt: 1 })
    .lean();

  return participations.map((p, idx) => ({
    rank: idx + 1,
    participant: p.participantId
      ? { id: p.participantId._id, name: p.participantId.name, email: p.participantId.email }
      : null,
    status: p.status,
    totalScore: p.totalScore,
    timeSpentSeconds: p.timeSpentSeconds,
    solvedCount: (p.questionProgress || []).filter((q) => q.status === 'SOLVED').length,
    submittedAt: p.submittedAt,
  }));
};

module.exports = {
  formatContest,
  listAdminContests,
  getAdminContestById,
  createContest,
  updateContest,
  updateContestStatus,
  deleteContest,
  getContestParticipants,
  getContestSubmissions,
  getContestStats,
  getContestLeaderboard,
};
