const Contest = require('../models/Contest');
const ContestQuestion = require('../models/ContestQuestion');
const ContestParticipation = require('../models/ContestParticipation');
const CodeSubmission = require('../models/CodeSubmission');
const AppError = require('../utils/appError');
const judge0Client = require('./judge0/judge0Client');

const normalizeOutput = (str) =>
  String(str ?? '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .trim();

const computeEffectiveDeadlineMs = (contest, participation) => {
  const contestEndMs = new Date(contest.endTime).getTime();
  if (!participation?.startedAt) return contestEndMs;
  const durationEndMs =
    new Date(participation.startedAt).getTime() + Number(contest.durationMinutes || 60) * 60 * 1000;
  return Math.min(contestEndMs, durationEndMs);
};

const finalizeContest = async (contestId, participantId, { auto = false } = {}) => {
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

  const participation = await ContestParticipation.findOne({ contestId, participantId });
  if (!participation) {
    throw new AppError('You are not registered for this contest.', 403, 'NOT_REGISTERED');
  }

  if (participation.status === ContestParticipation.PARTICIPATION_STATUS.SUBMITTED) {
    return {
      alreadyFinalized: true,
      participation: {
        id: participation._id,
        status: participation.status,
        startedAt: participation.startedAt,
        submittedAt: participation.submittedAt,
        timeSpentSeconds: participation.timeSpentSeconds || 0,
        totalScore: participation.totalScore || 0,
      },
    };
  }

  if (!participation.startedAt) {
    throw new AppError('Cannot finalize a contest before starting it.', 400, 'CONTEST_NOT_STARTED');
  }

  const totalScore = (participation.questionProgress || []).reduce(
    (sum, qp) => sum + (Number(qp.bestScore) || 0),
    0
  );

  const effectiveDeadlineMs = computeEffectiveDeadlineMs(contest, participation);
  const nowMs = Date.now();
  const submittedAt = auto ? new Date(Math.min(nowMs, effectiveDeadlineMs)) : new Date(nowMs);
  const timeSpentSeconds = Math.max(
    0,
    Math.floor((submittedAt.getTime() - new Date(participation.startedAt).getTime()) / 1000)
  );

  // Atomic conditional update prevents duplicate finalization under concurrent requests
  const updated = await ContestParticipation.findOneAndUpdate(
    {
      _id: participation._id,
      status: { $ne: ContestParticipation.PARTICIPATION_STATUS.SUBMITTED },
    },
    {
      $set: {
        status: ContestParticipation.PARTICIPATION_STATUS.SUBMITTED,
        submittedAt,
        timeSpentSeconds,
        totalScore,
      },
    },
    { new: true }
  );

  const finalDoc = updated || (await ContestParticipation.findById(participation._id));

  return {
    alreadyFinalized: !updated,
    participation: {
      id: finalDoc._id,
      status: finalDoc.status,
      startedAt: finalDoc.startedAt,
      submittedAt: finalDoc.submittedAt,
      timeSpentSeconds: finalDoc.timeSpentSeconds || 0,
      totalScore: finalDoc.totalScore || 0,
    },
  };
};

const assertActiveContestSession = async (contestId, participantId) => {
  const contest = await Contest.findOne({
    _id: contestId,
    status: { $in: [Contest.CONTEST_STATUS.PUBLISHED, Contest.CONTEST_STATUS.ACTIVE] },
  }).lean();

  if (!contest) {
    throw new AppError('Contest not found or is no longer active.', 404, 'CONTEST_NOT_ACTIVE');
  }

  const participation = await ContestParticipation.findOne({ contestId, participantId });
  if (!participation) {
    throw new AppError('You are not registered for this contest.', 403, 'NOT_REGISTERED');
  }

  if (participation.status === ContestParticipation.PARTICIPATION_STATUS.SUBMITTED) {
    throw new AppError('Contest has already been finalized.', 403, 'CONTEST_ALREADY_SUBMITTED');
  }

  if (participation.status !== ContestParticipation.PARTICIPATION_STATUS.IN_PROGRESS || !participation.startedAt) {
    throw new AppError('Please start the contest before entering the workspace.', 403, 'CONTEST_NOT_STARTED');
  }

  const effectiveDeadlineMs = computeEffectiveDeadlineMs(contest, participation);
  if (Date.now() > effectiveDeadlineMs) {
    await finalizeContest(contestId, participantId, { auto: true });
    throw new AppError(
      'Contest deadline has passed. Your contest was automatically finalized.',
      403,
      'CONTEST_DEADLINE_EXCEEDED'
    );
  }

  return { contest, participation, effectiveDeadlineMs };
};

const formatParticipantQuestion = (q) => ({
  id: q._id,
  order: q.order,
  title: q.title,
  description: q.description,
  difficulty: q.difficulty,
  inputFormat: q.inputFormat || '',
  outputFormat: q.outputFormat || '',
  constraints: q.constraints || '',
  sampleCases: q.sampleCases || [],
  hints: q.hints || [],
  points: q.points,
  timeLimitMs: q.timeLimitMs,
  memoryLimitMb: q.memoryLimitMb,
  starterCode: q.starterCode || { java: '', cpp: '', python: '', javascript: '' },
});

const getWorkspaceData = async (contestId, participantId) => {
  const { contest, participation, effectiveDeadlineMs } = await assertActiveContestSession(
    contestId,
    participantId
  );

  // Strictly exclude hiddenCases
  const questions = await ContestQuestion.find({ contestId })
    .select('-hiddenCases')
    .sort({ order: 1, createdAt: 1 })
    .lean();

  const nowMs = Date.now();
  return {
    contest: {
      id: contest._id,
      title: contest.title,
      description: contest.description || '',
      durationMinutes: contest.durationMinutes,
      startTime: contest.startTime,
      endTime: contest.endTime,
      totalMarks: contest.totalMarks,
      scoringRules: contest.scoringRules || { mode: 'STANDARD', penaltyMinutes: 0, notes: '' },
    },
    timing: {
      serverTime: new Date(nowMs).toISOString(),
      deadline: new Date(effectiveDeadlineMs).toISOString(),
      remainingSeconds: Math.max(0, Math.floor((effectiveDeadlineMs - nowMs) / 1000)),
    },
    participation: {
      status: participation.status,
      startedAt: participation.startedAt,
      totalScore: participation.totalScore || 0,
      questionProgress: participation.questionProgress || [],
    },
    questions: questions.map(formatParticipantQuestion),
  };
};

const ensureQuestionProgressEntry = (participation, questionId) => {
  const qidStr = questionId.toString();
  let entry = (participation.questionProgress || []).find(
    (qp) => qp.questionId.toString() === qidStr
  );
  if (!entry) {
    participation.questionProgress.push({
      questionId,
      status: ContestParticipation.QUESTION_PROGRESS_STATUS.NOT_ATTEMPTED,
      selectedLanguage: 'python',
      draftCode: {},
      bestScore: 0,
      submissionCount: 0,
    });
    entry = participation.questionProgress[participation.questionProgress.length - 1];
  }
  return entry;
};

const saveQuestionDraft = async (contestId, questionId, participantId, { language, sourceCode }) => {
  const { participation } = await assertActiveContestSession(contestId, participantId);

  const questionExists = await ContestQuestion.exists({ _id: questionId, contestId });
  if (!questionExists) {
    throw new AppError('Question not found in this contest.', 404, 'QUESTION_NOT_FOUND');
  }

  const entry = ensureQuestionProgressEntry(participation, questionId);
  entry.selectedLanguage = language;
  entry.draftCode = { ...(entry.draftCode || {}), [language]: sourceCode };
  if (
    entry.status === ContestParticipation.QUESTION_PROGRESS_STATUS.NOT_ATTEMPTED &&
    sourceCode.trim().length > 0
  ) {
    entry.status = ContestParticipation.QUESTION_PROGRESS_STATUS.ATTEMPTED;
  }

  participation.markModified('questionProgress');
  await participation.save();

  return {
    questionId,
    selectedLanguage: entry.selectedLanguage,
    status: entry.status,
    savedAt: new Date().toISOString(),
  };
};

const runSampleTests = async (
  contestId,
  questionId,
  participantId,
  { language, sourceCode, customInput },
  judge0Runner = judge0Client.executeCode
) => {
  await assertActiveContestSession(contestId, participantId);

  // Strictly exclude hiddenCases
  const question = await ContestQuestion.findOne({ _id: questionId, contestId })
    .select('-hiddenCases')
    .lean();
  if (!question) {
    throw new AppError('Question not found in this contest.', 404, 'QUESTION_NOT_FOUND');
  }

  // Custom input run mode
  if (customInput !== undefined && customInput !== null && String(customInput).length > 0) {
    const exec = await judge0Runner({
      sourceCode,
      language,
      stdin: String(customInput),
      timeLimitMs: question.timeLimitMs,
      memoryLimitMb: question.memoryLimitMb,
    });

    return {
      mode: 'CUSTOM',
      result: {
        input: String(customInput),
        actualOutput: exec.stdout,
        verdict: exec.verdict,
        executionTimeMs: exec.executionTimeMs,
        memoryKb: exec.memoryKb,
        errorMessage: exec.errorMessage,
      },
    };
  }

  // Visible sample cases run mode
  const samples = question.sampleCases || [];
  if (samples.length === 0) {
    throw new AppError('No sample test cases configured for this question. Try Custom Input.', 400, 'NO_SAMPLE_CASES');
  }

  const results = [];
  let passedCount = 0;
  let overallVerdict = 'ACCEPTED';

  for (let i = 0; i < samples.length; i += 1) {
    const sc = samples[i];
    const exec = await judge0Runner({
      sourceCode,
      language,
      stdin: sc.input || '',
      timeLimitMs: question.timeLimitMs,
      memoryLimitMb: question.memoryLimitMb,
    });

    if (exec.verdict === 'COMPILATION_ERROR') {
      overallVerdict = 'COMPILATION_ERROR';
      results.push({
        index: i + 1,
        input: sc.input || '',
        expectedOutput: sc.output,
        actualOutput: exec.stdout,
        passed: false,
        verdict: 'COMPILATION_ERROR',
        executionTimeMs: exec.executionTimeMs,
        memoryKb: exec.memoryKb,
        errorMessage: exec.errorMessage,
      });
      break;
    }

    const actualNorm = normalizeOutput(exec.stdout);
    const expectedNorm = normalizeOutput(sc.output);
    const passed = exec.verdict === 'ACCEPTED' && actualNorm === expectedNorm;
    const caseVerdict = passed
      ? 'ACCEPTED'
      : exec.verdict === 'ACCEPTED'
        ? 'WRONG_ANSWER'
        : exec.verdict;

    if (passed) {
      passedCount += 1;
    } else if (overallVerdict === 'ACCEPTED') {
      overallVerdict = caseVerdict;
    }

    results.push({
      index: i + 1,
      input: sc.input || '',
      expectedOutput: sc.output,
      actualOutput: exec.stdout,
      passed,
      verdict: caseVerdict,
      executionTimeMs: exec.executionTimeMs,
      memoryKb: exec.memoryKb,
      errorMessage: exec.errorMessage,
    });
  }

  return {
    mode: 'SAMPLE',
    summary: {
      verdict: overallVerdict,
      passedCount,
      totalCount: samples.length,
    },
    results,
  };
};

const submitSolution = async (
  contestId,
  questionId,
  participantId,
  { language, sourceCode },
  judge0Runner = judge0Client.executeCode
) => {
  const { contest, participation } = await assertActiveContestSession(contestId, participantId);

  // Fetch hiddenCases exclusively on the backend; never expose them
  const question = await ContestQuestion.findOne({ _id: questionId, contestId }).lean();
  if (!question) {
    throw new AppError('Question not found in this contest.', 404, 'QUESTION_NOT_FOUND');
  }

  const evalCases =
    question.hiddenCases && question.hiddenCases.length > 0
      ? question.hiddenCases
      : question.sampleCases || [];

  if (evalCases.length === 0) {
    throw new AppError('No evaluation test cases configured for this question.', 400, 'NO_EVALUATION_CASES');
  }

  let passedCount = 0;
  let maxTimeMs = 0;
  let maxMemoryKb = 0;
  let firstErrorMessage = null;
  let firstFailureVerdict = null;

  for (let i = 0; i < evalCases.length; i += 1) {
    const tc = evalCases[i];
    const exec = await judge0Runner({
      sourceCode,
      language,
      stdin: tc.input || '',
      timeLimitMs: question.timeLimitMs,
      memoryLimitMb: question.memoryLimitMb,
    });

    maxTimeMs = Math.max(maxTimeMs, exec.executionTimeMs || 0);
    maxMemoryKb = Math.max(maxMemoryKb, exec.memoryKb || 0);

    if (exec.verdict === 'COMPILATION_ERROR') {
      firstFailureVerdict = 'COMPILATION_ERROR';
      firstErrorMessage = exec.errorMessage || 'Compilation error';
      passedCount = 0;
      break;
    }

    const actualNorm = normalizeOutput(exec.stdout);
    const expectedNorm = normalizeOutput(tc.output);
    const passed = exec.verdict === 'ACCEPTED' && actualNorm === expectedNorm;

    if (passed) {
      passedCount += 1;
    } else if (!firstFailureVerdict) {
      firstFailureVerdict = exec.verdict === 'ACCEPTED' ? 'WRONG_ANSWER' : exec.verdict;
      firstErrorMessage = exec.errorMessage || null;
    }
  }

  const totalCount = evalCases.length;
  const scoringMode = contest.scoringRules?.mode || 'STANDARD';
  let verdict;
  let score = 0;

  if (passedCount === totalCount) {
    verdict = CodeSubmission.SUBMISSION_VERDICT.ACCEPTED;
    score = question.points;
  } else if (firstFailureVerdict === 'COMPILATION_ERROR') {
    verdict = CodeSubmission.SUBMISSION_VERDICT.COMPILATION_ERROR;
  } else if (passedCount > 0 && scoringMode === 'PARTIAL') {
    verdict = CodeSubmission.SUBMISSION_VERDICT.PARTIAL;
    score = Math.round((passedCount / totalCount) * question.points);
  } else if (firstFailureVerdict === 'TIME_LIMIT_EXCEEDED') {
    verdict = CodeSubmission.SUBMISSION_VERDICT.TIME_LIMIT_EXCEEDED;
  } else if (firstFailureVerdict === 'RUNTIME_ERROR') {
    verdict = CodeSubmission.SUBMISSION_VERDICT.RUNTIME_ERROR;
  } else {
    verdict = CodeSubmission.SUBMISSION_VERDICT.WRONG_ANSWER;
  }

  const submission = await CodeSubmission.create({
    contestId,
    questionId,
    participantId,
    language,
    sourceCode,
    verdict,
    passedCount,
    totalCount,
    score,
    executionTimeMs: maxTimeMs,
    memoryKb: maxMemoryKb,
    errorMessage: firstErrorMessage,
  });

  const entry = ensureQuestionProgressEntry(participation, questionId);
  entry.selectedLanguage = language;
  entry.draftCode = { ...(entry.draftCode || {}), [language]: sourceCode };
  entry.submissionCount = (entry.submissionCount || 0) + 1;
  entry.lastSubmittedAt = submission.createdAt;
  entry.bestScore = Math.max(entry.bestScore || 0, score);

  if (verdict === CodeSubmission.SUBMISSION_VERDICT.ACCEPTED) {
    entry.status = ContestParticipation.QUESTION_PROGRESS_STATUS.SOLVED;
  } else if (entry.status !== ContestParticipation.QUESTION_PROGRESS_STATUS.SOLVED) {
    entry.status = ContestParticipation.QUESTION_PROGRESS_STATUS.SUBMITTED;
  }

  participation.totalScore = (participation.questionProgress || []).reduce(
    (sum, qp) => sum + (Number(qp.bestScore) || 0),
    0
  );
  participation.markModified('questionProgress');
  await participation.save();

  return {
    submission: {
      id: submission._id,
      language: submission.language,
      verdict: submission.verdict,
      passedCount: submission.passedCount,
      totalCount: submission.totalCount,
      score: submission.score,
      executionTimeMs: submission.executionTimeMs,
      memoryKb: submission.memoryKb,
      errorMessage: submission.errorMessage,
      createdAt: submission.createdAt,
    },
    questionStatus: entry.status,
    questionBestScore: entry.bestScore,
    totalScore: participation.totalScore,
  };
};

const listQuestionSubmissions = async (contestId, questionId, participantId) => {
  const participation = await ContestParticipation.findOne({ contestId, participantId }).lean();
  if (!participation) {
    throw new AppError('You are not registered for this contest.', 403, 'NOT_REGISTERED');
  }

  const submissions = await CodeSubmission.find({ contestId, questionId, participantId })
    .select('-sourceCode')
    .sort({ createdAt: -1 })
    .limit(30)
    .lean();

  return submissions.map((s) => ({
    id: s._id,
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

module.exports = {
  normalizeOutput,
  assertActiveContestSession,
  finalizeContest,
  getWorkspaceData,
  saveQuestionDraft,
  runSampleTests,
  submitSolution,
  listQuestionSubmissions,
};
