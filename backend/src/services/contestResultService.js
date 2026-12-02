const Contest = require('../models/Contest');
const ContestQuestion = require('../models/ContestQuestion');
const ContestParticipation = require('../models/ContestParticipation');
const CodeSubmission = require('../models/CodeSubmission');
const AppError = require('../utils/appError');
const { finalizeContest } = require('./contestExecutionService');

const csvEscape = (value) => {
  const str = String(value ?? '');
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
};

const computeRankedLeaderboard = (participations) => {
  const sorted = [...participations].sort((a, b) => {
    const scoreDiff = (b.totalScore || 0) - (a.totalScore || 0);
    if (scoreDiff !== 0) return scoreDiff;
    const timeDiff = (a.timeSpentSeconds || 0) - (b.timeSpentSeconds || 0);
    if (timeDiff !== 0) return timeDiff;
    const aSub = a.submittedAt ? new Date(a.submittedAt).getTime() : Number.MAX_SAFE_INTEGER;
    const bSub = b.submittedAt ? new Date(b.submittedAt).getTime() : Number.MAX_SAFE_INTEGER;
    return aSub - bSub;
  });

  let currentRank = 1;
  return sorted.map((p, idx) => {
    if (idx > 0) {
      const prev = sorted[idx - 1];
      const sameScore = (p.totalScore || 0) === (prev.totalScore || 0);
      const sameTime = (p.timeSpentSeconds || 0) === (prev.timeSpentSeconds || 0);
      if (!sameScore || !sameTime) {
        currentRank = idx + 1;
      }
    }
    return { ...p, rank: currentRank };
  });
};

const buildVerdictDistribution = (submissions) => {
  const dist = {
    ACCEPTED: 0,
    PARTIAL: 0,
    WRONG_ANSWER: 0,
    COMPILATION_ERROR: 0,
    RUNTIME_ERROR: 0,
    TIME_LIMIT_EXCEEDED: 0,
  };
  for (const s of submissions) {
    if (dist[s.verdict] !== undefined) {
      dist[s.verdict] += 1;
    }
  }
  return dist;
};

