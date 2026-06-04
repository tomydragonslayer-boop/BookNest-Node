const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../app');
const User = require('../src/models/user.model');
const { signAccessToken } = require('../src/utils/jwt');

const validUserPayload = {
  firstName: 'Ada',
  lastName: 'Lovelace',
  email: 'ada@example.com',
  password: 'StrongPass1!'
};

describe('Auth API', () => {
  describe('POST /api/v1/auth/register', () => {
    it('registers a user successfully', async () => {
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(validUserPayload);

      expect(response.statusCode).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user.email).toBe(validUserPayload.email);
      expect(response.body.data.user.password).toBeUndefined();
      expect(response.body.data.accessToken).toBeDefined();
      expect(response.body.data.refreshToken).toBeDefined();
    });

    it('rejects duplicate email registration', async () => {
      await request(app)
        .post('/api/v1/auth/register')
        .send(validUserPayload);

      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(validUserPayload);

      expect(response.statusCode).toBe(409);
      expect(response.body.success).toBe(false);
    });

    it('rejects invalid password', async () => {
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send({
          ...validUserPayload,
          password: 'weak'
        });

      expect(response.statusCode).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('rejects missing required fields', async () => {
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'missing@example.com'
        });

      expect(response.statusCode).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.errors.length).toBeGreaterThan(0);
    });
  });

  describe('POST /api/v1/auth/login', () => {
    it('logs in successfully', async () => {
      await User.create(validUserPayload);

      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: validUserPayload.email,
          password: validUserPayload.password
        });

      expect(response.statusCode).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user.email).toBe(validUserPayload.email);
      expect(response.body.data.accessToken).toBeDefined();
      expect(response.body.data.refreshToken).toBeDefined();
    });

    it('rejects wrong password', async () => {
      await User.create(validUserPayload);

      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: validUserPayload.email,
          password: 'WrongPass1!'
        });

      expect(response.statusCode).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('rejects non-existent email', async () => {
      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'nobody@example.com',
          password: 'StrongPass1!'
        });

      expect(response.statusCode).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/v1/auth/me', () => {
    it('returns current user with a valid token', async () => {
      const user = await User.create(validUserPayload);
      const token = signAccessToken({
        id: user._id.toString(),
        role: user.role
      });

      const response = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(response.statusCode).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.email).toBe(validUserPayload.email);
      expect(response.body.data.password).toBeUndefined();
    });

    it('rejects request without token', async () => {
      const response = await request(app)
        .get('/api/v1/auth/me');

      expect(response.statusCode).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('rejects expired token', async () => {
      const user = await User.create(validUserPayload);
      const expiredToken = jwt.sign(
        {
          id: user._id.toString(),
          role: user.role
        },
        process.env.JWT_SECRET,
        {
          expiresIn: '-1s'
        }
      );

      const response = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${expiredToken}`);

      expect(response.statusCode).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Token has expired');
    });
  });
});
