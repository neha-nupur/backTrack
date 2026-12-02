const Contest = require('../models/Contest');
const ContestQuestion = require('../models/ContestQuestion');
const ContestParticipation = require('../models/ContestParticipation');
const AppError = require('../utils/appError');

const PUBLIC_STATUSES = [
  Contest.CONTEST_STATUS.PUBLISHED,
  Contest.CONTEST_STATUS.ACTIVE,
  Contest.CONTEST_STATUS.COMPLETED,
];

const formatParticipationSummary = (p) => {
  if (!p) return null;
  return {
    id: p._id,
    status: p.status,
    registeredAt: p.registeredAt,
    startedAt: p.startedAt,
    submittedAt: p.submittedAt,
    timeSpentSeconds: p.timeSpentSeconds || 0,
    totalScore: p.totalScore || 0,
  };
};

const deriveCategory = (contest, nowMs) => {
  if (contest.status === Contest.CONTEST_STATUS.COMPLETED) return 'COMPLETED';
  const startMs = new Date(contest.startTime).getTime();
  const endMs = new Date(contest.endTime).getTime();
  if (nowMs > endMs) return 'COMPLETED';
  if (contest.status === Contest.CONTEST_STATUS.ACTIVE || (nowMs >= startMs && nowMs <= endMs)) {
    return 'ACTIVE';
  }
  return 'UPCOMING';
};

const listParticipantContests = async (participantId) => {
  const contests = await Contest.find({ status: { $in: PUBLIC_STATUSES } })
    .sort({ startTime: 1 })
    .lean();

  if (contests.length === 0) {
    return [];
  }

  const contestIds = contests.map((c) => c._id);

  const [participations, regCounts] = await Promise.all([
    ContestParticipation.find({
      contestId: { $in: contestIds },
      participantId,
    }).lean(),
    ContestParticipation.aggregate([
      { $match: { contestId: { $in: contestIds } } },
      { $group: { _id: '$contestId', count: { $sum: 1 } } },
    ]),
  ]);

  const participationMap = new Map(participations.map((p) => [p.contestId.toString(), p]));
  const countMap = new Map(regCounts.map((r) => [r._id.toString(), r.count]));
  const nowMs = Date.now();

  return contests.map((c) => {
    const cid = c._id.toString();
    const participation = participationMap.get(cid) || null;
    return {
      id: c._id,
      title: c.title,
      description: c.description || '',
      bannerUrl: c.bannerUrl || '',
      startTime: c.startTime,
      endTime: c.endTime,
      durationMinutes: c.durationMinutes,
      registrationOpen: Boolean(c.registrationOpen),
      maxParticipants: c.maxParticipants ?? null,
      registeredCount: countMap.get(cid) || 0,
      status: c.status,
      category: deriveCategory(c, nowMs),
      questionCount: c.questionCount ?? 0,
      totalMarks: c.totalMarks ?? 0,
      scoringRules: c.scoringRules || { mode: 'STANDARD', penaltyMinutes: 0, notes: '' },
      participation: formatParticipationSummary(participation),
    };
  });
};

const getParticipantContestDetail = async (contestId, participantId) => {
  const contest = await Contest.findOne({
    _id: contestId,
    status: { $in: PUBLIC_STATUSES },
  }).lean();

  if (!contest) {
    throw new AppError('Contest not found or not yet published.', 404, 'CONTEST_NOT_FOUND');
  }

  const [registeredCount, participation, questions] = await Promise.all([
    ContestParticipation.countDocuments({ contestId }),
    ContestParticipation.findOne({ contestId, participantId }).lean(),
    ContestQuestion.find({ contestId })
      .select('order title difficulty points timeLimitMs memoryLimitMb')
      .sort({ order: 1 })
      .lean(),
  ]);

  return {
    contest: {
      id: contest._id,
      title: contest.title,
      description: contest.description || '',
      bannerUrl: contest.bannerUrl || '',
      startTime: contest.startTime,
      endTime: contest.endTime,
      durationMinutes: contest.durationMinutes,
      registrationOpen: Boolean(contest.registrationOpen),
      maxParticipants: contest.maxParticipants ?? null,
      registeredCount,
      status: contest.status,
      category: deriveCategory(contest, Date.now()),
      questionCount: contest.questionCount ?? questions.length,
      totalMarks: contest.totalMarks ?? 0,
      scoringRules: contest.scoringRules || { mode: 'STANDARD', penaltyMinutes: 0, notes: '' },
    },
    participation: formatParticipationSummary(participation),
    questions: questions.map((q) => ({
      id: q._id,
      order: q.order,
      title: q.title,
      difficulty: q.difficulty,
      points: q.points,
      timeLimitMs: q.timeLimitMs,
      memoryLimitMb: q.memoryLimitMb,
    })),
  };
};