const getParticipantContestResult = async (contestId, participantId) => {
  const contest = await Contest.findOne({
    _id: contestId,
    status: {
      $in: [
        Contest.CONTEST_STATUS.PUBLISHED,
        Contest.CONTEST_STATUS.ACTIVE,
        Contest.CONTEST_STATUS.COMPLETED,
      ],
    },
  }).lean();

  if (!contest) {
    throw new AppError('Contest not found.', 404, 'CONTEST_NOT_FOUND');
  }

  let participation = await ContestParticipation.findOne({ contestId, participantId }).lean();
  if (!participation) {
    throw new AppError('You are not registered for this contest.', 403, 'NOT_REGISTERED');
  }

  // Auto-finalize if IN_PROGRESS and deadline has passed
  if (participation.status === ContestParticipation.PARTICIPATION_STATUS.IN_PROGRESS && participation.startedAt) {
    const contestEndMs = new Date(contest.endTime).getTime();
    const durationEndMs =
      new Date(participation.startedAt).getTime() + Number(contest.durationMinutes || 60) * 60 * 1000;
    const deadlineMs = Math.min(contestEndMs, durationEndMs);
    if (Date.now() > deadlineMs) {
      await finalizeContest(contestId, participantId, { auto: true });
      participation = await ContestParticipation.findOne({ contestId, participantId }).lean();
    }
  }

  if (participation.status !== ContestParticipation.PARTICIPATION_STATUS.SUBMITTED) {
    throw new AppError(
      'Final result is available after you submit the contest.',
      403,
      'CONTEST_NOT_FINALIZED'
    );
  }

  const [questions, mySubmissions, allParticipations] = await Promise.all([
    ContestQuestion.find({ contestId })
      .select('order title difficulty points')
      .sort({ order: 1 })
      .lean(),
    CodeSubmission.find({ contestId, participantId })
      .select('-sourceCode')
      .sort({ createdAt: -1 })
      .lean(),
    ContestParticipation.find({
      contestId,
      status: ContestParticipation.PARTICIPATION_STATUS.SUBMITTED,
    })
      .populate('participantId', 'name')
      .lean(),
  ]);

  const progressMap = new Map(
    (participation.questionProgress || []).map((qp) => [qp.questionId.toString(), qp])
  );
  const questionMap = new Map(questions.map((q) => [q._id.toString(), q]));

  let questionsAttempted = 0;
  let questionsSolved = 0;
  let questionsPartiallySolved = 0;
  let questionsUnanswered = 0;

  const questionBreakdown = questions.map((q) => {
    const qp = progressMap.get(q._id.toString());
    const status = qp?.status || 'NOT_ATTEMPTED';
    const bestScore = qp?.bestScore || 0;
    const submissionCount = qp?.submissionCount || 0;

    if (status === 'SOLVED') {
      questionsSolved += 1;
      questionsAttempted += 1;
    } else if (status === 'SUBMITTED' || status === 'ATTEMPTED') {
      questionsAttempted += 1;
      if (bestScore > 0 && bestScore < q.points) {
        questionsPartiallySolved += 1;
      }
    } else {
      questionsUnanswered += 1;
    }

    return {
      id: q._id,
      order: q.order,
      title: q.title,
      difficulty: q.difficulty,
      maxPoints: q.points,
      bestScore,
      status,
      submissionCount,
    };
  });

  const verdictDistribution = buildVerdictDistribution(mySubmissions);
  const totalSubmissions = mySubmissions.length;
  const acceptedSubmissions = verdictDistribution.ACCEPTED;
  const accuracy =
    totalSubmissions > 0 ? Math.round((acceptedSubmissions / totalSubmissions) * 1000) / 10 : 0;

  const ranked = computeRankedLeaderboard(allParticipations);
  const myRankEntry = ranked.find(
    (r) => r.participantId && r.participantId._id.toString() === participantId.toString()
  );

  // Privacy-safe leaderboard (names only, no emails/source code)
  const leaderboard = ranked.slice(0, 50).map((r) => ({
    rank: r.rank,
    participantName: r.participantId?.name || 'Participant',
    isCurrentUser: r.participantId?._id?.toString() === participantId.toString(),
    totalScore: r.totalScore || 0,
    solvedCount: (r.questionProgress || []).filter((qp) => qp.status === 'SOLVED').length,
    timeSpentSeconds: r.timeSpentSeconds || 0,
  }));

  const totalMarks = questions.reduce((sum, q) => sum + (Number(q.points) || 0), 0);

  return {
    contest: {
      id: contest._id,
      title: contest.title,
      status: contest.status,
      durationMinutes: contest.durationMinutes,
      totalMarks: contest.totalMarks || totalMarks,
    },
    summary: {
      finalStatus: participation.status,
      startedAt: participation.startedAt,
      submittedAt: participation.submittedAt,
      timeSpentSeconds: participation.timeSpentSeconds || 0,
      totalQuestions: questions.length,
      questionsAttempted,
      questionsSolved,
      questionsPartiallySolved,
      questionsUnanswered,
      totalMarks: contest.totalMarks || totalMarks,
      marksObtained: participation.totalScore || 0,
      accuracy,
      totalSubmissions,
      acceptedSubmissions,
      wrongSubmissions: verdictDistribution.WRONG_ANSWER,
      compilationErrors: verdictDistribution.COMPILATION_ERROR,
      runtimeErrors: verdictDistribution.RUNTIME_ERROR,
      timeLimitExceeded: verdictDistribution.TIME_LIMIT_EXCEEDED,
      rank: myRankEntry?.rank || null,
      totalRankedParticipants: ranked.length,
    },
    verdictDistribution,
    questionBreakdown,
    submissionHistory: mySubmissions.map((s) => {
      const q = questionMap.get(s.questionId.toString());
      return {
        id: s._id,
        questionId: s.questionId,
        questionOrder: q?.order || null,
        questionTitle: q?.title || 'Question',
        language: s.language,
        verdict: s.verdict,
        passedCount: s.passedCount,
        totalCount: s.totalCount,
        score: s.score,
        executionTimeMs: s.executionTimeMs,
        memoryKb: s.memoryKb,
        errorMessage: s.errorMessage,
        createdAt: s.createdAt,
      };
    }),
    leaderboard,
  };
};

