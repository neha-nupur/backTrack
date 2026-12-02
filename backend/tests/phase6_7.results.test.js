const { expect } = require('chai');
const request = require('supertest');
const mongoose = require('mongoose');

const app = require('../src/app');
const env = require('../src/config/env');
const { connectDB } = require('../src/config/database');
const authService = require('../src/services/authService');
const contestExecutionService = require('../src/services/contestExecutionService');
const contestResultService = require('../src/services/contestResultService');
const Participant = require('../src/models/Participant');
const Contest = require('../src/models/Contest');
const ContestQuestion = require('../src/models/ContestQuestion');
const ContestParticipation = require('../src/models/ContestParticipation');
const CodeSubmission = require('../src/models/CodeSubmission');
const ROLES = require('../src/constants/roles');

describe('Phase 6 & 7: Final Contest Submission, Results, Leaderboard & Admin CSV (Live DB)', function () {
  this.timeout(25000);

  let adminToken;
  let p1Id;
  let p2Id;
  let p1Token;
  let p2Token;
  let testContestId = null;
  let q1Id = null;
  let q2Id = null;

  before(async () => {
    const connected = await connectDB(env.MONGODB_URI);
    expect(connected).to.equal(true);

    const adminLogin = await request(app)
      .post('/api/auth/admin/login')
      .send({ email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD });
    adminToken = adminLogin.body.data.token;

    const participants = await Participant.find({ status: 'ACTIVE' }).select('_id').limit(2).lean();
    expect(participants.length).to.equal(2);
    p1Id = participants[0]._id;
    p2Id = participants[1]._id;
    p1Token = authService.generateToken(p1Id, ROLES.PARTICIPANT);
    p2Token = authService.generateToken(p2Id, ROLES.PARTICIPANT);

    const now = Date.now();
    const cRes = await request(app)
      .post('/api/admin/contests')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: '__TEST_PHASE6_7_CONTEST__',
        description: 'Final submission & reporting test contest',
        startTime: new Date(now - 60000).toISOString(),
        endTime: new Date(now + 3600000).toISOString(),
        durationMinutes: 60,
        expectedQuestionCount: 2,
      });
    testContestId = cRes.body.data.contest.id;

    const q1Res = await request(app)
      .post(`/api/admin/contests/${testContestId}/questions`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Two Sum',
        description: 'Two Sum',
        difficulty: 'EASY',
        sampleCases: [{ input: '1 2', output: '3' }],
        hiddenCases: [{ input: '10 20', output: '30' }],
        points: 100,
      });
    q1Id = q1Res.body.data.question.id;

    const q2Res = await request(app)
      .post(`/api/admin/contests/${testContestId}/questions`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Ugly Number III',
        description: 'Ugly Number III',
        difficulty: 'MEDIUM',
        sampleCases: [{ input: '3 2 3 5', output: '4' }],
        hiddenCases: [{ input: '4 2 3 4', output: '6' }],
        points: 100,
      });
    q2Id = q2Res.body.data.question.id;

    await request(app)
      .patch(`/api/admin/contests/${testContestId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'ACTIVE' });
  });

  after(async () => {
    if (testContestId) {
      await CodeSubmission.deleteMany({ contestId: testContestId });
      await ContestParticipation.deleteMany({ contestId: testContestId });
      await ContestQuestion.deleteMany({ contestId: testContestId });
      await Contest.findByIdAndDelete(testContestId);
    }
    await mongoose.disconnect();
  });

  it('1. Blocks result access before finalization, allows manual final submit, prevents duplicate finalization & post-finalization edits', async () => {
    await request(app).post(`/api/contests/${testContestId}/register`).set('Authorization', `Bearer ${p1Token}`);
    await request(app).post(`/api/contests/${testContestId}/start`).set('Authorization', `Bearer ${p1Token}`);

    // Score 100 on Q1 via mocked Judge0
    await contestExecutionService.submitSolution(
      testContestId,
      q1Id,
      p1Id,
      { language: 'python', sourceCode: 'print(30)' },
      async () => ({ verdict: 'ACCEPTED', stdout: '30', executionTimeMs: 10, memoryKb: 1000, errorMessage: null })
    );

    const preResult = await request(app)
      .get(`/api/contests/${testContestId}/result`)
      .set('Authorization', `Bearer ${p1Token}`);
    expect(preResult.status).to.equal(403);
    expect(preResult.body.errorCode).to.equal('CONTEST_NOT_FINALIZED');

    // Manual final submit
    const fin1 = await request(app)
      .post(`/api/contests/${testContestId}/final-submit`)
      .set('Authorization', `Bearer ${p1Token}`);
    expect(fin1.status).to.equal(200);
    expect(fin1.body.data.alreadyFinalized).to.equal(false);
    expect(fin1.body.data.participation.status).to.equal('SUBMITTED');
    expect(fin1.body.data.participation.totalScore).to.equal(100);

    // Repeated final submit is idempotent
    const fin2 = await request(app)
      .post(`/api/contests/${testContestId}/final-submit`)
      .set('Authorization', `Bearer ${p1Token}`);
    expect(fin2.status).to.equal(200);
    expect(fin2.body.data.alreadyFinalized).to.equal(true);
    expect(fin2.body.data.participation.submittedAt).to.equal(fin1.body.data.participation.submittedAt);

    // Post-finalization code submission blocked
    const afterSub = await request(app)
      .post(`/api/contests/${testContestId}/questions/${q2Id}/submit`)
      .set('Authorization', `Bearer ${p1Token}`)
      .send({ language: 'python', sourceCode: 'print(6)' });
    expect(afterSub.status).to.equal(403);
    expect(afterSub.body.errorCode).to.equal('CONTEST_ALREADY_SUBMITTED');
  });

  it('2. Auto-finalizes participant when deadline expires', async () => {
    await request(app).post(`/api/contests/${testContestId}/register`).set('Authorization', `Bearer ${p2Token}`);
    await request(app).post(`/api/contests/${testContestId}/start`).set('Authorization', `Bearer ${p2Token}`);

    // Backdate startedAt beyond 60m duration
    await ContestParticipation.updateOne(
      { contestId: testContestId, participantId: p2Id },
      { $set: { startedAt: new Date(Date.now() - 90 * 60 * 1000) } }
    );

    const expiredSub = await request(app)
      .post(`/api/contests/${testContestId}/questions/${q1Id}/submit`)
      .set('Authorization', `Bearer ${p2Token}`)
      .send({ language: 'python', sourceCode: 'print(30)' });
    expect(expiredSub.status).to.equal(403);
    expect(expiredSub.body.errorCode).to.equal('CONTEST_DEADLINE_EXCEEDED');

    const p2Record = await ContestParticipation.findOne({ contestId: testContestId, participantId: p2Id }).lean();
    expect(p2Record.status).to.equal('SUBMITTED');
  });

  it('3. Computes participant result, deterministic tie-breaking leaderboard, admin report, and CSV export', async () => {
    const res1 = await request(app)
      .get(`/api/contests/${testContestId}/result`)
      .set('Authorization', `Bearer ${p1Token}`);
    expect(res1.status).to.equal(200);
    expect(res1.body.data.summary.marksObtained).to.equal(100);
    expect(res1.body.data.summary.questionsSolved).to.equal(1);
    expect(res1.body.data.summary.questionsUnanswered).to.equal(1);
    expect(res1.body.data.summary.rank).to.equal(1);
    expect(res1.body.data.leaderboard.length).to.equal(2);
    // Privacy: leaderboard must not leak other participant's email
    expect(res1.body.data.leaderboard[1].email).to.equal(undefined);

    // Tie-breaking unit check
    const tied = contestResultService.computeRankedLeaderboard([
      { totalScore: 200, timeSpentSeconds: 120 },
      { totalScore: 200, timeSpentSeconds: 120 },
      { totalScore: 100, timeSpentSeconds: 60 },
    ]);
    expect(tied.map((r) => r.rank)).to.deep.equal([1, 1, 3]);

    // Admin report & CSV export
    const repRes = await request(app)
      .get(`/api/admin/contests/${testContestId}/report`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(repRes.status).to.equal(200);
    expect(repRes.body.data.report.totalRegistered).to.equal(2);
    expect(repRes.body.data.report.totalCompleted).to.equal(2);
    expect(repRes.body.data.report.highestScore).to.equal(100);

    const csvRes = await request(app)
      .get(`/api/admin/contests/${testContestId}/export`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(csvRes.status).to.equal(200);
    expect(csvRes.headers['content-type']).to.include('text/csv');
    expect(csvRes.text).to.include('Rank');
    expect(csvRes.text).to.include('Total Score');

    // Unauthorized access to admin report
    const unauthRep = await request(app)
      .get(`/api/admin/contests/${testContestId}/report`)
      .set('Authorization', `Bearer ${p1Token}`);
    expect(unauthRep.status).to.equal(403);
  });
});
