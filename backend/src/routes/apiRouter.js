const express = require('express');
const healthRoutes = require('./healthRoutes');
const authRoutes = require('./authRoutes');
const adminRoutes = require('./adminRoutes');
const adminContestRoutes = require('./adminContestRoutes');
const eventRoutes = require('./eventRoutes');
const contestRoutes = require('./contestRoutes');
const adminResultRoutes = require('./adminResultRoutes');

const router = express.Router();

// Mount API routes
router.use('/', healthRoutes);
router.use('/auth', authRoutes);
router.use('/admin/contests', adminContestRoutes);
router.use('/admin', adminRoutes);
router.use('/admin/results', adminResultRoutes);
router.use('/events', eventRoutes);
router.use('/contests', contestRoutes);

// Architectural route placeholders for future phases
// router.use('/challenges', challengeRoutes);
// router.use('/participants', participantRoutes);
// router.use('/results', resultRoutes);

module.exports = router;