const registerForContest = async (contestId, participantId) => {
  const contest = await Contest.findOne({
    _id: contestId,
    status: { $in: PUBLIC_STATUSES },
  }).lean();

  if (!contest) {
    throw new AppError('Contest not found or not open for registration.', 404, 'CONTEST_NOT_FOUND');
  }

  if (contest.status === Contest.CONTEST_STATUS.COMPLETED || Date.now() > new Date(contest.endTime).getTime()) {
    throw new AppError('Cannot register for a completed contest.', 400, 'CONTEST_ENDED');
  }

  if (!contest.registrationOpen) {
    throw new AppError('Registration is currently closed for this contest.', 400, 'REGISTRATION_CLOSED');
  }

  const existing = await ContestParticipation.findOne({ contestId, participantId });
  if (existing) {
    throw new AppError('You are already registered for this contest.', 409, 'ALREADY_REGISTERED');
  }

  if (contest.maxParticipants !== null && contest.maxParticipants !== undefined) {
    const currentCount = await ContestParticipation.countDocuments({ contestId });
    if (currentCount >= contest.maxParticipants) {
      throw new AppError('This contest has reached its maximum participant limit.', 409, 'CONTEST_FULL');
    }
  }

  try {
    const participation = await ContestParticipation.create({
      contestId,
      participantId,
      status: ContestParticipation.PARTICIPATION_STATUS.REGISTERED,
      registeredAt: new Date(),
    });
    return formatParticipationSummary(participation);
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError('You are already registered for this contest.', 409, 'ALREADY_REGISTERED');
    }
    throw err;
  }
};

const startContest = async (contestId, participantId) => {
  const contest = await Contest.findOne({
    _id: contestId,
    status: { $in: PUBLIC_STATUSES },
  }).lean();

  if (!contest) {
    throw new AppError('Contest not found or not yet published.', 404, 'CONTEST_NOT_FOUND');
  }

  const now = new Date();
  const nowMs = now.getTime();
  const startMs = new Date(contest.startTime).getTime();
  const endMs = new Date(contest.endTime).getTime();

  if (contest.status === Contest.CONTEST_STATUS.COMPLETED || nowMs > endMs) {
    throw new AppError('This contest has already ended.', 400, 'CONTEST_ENDED');
  }

  const isEligibleToStart =
    contest.status === Contest.CONTEST_STATUS.ACTIVE ||
    (contest.status === Contest.CONTEST_STATUS.PUBLISHED && nowMs >= startMs);

  if (!isEligibleToStart) {
    throw new AppError('This contest has not started yet.', 403, 'CONTEST_NOT_STARTED');
  }

  const participation = await ContestParticipation.findOne({ contestId, participantId });
  if (!participation) {
    throw new AppError('Please register for this contest before starting.', 403, 'NOT_REGISTERED');
  }

  if (participation.status === ContestParticipation.PARTICIPATION_STATUS.SUBMITTED) {
    throw new AppError('You have already submitted this contest.', 400, 'CONTEST_ALREADY_SUBMITTED');
  }

  if (participation.status === ContestParticipation.PARTICIPATION_STATUS.REGISTERED) {
    const questions = await ContestQuestion.find({ contestId }).select('_id').sort({ order: 1 }).lean();
    participation.status = ContestParticipation.PARTICIPATION_STATUS.IN_PROGRESS;
    participation.startedAt = now;
    if (!participation.questionProgress || participation.questionProgress.length === 0) {
      participation.questionProgress = questions.map((q) => ({
        questionId: q._id,
        status: ContestParticipation.QUESTION_PROGRESS_STATUS.NOT_ATTEMPTED,
      }));
    }
    await participation.save();
  }

  return formatParticipationSummary(participation);
};

module.exports = {
  listParticipantContests,
  getParticipantContestDetail,
  registerForContest,
  startContest,
};
