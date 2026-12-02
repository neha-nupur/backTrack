const { expect } = require('chai');
const request = require('supertest');
const mongoose = require('mongoose');

const app = require('../src/app');
const env = require('../src/config/env');
const { connectDB } = require('../src/config/database');
const authService = require('../src/services/authService');
const Contest = require('../src/models/Contest');
const ContestQuestion = require('../src/models/ContestQuestion');
const Participant = require('../src/models/Participant');
const ROLES = require('../src/constants/roles');

describe('Phase 2: Admin Contest & Question Creation Lifecycle (Live DB)', function () {
  this.timeout(20000);

  let adminToken;
  let participantToken;
  let createdContestId = null;
  const questionIds = [];

  before(async () => {
    const connected = await connectDB(env.MONGODB_URI);
    expect(connected).to.equal(true);

    const loginRes = await request(app)
      .post('/api/auth/admin/login')
      .send({ email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD });

    expect(loginRes.status).to.equal(200);
    adminToken = loginRes.body.data.token;
    const activeParticipant = await Participant.findOne({ status: 'ACTIVE' }).select('_id').lean();
    participantToken = authService.generateToken(
      activeParticipant ? activeParticipant._id : new mongoose.Types.ObjectId(),
      ROLES.PARTICIPANT
    );
  });

  after(async () => {
    if (createdContestId) {
      await ContestQuestion.deleteMany({ contestId: createdContestId });
      await Contest.findByIdAndDelete(createdContestId);
    }
    await mongoose.disconnect();
  });

  it('1. Rejects unauthenticated and participant access to admin contest endpoints', async () => {
    const unauth = await request(app).get('/api/admin/contests');
    expect(unauth.status).to.equal(401);

    const forbidden = await request(app)
      .get('/api/admin/contests')
      .set('Authorization', `Bearer ${participantToken}`);
    expect(forbidden.status).to.equal(403);
  });

  it('2. Creates a contest as DRAFT and blocks publishing with 0 questions', async () => {
    const now = Date.now();
    const res = await request(app)
      .post('/api/admin/contests')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: '__TEST_PHASE2_CONTEST__',
        description: 'Automated Phase 2 verification contest',
        startTime: new Date(now + 60000).toISOString(),
        endTime: new Date(now + 7200000).toISOString(),
        durationMinutes: 90,
        expectedQuestionCount: 5,
        scoringRules: { mode: 'STANDARD', penaltyMinutes: 5, notes: 'Test rule' },
      });

    expect(res.status).to.equal(201);
    expect(res.body.data.contest.status).to.equal('DRAFT');
    createdContestId = res.body.data.contest.id;

    const pubFail = await request(app)
      .patch(`/api/admin/contests/${createdContestId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'PUBLISHED' });
    expect(pubFail.status).to.equal(400);
    expect(pubFail.body.errorCode).to.equal('NO_QUESTIONS_IN_CONTEST');
  });

  it('3. Adds 5 coding questions with sample & hidden test cases and syncs totalMarks', async () => {
    const titles = ['Two Sum', 'Valid Parentheses', 'Maximum Subarray', 'Binary Search', 'Merge Intervals'];
    for (let i = 0; i < titles.length; i += 1) {
      const res = await request(app)
        .post(`/api/admin/contests/${createdContestId}/questions`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: titles[i],
          description: `Problem statement for ${titles[i]}`,
          difficulty: i < 2 ? 'EASY' : i < 4 ? 'MEDIUM' : 'HARD',
          inputFormat: 'Standard input',
          outputFormat: 'Standard output',
          constraints: '1 <= N <= 10^5',
          sampleCases: [{ input: '1 2', output: '3', explanation: '1+2=3' }],
          hiddenCases: [{ input: '10 20', output: '30' }],
          hints: [`Hint for ${titles[i]}`],
          points: 100,
          timeLimitMs: 2000,
          memoryLimitMb: 256,
        });

      expect(res.status).to.equal(201);
      expect(res.body.data.question.order).to.equal(i + 1);
      questionIds.push(res.body.data.question.id);
    }

    const contestRes = await request(app)
      .get(`/api/admin/contests/${createdContestId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(contestRes.status).to.equal(200);
    expect(contestRes.body.data.contest.questionCount).to.equal(5);
    expect(contestRes.body.data.contest.totalMarks).to.equal(500);
  });

  it('4. Edits, reorders, and deletes a question while keeping order normalized', async () => {
    const editRes = await request(app)
      .patch(`/api/admin/contests/${createdContestId}/questions/${questionIds[0]}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ points: 150 });
    expect(editRes.status).to.equal(200);
    expect(editRes.body.data.question.points).to.equal(150);

    const reversed = [...questionIds].reverse();
    const reorderRes = await request(app)
      .patch(`/api/admin/contests/${createdContestId}/questions/reorder`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ orderedQuestionIds: reversed });
    expect(reorderRes.status).to.equal(200);
    expect(reorderRes.body.data.questions[0].id).to.equal(reversed[0]);
    expect(reorderRes.body.data.questions[0].order).to.equal(1);

    const delRes = await request(app)
      .delete(`/api/admin/contests/${createdContestId}/questions/${reversed[0]}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delRes.status).to.equal(200);

    const listAfterDel = await request(app)
      .get(`/api/admin/contests/${createdContestId}/questions`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(listAfterDel.body.data.questions.length).to.equal(4);
    expect(listAfterDel.body.data.questions.map((q) => q.order)).to.deep.equal([1, 2, 3, 4]);
  });

  it('5. Publishes contest and retrieves participants, submissions, stats, and leaderboard', async () => {
    const pubRes = await request(app)
      .patch(`/api/admin/contests/${createdContestId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'PUBLISHED' });
    expect(pubRes.status).to.equal(200);
    expect(pubRes.body.data.contest.status).to.equal('PUBLISHED');

    const [pRes, sRes, stRes, lRes] = await Promise.all([
      request(app).get(`/api/admin/contests/${createdContestId}/participants`).set('Authorization', `Bearer ${adminToken}`),
      request(app).get(`/api/admin/contests/${createdContestId}/submissions`).set('Authorization', `Bearer ${adminToken}`),
      request(app).get(`/api/admin/contests/${createdContestId}/stats`).set('Authorization', `Bearer ${adminToken}`),
      request(app).get(`/api/admin/contests/${createdContestId}/leaderboard`).set('Authorization', `Bearer ${adminToken}`),
    ]);

    expect(pRes.status).to.equal(200);
    expect(sRes.status).to.equal(200);
    expect(stRes.status).to.equal(200);
    expect(lRes.status).to.equal(200);
    expect(stRes.body.data.stats.questionCount).to.equal(4);

    // Revert to DRAFT so after() deletion is clean
    const draftRes = await request(app)
      .patch(`/api/admin/contests/${createdContestId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'DRAFT' });
    expect(draftRes.status).to.equal(200);
  });
});
