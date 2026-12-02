const express = require('express');
const router = express.Router();
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const ROLES = require('../constants/roles');
const adminContestController = require('../controllers/adminContestController');
const {
  validateObjectIdParam,
  validateCreateContest,
  validateUpdateContest,
  validateContestStatusUpdate,
  validateCreateQuestion,
  validateUpdateQuestion,
  validateReorderQuestions,
} = require('../validators/contestValidator');

// Protect all admin contest routes: require valid JWT + ADMIN role
router.use(authenticate, authorize(ROLES.ADMIN));

const validateContestId = validateObjectIdParam('contestId');
const validateQuestionId = validateObjectIdParam('questionId');

// Contest CRUD & Lifecycle
router.get('/', adminContestController.listContests);
router.post('/', validateCreateContest, adminContestController.createContest);
router.get('/:contestId', validateContestId, adminContestController.getContest);
router.patch('/:contestId', validateContestId, validateUpdateContest, adminContestController.updateContest);
router.patch('/:contestId/status', validateContestId, validateContestStatusUpdate, adminContestController.updateContestStatus);
router.delete('/:contestId', validateContestId, adminContestController.deleteContest);

// Contest Questions CRUD & Ordering
router.get('/:contestId/questions', validateContestId, adminContestController.listQuestions);
router.post('/:contestId/questions', validateContestId, validateCreateQuestion, adminContestController.createQuestion);
router.patch('/:contestId/questions/reorder', validateContestId, validateReorderQuestions, adminContestController.reorderQuestions);
router.get('/:contestId/questions/:questionId', validateContestId, validateQuestionId, adminContestController.getQuestion);
router.patch('/:contestId/questions/:questionId', validateContestId, validateQuestionId, validateUpdateQuestion, adminContestController.updateQuestion);
router.delete('/:contestId/questions/:questionId', validateContestId, validateQuestionId, adminContestController.deleteQuestion);

// Contest Monitoring & Analytics
router.get('/:contestId/participants', validateContestId, adminContestController.getParticipants);
router.get('/:contestId/submissions', validateContestId, adminContestController.getSubmissions);
router.get('/:contestId/stats', validateContestId, adminContestController.getStats);
router.get('/:contestId/leaderboard', validateContestId, adminContestController.getLeaderboard);
router.get('/:contestId/report', validateContestId, adminContestController.getReport);
router.get('/:contestId/export', validateContestId, adminContestController.exportCsv);

module.exports = router;
