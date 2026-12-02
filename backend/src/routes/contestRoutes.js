const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const ROLES = require('../constants/roles');
const participantContestController = require('../controllers/participantContestController');
const {
  validateObjectIdParam,
  validateDraftSave,
  validateRunOrSubmitCode,
} = require('../validators/contestValidator');

// Protect all participant contest routes: require valid JWT + PARTICIPANT role
router.use(authenticate, authorize(ROLES.PARTICIPANT));

const validateContestId = validateObjectIdParam('contestId');
const validateQuestionId = validateObjectIdParam('questionId');

const codeExecutionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many code execution requests. Please wait a moment before trying again.',
    errorCode: 'EXECUTION_RATE_LIMIT_EXCEEDED',
  },
});

router.get('/', participantContestController.listContests);
router.get('/completed/history', participantContestController.getCompletedHistory);
router.get('/:contestId', validateContestId, participantContestController.getContestDetail);
router.post('/:contestId/register', validateContestId, participantContestController.registerContest);
router.post('/:contestId/start', validateContestId, participantContestController.startContest);

// Coding Workspace, Draft Autosave, Sample Run, Hidden Submit & History
router.get('/:contestId/workspace', validateContestId, participantContestController.getWorkspace);
router.put(
  '/:contestId/questions/:questionId/draft',
  validateContestId,
  validateQuestionId,
  validateDraftSave,
  participantContestController.saveDraft
);
router.post(
  '/:contestId/questions/:questionId/run',
  codeExecutionLimiter,
  validateContestId,
  validateQuestionId,
  validateRunOrSubmitCode,
  participantContestController.runCode
);
router.post(
  '/:contestId/questions/:questionId/submit',
  codeExecutionLimiter,
  validateContestId,
  validateQuestionId,
  validateRunOrSubmitCode,
  participantContestController.submitCode
);
router.get(
  '/:contestId/questions/:questionId/submissions',
  validateContestId,
  validateQuestionId,
  participantContestController.getQuestionSubmissions
);
router.post('/:contestId/final-submit', validateContestId, participantContestController.finalSubmitContest);
router.get('/:contestId/result', validateContestId, participantContestController.getContestResult);

module.exports = router;
