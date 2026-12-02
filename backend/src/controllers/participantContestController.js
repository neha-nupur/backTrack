const participantContestService = require('../services/participantContestService');
const contestExecutionService = require('../services/contestExecutionService');
const contestResultService = require('../services/contestResultService');
const { successResponse } = require('../utils/apiResponse');

const listContests = async (req, res, next) => {
  try {
    const contests = await participantContestService.listParticipantContests(req.user.id);
    return successResponse(res, 'Coding contests retrieved successfully', { contests }, 200);
  } catch (error) {
    next(error);
  }
};

const getContestDetail = async (req, res, next) => {
  try {
    const data = await participantContestService.getParticipantContestDetail(
      req.params.contestId,
      req.user.id
    );
    return successResponse(res, 'Contest details retrieved successfully', data, 200);
  } catch (error) {
    next(error);
  }
};

const registerContest = async (req, res, next) => {
  try {
    const participation = await participantContestService.registerForContest(
      req.params.contestId,
      req.user.id
    );
    return successResponse(res, 'Registered for contest successfully', { participation }, 201);
  } catch (error) {
    next(error);
  }
};

const startContest = async (req, res, next) => {
  try {
    const participation = await participantContestService.startContest(
      req.params.contestId,
      req.user.id
    );
    return successResponse(res, 'Contest session started', { participation }, 200);
  } catch (error) {
    next(error);
  }
};

const getWorkspace = async (req, res, next) => {
  try {
    const data = await contestExecutionService.getWorkspaceData(req.params.contestId, req.user.id);
    return successResponse(res, 'Contest workspace loaded successfully', data, 200);
  } catch (error) {
    next(error);
  }
};

const saveDraft = async (req, res, next) => {
  try {
    const result = await contestExecutionService.saveQuestionDraft(
      req.params.contestId,
      req.params.questionId,
      req.user.id,
      req.body
    );
    return successResponse(res, 'Draft saved', result, 200);
  } catch (error) {
    next(error);
  }
};

const runCode = async (req, res, next) => {
  try {
    const result = await contestExecutionService.runSampleTests(
      req.params.contestId,
      req.params.questionId,
      req.user.id,
      req.body
    );
    return successResponse(res, 'Code executed against sample/custom input', result, 200);
  } catch (error) {
    next(error);
  }
};

const submitCode = async (req, res, next) => {
  try {
    const result = await contestExecutionService.submitSolution(
      req.params.contestId,
      req.params.questionId,
      req.user.id,
      req.body
    );
    return successResponse(res, 'Solution evaluated and submitted', result, 201);
  } catch (error) {
    next(error);
  }
};

const getQuestionSubmissions = async (req, res, next) => {
  try {
    const submissions = await contestExecutionService.listQuestionSubmissions(
      req.params.contestId,
      req.params.questionId,
      req.user.id
    );
    return successResponse(res, 'Question submissions retrieved', { submissions }, 200);
  } catch (error) {
    next(error);
  }
};

const finalSubmitContest = async (req, res, next) => {
  try {
    const result = await contestExecutionService.finalizeContest(req.params.contestId, req.user.id);
    return successResponse(
      res,
      result.alreadyFinalized ? 'Contest was already finalized' : 'Contest finalized successfully',
      result,
      200
    );
  } catch (error) {
    next(error);
  }
};

const getContestResult = async (req, res, next) => {
  try {
    const result = await contestResultService.getParticipantContestResult(
      req.params.contestId,
      req.user.id
    );
    return successResponse(res, 'Contest result retrieved successfully', result, 200);
  } catch (error) {
    next(error);
  }
};

const getCompletedHistory = async (req, res, next) => {
  try {
    const history = await contestResultService.getParticipantCompletedContests(req.user.id);
    return successResponse(res, 'Completed contests retrieved successfully', { history }, 200);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listContests,
  getContestDetail,
  registerContest,
  startContest,
  getWorkspace,
  saveDraft,
  runCode,
  submitCode,
  getQuestionSubmissions,
  finalSubmitContest,
  getContestResult,
  getCompletedHistory,
};
