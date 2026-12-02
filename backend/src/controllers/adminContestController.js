const contestService = require('../services/contestService');
const contestQuestionService = require('../services/contestQuestionService');
const contestResultService = require('../services/contestResultService');
const { successResponse } = require('../utils/apiResponse');

const listContests = async (req, res, next) => {
  try {
    const result = await contestService.listAdminContests(req.query);
    return successResponse(res, 'Contests retrieved successfully', result, 200);
  } catch (error) {
    next(error);
  }
};

const getContest = async (req, res, next) => {
  try {
    const contest = await contestService.getAdminContestById(req.params.contestId);
    return successResponse(res, 'Contest retrieved successfully', { contest }, 200);
  } catch (error) {
    next(error);
  }
};

const createContest = async (req, res, next) => {
  try {
    const contest = await contestService.createContest(req.body, req.user?.id || null);
    return successResponse(res, 'Contest created successfully', { contest }, 201);
  } catch (error) {
    next(error);
  }
};

const updateContest = async (req, res, next) => {
  try {
    const contest = await contestService.updateContest(req.params.contestId, req.body);
    return successResponse(res, 'Contest updated successfully', { contest }, 200);
  } catch (error) {
    next(error);
  }
};

const updateContestStatus = async (req, res, next) => {
  try {
    const contest = await contestService.updateContestStatus(req.params.contestId, req.body.status);
    return successResponse(res, 'Contest status updated successfully', { contest }, 200);
  } catch (error) {
    next(error);
  }
};

const deleteContest = async (req, res, next) => {
  try {
    const result = await contestService.deleteContest(req.params.contestId);
    return successResponse(res, 'Contest deleted successfully', result, 200);
  } catch (error) {
    next(error);
  }
};

const listQuestions = async (req, res, next) => {
  try {
    const questions = await contestQuestionService.listQuestionsByContest(req.params.contestId);
    return successResponse(res, 'Contest questions retrieved successfully', { questions }, 200);
  } catch (error) {
    next(error);
  }
};

const getQuestion = async (req, res, next) => {
  try {
    const question = await contestQuestionService.getQuestionById(req.params.contestId, req.params.questionId);
    return successResponse(res, 'Contest question retrieved successfully', { question }, 200);
  } catch (error) {
    next(error);
  }
};

const createQuestion = async (req, res, next) => {
  try {
    const question = await contestQuestionService.createQuestion(req.params.contestId, req.body);
    return successResponse(res, 'Contest question created successfully', { question }, 201);
  } catch (error) {
    next(error);
  }
};

const updateQuestion = async (req, res, next) => {
  try {
    const question = await contestQuestionService.updateQuestion(
      req.params.contestId,
      req.params.questionId,
      req.body
    );
    return successResponse(res, 'Contest question updated successfully', { question }, 200);
  } catch (error) {
    next(error);
  }
};

const deleteQuestion = async (req, res, next) => {
  try {
    const result = await contestQuestionService.deleteQuestion(req.params.contestId, req.params.questionId);
    return successResponse(res, 'Contest question deleted successfully', result, 200);
  } catch (error) {
    next(error);
  }
};

const reorderQuestions = async (req, res, next) => {
  try {
    const questions = await contestQuestionService.reorderQuestions(
      req.params.contestId,
      req.body.orderedQuestionIds
    );
    return successResponse(res, 'Contest questions reordered successfully', { questions }, 200);
  } catch (error) {
    next(error);
  }
};

const getParticipants = async (req, res, next) => {
  try {
    const participants = await contestService.getContestParticipants(req.params.contestId);
    return successResponse(res, 'Contest participants retrieved successfully', { participants }, 200);
  } catch (error) {
    next(error);
  }
};

const getSubmissions = async (req, res, next) => {
  try {
    const submissions = await contestService.getContestSubmissions(req.params.contestId, req.query);
    return successResponse(res, 'Contest submissions retrieved successfully', { submissions }, 200);
  } catch (error) {
    next(error);
  }
};

const getStats = async (req, res, next) => {
  try {
    const stats = await contestService.getContestStats(req.params.contestId);
    return successResponse(res, 'Contest statistics retrieved successfully', { stats }, 200);
  } catch (error) {
    next(error);
  }
};

const getLeaderboard = async (req, res, next) => {
  try {
    const leaderboard = await contestService.getContestLeaderboard(req.params.contestId);
    return successResponse(res, 'Contest leaderboard retrieved successfully', { leaderboard }, 200);
  } catch (error) {
    next(error);
  }
};

const getReport = async (req, res, next) => {
  try {
    const report = await contestResultService.getAdminContestReport(req.params.contestId);
    return successResponse(res, 'Contest report retrieved successfully', { report }, 200);
  } catch (error) {
    next(error);
  }
};

const exportCsv = async (req, res, next) => {
  try {
    const { filename, csv } = await contestResultService.exportAdminContestCsv(req.params.contestId);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.status(200).send(csv);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listContests,
  getContest,
  createContest,
  updateContest,
  updateContestStatus,
  deleteContest,
  listQuestions,
  getQuestion,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  reorderQuestions,
  getParticipants,
  getSubmissions,
  getStats,
  getLeaderboard,
  getReport,
  exportCsv,
};