const getParticipantCompletedContests = async (participantId) => {
  const participations = await ContestParticipation.find({
    participantId,
    status: ContestParticipation.PARTICIPATION_STATUS.SUBMITTED,
  })
    .populate('contestId', 'title status totalMarks durationMinutes startTime endTime')
    .sort({ submittedAt: -1 })
    .lean();

  return participations
    .filter((p) => p.contestId)
    .map((p) => ({
      contestId: p.contestId._id,
      title: p.contestId.title,
      totalMarks: p.contestId.totalMarks,
      marksObtained: p.totalScore || 0,
      solvedCount: (p.questionProgress || []).filter((qp) => qp.status === 'SOLVED').length,
      timeSpentSeconds: p.timeSpentSeconds || 0,
      submittedAt: p.submittedAt,
    }));
};

const getAdminContestReport = async (contestId) => {
  const contest = await Contest.findById(contestId).lean();
  if (!contest) {
    throw new AppError('Contest not found.', 404, 'CONTEST_NOT_FOUND');
  }

  const [questions, participations, submissions] = await Promise.all([
    ContestQuestion.find({ contestId }).select('order title difficulty points').sort({ order: 1 }).lean(),
    ContestParticipation.find({ contestId }).populate('participantId', 'name email').lean(),
    CodeSubmission.find({ contestId }).select('questionId verdict').lean(),
  ]);

  const totalRegistered = participations.length;
  const totalStarted = participations.filter((p) => Boolean(p.startedAt)).length;
  const completedParticipations = participations.filter(
    (p) => p.status === ContestParticipation.PARTICIPATION_STATUS.SUBMITTED
  );
  const totalCompleted = completedParticipations.length;

  const scores = completedParticipations.map((p) => Number(p.totalScore) || 0);
  const averageScore =
    scores.length > 0 ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10 : 0;
  const highestScore = scores.length > 0 ? Math.max(...scores) : 0;
  const lowestScore = scores.length > 0 ? Math.min(...scores) : 0;

  const verdictDistribution = buildVerdictDistribution(submissions);

  const questionSuccessRates = questions.map((q) => {
    const qid = q._id.toString();
    let attemptsCount = 0;
    let solvedCount = 0;
    for (const p of participations) {
      const qp = (p.questionProgress || []).find((item) => item.questionId.toString() === qid);
      if (qp && qp.status !== 'NOT_ATTEMPTED') {
        attemptsCount += 1;
        if (qp.status === 'SOLVED') solvedCount += 1;
      }
    }
    return {
      id: q._id,
      order: q.order,
      title: q.title,
      difficulty: q.difficulty,
      points: q.points,
      attemptsCount,
      solvedCount,
      successRate: attemptsCount > 0 ? Math.round((solvedCount / attemptsCount) * 1000) / 10 : 0,
    };
  });

  const ranked = computeRankedLeaderboard(participations);
  const participantBreakdown = ranked.map((p) => ({
    rank: p.rank,
    name: p.participantId?.name || 'Unknown',
    email: p.participantId?.email || '-',
    status: p.status,
    totalScore: p.totalScore || 0,
    solvedCount: (p.questionProgress || []).filter((qp) => qp.status === 'SOLVED').length,
    timeSpentSeconds: p.timeSpentSeconds || 0,
    submittedAt: p.submittedAt,
  }));

  return {
    contestId: contest._id,
    title: contest.title,
    status: contest.status,
    totalMarks: contest.totalMarks,
    totalRegistered,
    totalStarted,
    totalCompleted,
    averageScore,
    highestScore,
    lowestScore,
    totalSubmissions: submissions.length,
    verdictDistribution,
    questionSuccessRates,
    participantBreakdown,
  };
};

const exportAdminContestCsv = async (contestId) => {
  const report = await getAdminContestReport(contestId);
  const headers = [
    'Rank',
    'Participant Name',
    'Email',
    'Status',
    'Total Score',
    'Total Marks',
    'Questions Solved',
    'Time Spent (s)',
    'Submitted At',
  ];

  const rows = report.participantBreakdown.map((p) =>
    [
      p.rank,
      p.name,
      p.email,
      p.status,
      p.totalScore,
      report.totalMarks,
      p.solvedCount,
      p.timeSpentSeconds,
      p.submittedAt ? new Date(p.submittedAt).toISOString() : '',
    ]
      .map(csvEscape)
      .join(',')
  );

  return {
    filename: `contest_${contestId}_results.csv`,
    csv: [headers.map(csvEscape).join(','), ...rows].join('\n'),
  };
};

module.exports = {
  computeRankedLeaderboard,
  getParticipantContestResult,
  getParticipantCompletedContests,
  getAdminContestReport,
  exportAdminContestCsv,
};
