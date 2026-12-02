const { expect } = require('chai');
const request = require('supertest');
const mongoose = require('mongoose');

const app = require('../src/app');
const env = require('../src/config/env');
const { connectDB } = require('../src/config/database');
const authService = require('../src/services/authService');
const Participant = require('../src/models/Participant');
const Contest = require('../src/models/Contest');
const ContestQuestion = require('../src/models/ContestQuestion');
const ContestParticipation = require('../src/models/ContestParticipation');
const ROLES = require('../src/constants/roles');

describe('Phase 3 Integration: Legacy Events & Participant Coding Contests (Live DB)', function () {
  this.timeout(25000);

  let adminToken;
  let participantToken;
  let participantId;
  let testContestId = null;

  before(async () => {
    const connected = await connectDB(env.MONGODB_URI);
    expect(connected).to.equal(true);

    const adminLogin = await request(app)
      .post('/api/auth/admin/login')
      .send({ email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD });
    expect(adminLogin.status).to.equal(200);
    adminToken = adminLogin.body.data.token;

    const participant = await Participant.findOne({ status: 'ACTIVE' }).select('_id').lean();
    expect(participant).to.not.equal(null);
    participantId = participant._id;
    participantToken = authService.generateToken(participantId, ROLES.PARTICIPANT);
  });

  after(async () => {
    if (testContestId) {
      await ContestParticipation.deleteMany({ contestId: testContestId });
      await ContestQuestion.deleteMany({ contestId: testContestId });
      await Contest.findByIdAndDelete(testContestId);
    }
    await mongoose.disconnect();
  });

  describe('Legacy Events Regression', () => {
    it('GET /api/events/live?type=DEMO, CONTEST and /upcoming continue working', async () => {
      const [demoRes, contestRes, upRes] = await Promise.all([
        request(app).get('/api/events/live?type=DEMO').set('Authorization', `Bearer ${participantToken}`),
        request(app).get('/api/events/live?type=CONTEST').set('Authorization', `Bearer ${participantToken}`),
        request(app).get('/api/events/upcoming').set('Authorization', `Bearer ${participantToken}`),
      ]);

      expect(demoRes.status).to.equal(200);
      expect(demoRes.body.success).to.equal(true);
      expect(contestRes.status).to.equal(200);
      expect(contestRes.body.success).to.equal(true);
      expect(upRes.status).to.equal(200);
      expect(upRes.body.success).to.equal(true);
    });
  });

  describe('New Coding Contests Participant Integration', () => {
    it('1. Draft contests remain invisible to participants', async () => {
      const now = Date.now();
      const createRes = await request(app)
        .post('/api/admin/contests')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: '__TEST_PARTICIPANT_INTEGRATION_CONTEST__',
          description: '2-question integration test contest',
          startTime: new Date(now - 60000).toISOString(),
          endTime: new Date(now + 3600000).toISOString(),
          durationMinutes: 60,
          expectedQuestionCount: 2,
          registrationOpen: true,
        });
      expect(createRes.status).to.equal(201);
      testContestId = createRes.body.data.contest.id;

      for (let i = 1; i <= 2; i += 1) {
        const qRes = await request(app)
          .post(`/api/admin/contests/${testContestId}/questions`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            title: `Test Question ${i}`,
            description: `Description ${i}`,
            difficulty: 'EASY',
            sampleCases: [{ input: '1', output: '1' }],
            hiddenCases: [{ input: 'secret_in', output: 'secret_out' }],
            points: 100,
          });
        expect(qRes.status).to.equal(201);
      }

      const listRes = await request(app)
        .get('/api/contests')
        .set('Authorization', `Bearer ${participantToken}`);
      expect(listRes.status).to.equal(200);
      expect(listRes.body.data.contests.some((c) => c.id === testContestId)).to.equal(false);

      const detailRes = await request(app)
        .get(`/api/contests/${testContestId}`)
        .set('Authorization', `Bearer ${participantToken}`);
      expect(detailRes.status).to.equal(404);
    });

    it('2. Published/Active contest appears, hides hiddenCases, allows registration, rejects duplicates, and persists start', async () => {
      const pubRes = await request(app)
        .patch(`/api/admin/contests/${testContestId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'ACTIVE' });
      expect(pubRes.status).to.equal(200);

      const listRes = await request(app)
        .get('/api/contests')
        .set('Authorization', `Bearer ${participantToken}`);
      expect(listRes.status).to.equal(200);
      const found = listRes.body.data.contests.find((c) => c.id === testContestId);
      expect(found).to.not.equal(undefined);
      expect(found.questionCount).to.equal(2);
      expect(found.totalMarks).to.equal(200);

      const detailRes = await request(app)
        .get(`/api/contests/${testContestId}`)
        .set('Authorization', `Bearer ${participantToken}`);
      expect(detailRes.status).to.equal(200);
      expect(detailRes.body.data.questions.length).to.equal(2);
      expect(detailRes.body.data.questions[0].hiddenCases).to.equal(undefined);

      // Register
      const regRes = await request(app)
        .post(`/api/contests/${testContestId}/register`)
        .set('Authorization', `Bearer ${participantToken}`);
      expect(regRes.status).to.equal(201);
      expect(regRes.body.data.participation.status).to.equal('REGISTERED');

      // Duplicate registration rejected
      const dupRes = await request(app)
        .post(`/api/contests/${testContestId}/register`)
        .set('Authorization', `Bearer ${participantToken}`);
      expect(dupRes.status).to.equal(409);
      expect(dupRes.body.errorCode).to.equal('ALREADY_REGISTERED');

      // Start contest persists IN_PROGRESS and startedAt
      const startRes = await request(app)
        .post(`/api/contests/${testContestId}/start`)
        .set('Authorization', `Bearer ${participantToken}`);
      expect(startRes.status).to.equal(200);
      expect(startRes.body.data.participation.status).to.equal('IN_PROGRESS');
      expect(startRes.body.data.participation.startedAt).to.be.a('string');

      const dbRecord = await ContestParticipation.findOne({ contestId: testContestId, participantId }).lean();
      expect(dbRecord).to.not.equal(null);
      expect(dbRecord.status).to.equal('IN_PROGRESS');
      expect(dbRecord.startedAt).to.be.an.instanceOf(Date);
    });
  });
});
