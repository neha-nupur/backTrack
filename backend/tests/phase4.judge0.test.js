const { expect } = require('chai');
const request = require('supertest');
const mongoose = require('mongoose');

const app = require('../src/app');
const env = require('../src/config/env');
const { connectDB } = require('../src/config/database');
const authService = require('../src/services/authService');
const judge0Client = require('../src/services/judge0/judge0Client');
const contestExecutionService = require('../src/services/contestExecutionService');
const Participant = require('../src/models/Participant');
const Contest = require('../src/models/Contest');
const ContestQuestion = require('../src/models/ContestQuestion');
const ContestParticipation = require('../src/models/ContestParticipation');
const CodeSubmission = require('../src/models/CodeSubmission');
const ROLES = require('../src/constants/roles');

const b64 = (s) => Buffer.from(String(s), 'utf8').toString('base64');

describe('Phase 4: Judge0 Adapter, Workspace, Autosave & Evaluation', function () {
  this.timeout(25000);

  describe('1. Judge0 Provider Adapter (Mocked HTTP)', () => {
    const origUrl = env.JUDGE0_API_URL;
    const origKey = env.JUDGE0_API_KEY;
    const origInterval = env.JUDGE0_POLL_INTERVAL_MS;

    beforeEach(() => {
      env.JUDGE0_API_URL = 'https://ce.judge0.com';
      env.JUDGE0_API_KEY = 'test-key';
      env.JUDGE0_POLL_INTERVAL_MS = 10;
    });

    afterEach(() => {
      env.JUDGE0_API_URL = origUrl;
      env.JUDGE0_API_KEY = origKey;
      env.JUDGE0_POLL_INTERVAL_MS = origInterval;
    });

    it('rejects when JUDGE0_API_URL is missing', async () => {
      env.JUDGE0_API_URL = '';
      let caught = null;
      try {
        await judge0Client.executeCode({ sourceCode: 'print(1)', language: 'python' });
      } catch (err) {
        caught = err;
      }
      expect(caught?.statusCode).to.equal(503);
      expect(caught?.errorCode).to.equal('EXECUTION_PROVIDER_NOT_CONFIGURED');
    });

    it('rejects when RapidAPI key is missing', async () => {
      env.JUDGE0_API_URL = 'https://judge0-ce.p.rapidapi.com';
      env.JUDGE0_API_KEY = '';
      let caught = null;
      try {
        await judge0Client.executeCode({ sourceCode: 'print(1)', language: 'python' });
      } catch (err) {
        caught = err;
      }
      expect(caught?.statusCode).to.equal(503);
      expect(caught?.errorCode).to.equal('EXECUTION_PROVIDER_NOT_CONFIGURED');
    });

    it('handles Judge0 429 rate limit and network outage gracefully', async () => {
      let caught429 = null;
      try {
        await judge0Client.executeCode(
          { sourceCode: 'print(1)', language: 'python' },
          async () => ({ ok: false, status: 429 })
        );
      } catch (err) {
        caught429 = err;
      }
      expect(caught429?.errorCode).to.equal('EXECUTION_RATE_LIMITED');

      let caughtNet = null;
      try {
        await judge0Client.executeCode(
          { sourceCode: 'print(1)', language: 'python' },
          async () => {
            throw new Error('ECONNREFUSED');
          }
        );
      } catch (err) {
        caughtNet = err;
      }
      expect(caughtNet?.errorCode).to.equal('EXECUTION_PROVIDER_UNAVAILABLE');
    });

    it('uses async submission + token polling (never wait=true) for all 4 languages', async () => {
      for (const lang of ['java', 'cpp', 'python', 'javascript']) {
        let calls = 0;
        const mockFetch = async (url, opts = {}) => {
          calls += 1;
          if (calls === 1) {
            expect(url).to.include('wait=false');
            expect(opts.method).to.equal('POST');
            return { ok: true, json: async () => ({ token: `tok-${lang}` }) };
          }
          if (calls === 2) {
            return { ok: true, json: async () => ({ status: { id: 2, description: 'Processing' } }) };
          }
          return {
            ok: true,
            json: async () => ({
              status: { id: 3, description: 'Accepted' },
              stdout: b64('42\n'),
              stderr: null,
              compile_output: null,
              time: '0.025',
              memory: 2048,
            }),
          };
        };

        const res = await judge0Client.executeCode(
          { sourceCode: 'code', language: lang, stdin: '1' },
          mockFetch
        );
        expect(res.verdict).to.equal('ACCEPTED');
        expect(res.stdout).to.equal('42\n');
        expect(res.executionTimeMs).to.equal(25);
        expect(res.memoryKb).to.equal(2048);
      }
    });
  });

  describe('2. Workspace, Evaluation, Autosave & Security (Live DB + Mocked Judge0)', () => {
    let adminToken;
    let participantToken;
    let participantId;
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

      const participant = await Participant.findOne({ status: 'ACTIVE' }).select('_id').lean();
      participantId = participant._id;
      participantToken = authService.generateToken(participantId, ROLES.PARTICIPANT);

      const now = Date.now();
      const cRes = await request(app)
        .post('/api/admin/contests')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: '__TEST_PHASE4_CONTEST__',
          description: 'Two Sum + Ugly Number III verification',
          startTime: new Date(now - 60000).toISOString(),
          endTime: new Date(now + 3600000).toISOString(),
          durationMinutes: 90,
          expectedQuestionCount: 2,
          scoringRules: { mode: 'PARTIAL', penaltyMinutes: 0 },
        });
      testContestId = cRes.body.data.contest.id;

      const q1Res = await request(app)
        .post(`/api/admin/contests/${testContestId}/questions`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Two Sum',
          description: 'Find two indices',
          difficulty: 'EASY',
          sampleCases: [{ input: '2 7 11 15\n9', output: '0 1' }],
          hiddenCases: [
            { input: '3 2 4\n6', output: '1 2' },
            { input: '3 3\n6', output: '0 1' },
          ],
          hints: ['Use a hash map'],
          points: 100,
        });
      q1Id = q1Res.body.data.question.id;

      const q2Res = await request(app)
        .post(`/api/admin/contests/${testContestId}/questions`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Ugly Number III',
          description: 'Find nth ugly number',
          difficulty: 'MEDIUM',
          sampleCases: [{ input: '3 2 3 5', output: '4' }],
          hiddenCases: [
            { input: '4 2 3 4', output: '6' },
            { input: '5 2 11 13', output: '10' },
          ],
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

    it('rejects workspace/run/submit for unregistered participant, empty code, and invalid language', async () => {
      const wsUnreg = await request(app)
        .get(`/api/contests/${testContestId}/workspace`)
        .set('Authorization', `Bearer ${participantToken}`);
      expect(wsUnreg.status).to.equal(403);
      expect(wsUnreg.body.errorCode).to.equal('NOT_REGISTERED');

      await request(app)
        .post(`/api/contests/${testContestId}/register`)
        .set('Authorization', `Bearer ${participantToken}`);
      await request(app)
        .post(`/api/contests/${testContestId}/start`)
        .set('Authorization', `Bearer ${participantToken}`);

      const emptyRes = await request(app)
        .post(`/api/contests/${testContestId}/questions/${q1Id}/run`)
        .set('Authorization', `Bearer ${participantToken}`)
        .send({ language: 'python', sourceCode: '   ' });
      expect(emptyRes.status).to.equal(400);
      expect(emptyRes.body.errorCode).to.equal('EMPTY_SOURCE_CODE');

      const badLang = await request(app)
        .post(`/api/contests/${testContestId}/questions/${q1Id}/submit`)
        .set('Authorization', `Bearer ${participantToken}`)
        .send({ language: 'ruby', sourceCode: 'puts 1' });
      expect(badLang.status).to.equal(400);
      expect(badLang.body.errorCode).to.equal('INVALID_LANGUAGE');
    });

    it('loads workspace without hiddenCases and autosaves/restores draft code', async () => {
      const saveRes = await request(app)
        .put(`/api/contests/${testContestId}/questions/${q1Id}/draft`)
        .set('Authorization', `Bearer ${participantToken}`)
        .send({ language: 'cpp', sourceCode: '// saved cpp draft' });
      expect(saveRes.status).to.equal(200);
      expect(saveRes.body.data.status).to.equal('ATTEMPTED');

      const wsRes = await request(app)
        .get(`/api/contests/${testContestId}/workspace`)
        .set('Authorization', `Bearer ${participantToken}`);
      expect(wsRes.status).to.equal(200);
      expect(wsRes.body.data.questions[0].hiddenCases).to.equal(undefined);
      expect(wsRes.body.data.timing.remainingSeconds).to.be.greaterThan(0);

      const q1Prog = wsRes.body.data.participation.questionProgress.find(
        (p) => p.questionId === q1Id
      );
      expect(q1Prog.selectedLanguage).to.equal('cpp');
      expect(q1Prog.draftCode.cpp).to.equal('// saved cpp draft');
    });

    it('evaluates sample run without creating official submission', async () => {
      const runOut = await contestExecutionService.runSampleTests(
        testContestId,
        q1Id,
        participantId,
        { language: 'python', sourceCode: 'print("0 1")' },
        async () => ({ verdict: 'ACCEPTED', stdout: '0 1\n', executionTimeMs: 12, memoryKb: 1024, errorMessage: null })
      );

      expect(runOut.mode).to.equal('SAMPLE');
      expect(runOut.summary.verdict).to.equal('ACCEPTED');
      expect(runOut.summary.passedCount).to.equal(1);

      const subCount = await CodeSubmission.countDocuments({ contestId: testContestId, participantId });
      expect(subCount).to.equal(0);
    });

    it('evaluates ACCEPTED, PARTIAL, WRONG_ANSWER, COMPILATION_ERROR, RUNTIME_ERROR, TLE, and duplicate submissions', async () => {
      // Partial (1 of 2 hidden cases pass)
      let idx = 0;
      const partialRes = await contestExecutionService.submitSolution(
        testContestId,
        q1Id,
        participantId,
        { language: 'python', sourceCode: 'print("1 2")' },
        async () => {
          idx += 1;
          return {
            verdict: 'ACCEPTED',
            stdout: idx === 1 ? '1 2' : 'wrong',
            executionTimeMs: 15,
            memoryKb: 1000,
            errorMessage: null,
          };
        }
      );
      expect(partialRes.submission.verdict).to.equal('PARTIAL');
      expect(partialRes.submission.score).to.equal(50);
      expect(partialRes.submission.passedCount).to.equal(1);
      expect(partialRes.submission.totalCount).to.equal(2);
      expect(partialRes.submission.hiddenCases).to.equal(undefined);

      // Accepted (2 of 2)
      let call = 0;
      const accRes = await contestExecutionService.submitSolution(
        testContestId,
        q1Id,
        participantId,
        { language: 'python', sourceCode: 'solve()' },
        async () => {
          call += 1;
          return {
            verdict: 'ACCEPTED',
            stdout: call === 1 ? '1 2' : '0 1',
            executionTimeMs: 10,
            memoryKb: 1024,
            errorMessage: null,
          };
        }
      );
      expect(accRes.submission.verdict).to.equal('ACCEPTED');
      expect(accRes.submission.score).to.equal(100);
      expect(accRes.questionStatus).to.equal('SOLVED');
      expect(accRes.totalScore).to.equal(100);

      // Compilation Error, Runtime Error, TLE, Wrong Answer on Q2
      const ceRes = await contestExecutionService.submitSolution(
        testContestId,
        q2Id,
        participantId,
        { language: 'cpp', sourceCode: 'bad code' },
        async () => ({ verdict: 'COMPILATION_ERROR', stdout: '', executionTimeMs: 0, memoryKb: 0, errorMessage: 'syntax error' })
      );
      expect(ceRes.submission.verdict).to.equal('COMPILATION_ERROR');

      const reRes = await contestExecutionService.submitSolution(
        testContestId,
        q2Id,
        participantId,
        { language: 'python', sourceCode: '1/0' },
        async () => ({ verdict: 'RUNTIME_ERROR', stdout: '', executionTimeMs: 5, memoryKb: 500, errorMessage: 'ZeroDivisionError' })
      );
      expect(reRes.submission.verdict).to.equal('RUNTIME_ERROR');

      const tleRes = await contestExecutionService.submitSolution(
        testContestId,
        q2Id,
        participantId,
        { language: 'python', sourceCode: 'while True: pass' },
        async () => ({ verdict: 'TIME_LIMIT_EXCEEDED', stdout: '', executionTimeMs: 2000, memoryKb: 1000, errorMessage: 'Time Limit Exceeded' })
      );
      expect(tleRes.submission.verdict).to.equal('TIME_LIMIT_EXCEEDED');

      const waRes = await contestExecutionService.submitSolution(
        testContestId,
        q2Id,
        participantId,
        { language: 'python', sourceCode: 'print(999)' },
        async () => ({ verdict: 'ACCEPTED', stdout: '999', executionTimeMs: 5, memoryKb: 500, errorMessage: null })
      );
      expect(waRes.submission.verdict).to.equal('WRONG_ANSWER');

      // Submission history preserves all duplicate submissions
      const histRes = await request(app)
        .get(`/api/contests/${testContestId}/questions/${q2Id}/submissions`)
        .set('Authorization', `Bearer ${participantToken}`);
      expect(histRes.status).to.equal(200);
      expect(histRes.body.data.submissions.length).to.equal(4);
    });

    it('blocks submissions after contest deadline', async () => {
      await ContestParticipation.updateOne(
        { contestId: testContestId, participantId },
        { $set: { startedAt: new Date(Date.now() - 120 * 60 * 1000) } }
      );

      const afterDeadline = await request(app)
        .post(`/api/contests/${testContestId}/questions/${q1Id}/submit`)
        .set('Authorization', `Bearer ${participantToken}`)
        .send({ language: 'python', sourceCode: 'print(1)' });
      expect(afterDeadline.status).to.equal(403);
      expect(afterDeadline.body.errorCode).to.equal('CONTEST_DEADLINE_EXCEEDED');
    });
  });
});
