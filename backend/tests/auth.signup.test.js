const { expect } = require('chai');
const request = require('supertest');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_key';

const app = require('../src/app');
const env = require('../src/config/env');
const authService = require('../src/services/authService');
const Participant = require('../src/models/Participant');
const ROLES = require('../src/constants/roles');
const { PARTICIPANT_STATUS } = require('../src/constants/status');

describe('Auth Signup & Database Readiness Tests', () => {
  const originalSignupFlag = env.ENABLE_PARTICIPANT_SIGNUP;

  afterEach(() => {
    env.ENABLE_PARTICIPANT_SIGNUP = originalSignupFlag;
  });

  describe('Health & Database Readiness', () => {
    it('GET /api/health reports accurate disconnected database state', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).to.equal(200);
      expect(res.body.success).to.equal(true);
      expect(res.body.data.database).to.equal('disconnected');
      expect(res.body.data.databaseConnected).to.equal(false);
    });
  });

  describe('POST /api/auth/signup - Validation & Feature Flag', () => {
    it('rejects missing name with 400 MISSING_NAME', async () => {
      const res = await request(app)
        .post('/api/auth/signup')
        .send({ email: 'student@college.edu', password: 'Password123' });

      expect(res.status).to.equal(400);
      expect(res.body.success).to.equal(false);
      expect(res.body.errorCode).to.equal('MISSING_NAME');
    });

    it('rejects invalid email format with 400 INVALID_EMAIL_FORMAT', async () => {
      const res = await request(app)
        .post('/api/auth/signup')
        .send({ name: 'Test Student', email: 'not-an-email', password: 'Password123' });

      expect(res.status).to.equal(400);
      expect(res.body.errorCode).to.equal('INVALID_EMAIL_FORMAT');
    });

    it('rejects short password with 400 PASSWORD_TOO_SHORT', async () => {
      const res = await request(app)
        .post('/api/auth/signup')
        .send({ name: 'Test Student', email: 'student@college.edu', password: 'short' });

      expect(res.status).to.equal(400);
      expect(res.body.errorCode).to.equal('PASSWORD_TOO_SHORT');
    });

    it('defaults to disabled and returns 403 SIGNUP_DISABLED', async () => {
      env.ENABLE_PARTICIPANT_SIGNUP = false;
      const res = await request(app)
        .post('/api/auth/signup')
        .send({ name: 'Test Student', email: 'student@college.edu', password: 'Password123' });

      expect(res.status).to.equal(403);
      expect(res.body.success).to.equal(false);
      expect(res.body.errorCode).to.equal('SIGNUP_DISABLED');
    });

    it('returns 503 DATABASE_UNAVAILABLE when enabled but database is disconnected', async () => {
      env.ENABLE_PARTICIPANT_SIGNUP = true;
      const res = await request(app)
        .post('/api/auth/signup')
        .send({ name: 'Test Student', email: 'student@college.edu', password: 'Password123' });

      expect(res.status).to.equal(503);
      expect(res.body.success).to.equal(false);
      expect(res.body.errorCode).to.equal('DATABASE_UNAVAILABLE');
    });
  });

  describe('POST /api/auth/login & /api/auth/admin/login - Database Guard', () => {
    it('participant login returns 503 DATABASE_UNAVAILABLE when DB is disconnected', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'student@college.edu', password: 'Password123' });

      expect(res.status).to.equal(503);
      expect(res.body.errorCode).to.equal('DATABASE_UNAVAILABLE');
    });

    it('admin login returns 503 DATABASE_UNAVAILABLE when DB is disconnected', async () => {
      const res = await request(app)
        .post('/api/auth/admin/login')
        .send({ email: 'admin@college.edu', password: 'AdminPassword123' });

      expect(res.status).to.equal(503);
      expect(res.body.errorCode).to.equal('DATABASE_UNAVAILABLE');
    });
  });

  describe('authService.signupParticipant - Account Creation Logic (Stubbed DB)', () => {
    const origReadyStateDescriptor = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
    const origFindOne = Participant.findOne;
    const origCreate = Participant.create;

    beforeEach(() => {
      env.ENABLE_PARTICIPANT_SIGNUP = true;
      Object.defineProperty(mongoose.connection, 'readyState', {
        configurable: true,
        get: () => 1,
      });
    });

    afterEach(() => {
      if (origReadyStateDescriptor) {
        Object.defineProperty(mongoose.connection, 'readyState', origReadyStateDescriptor);
      } else {
        delete mongoose.connection.readyState;
      }
      Participant.findOne = origFindOne;
      Participant.create = origCreate;
    });

    it('hashes password, creates ACTIVE participant, issues PARTICIPANT JWT, and hides passwordHash', async () => {
      let createdPayload = null;
      Participant.findOne = async () => null;
      Participant.create = async (payload) => {
        createdPayload = payload;
        return {
          _id: new mongoose.Types.ObjectId(),
          name: payload.name,
          email: payload.email,
          status: payload.status,
          passwordHash: payload.passwordHash,
        };
      };

      const result = await authService.signupParticipant({
        name: 'Neha Student',
        email: 'Neha@College.EDU',
        password: 'StrongPassword123',
      });

      expect(createdPayload.email).to.equal('neha@college.edu');
      expect(createdPayload.status).to.equal(PARTICIPANT_STATUS.ACTIVE);
      expect(createdPayload.passwordHash).to.be.a('string');
      expect(createdPayload.passwordHash).to.not.equal('StrongPassword123');
      expect(await bcrypt.compare('StrongPassword123', createdPayload.passwordHash)).to.equal(true);

      expect(result.user.role).to.equal(ROLES.PARTICIPANT);
      expect(result.user.passwordHash).to.equal(undefined);
      expect(result.token).to.be.a('string');

      const decoded = authService.verifyToken(result.token);
      expect(decoded.role).to.equal(ROLES.PARTICIPANT);
    });

    it('rejects duplicate email with 409 DUPLICATE_EMAIL', async () => {
      Participant.findOne = async () => ({ _id: 'existing-id', email: 'dup@college.edu' });

      let caught = null;
      try {
        await authService.signupParticipant({
          name: 'Dup User',
          email: 'dup@college.edu',
          password: 'StrongPassword123',
        });
      } catch (err) {
        caught = err;
      }

      expect(caught).to.not.equal(null);
      expect(caught.statusCode).to.equal(409);
      expect(caught.errorCode).to.equal('DUPLICATE_EMAIL');
    });
  });
});
