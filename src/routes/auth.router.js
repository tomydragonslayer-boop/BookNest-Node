const express = require('express');
const authController = require('../controllers/auth.controller');
const authenticate = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validate.middleware');
const {
  registerSchema,
  loginSchema,
  logoutSchema,
  refreshTokenSchema
} = require('../validators/auth.validator');

const router = express.Router();

/**
 * @swagger
 * tags:
 *   - name: Auth
 *     description: Authentication and token management
 *
 * /auth/register:
 *   post:
 *     summary: Register a new user
 *     description: Creates a user account and returns access and refresh tokens.
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [firstName, lastName, email, password]
 *             properties:
 *               firstName: { type: string, example: Ada }
 *               lastName: { type: string, example: Lovelace }
 *               email: { type: string, format: email, example: ada@example.com }
 *               password: { type: string, format: password, example: StrongPass1! }
 *     responses:
 *       201:
 *         description: User registered successfully
 *       400:
 *         description: Validation failed
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ErrorResponse' }
 *       409:
 *         description: Email already registered
 *
 * /auth/login:
 *   post:
 *     summary: Log in a user
 *     description: Authenticates credentials and returns access and refresh tokens.
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string, format: email, example: ada@example.com }
 *               password: { type: string, format: password, example: StrongPass1! }
 *     responses:
 *       200:
 *         description: Login successful
 *       400:
 *         description: Validation failed
 *       401:
 *         description: Invalid email or password
 *
 * /auth/logout:
 *   post:
 *     summary: Log out current user
 *     description: Clears the stored refresh token for the authenticated user.
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               refreshToken: { type: string }
 *     responses:
 *       200:
 *         description: Logout successful
 *       401:
 *         description: Missing or invalid token
 *
 * /auth/me:
 *   get:
 *     summary: Get current user
 *     description: Returns the authenticated user's profile.
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Current user retrieved successfully
 *       401:
 *         description: Missing or invalid token
 *
 * /auth/refresh-token:
 *   post:
 *     summary: Refresh access token
 *     description: Rotates a valid refresh token and returns a new token pair.
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [refreshToken]
 *             properties:
 *               refreshToken: { type: string }
 *     responses:
 *       200:
 *         description: Token refreshed successfully
 *       400:
 *         description: Validation failed
 *       401:
 *         description: Invalid refresh token
 */
router.post('/register', validate(registerSchema), authController.register);
router.post('/login', validate(loginSchema), authController.login);
router.post('/logout', authenticate, validate(logoutSchema), authController.logout);
router.get('/me', authenticate, authController.getMe);
router.post('/refresh-token', validate(refreshTokenSchema), authController.refreshToken);

module.exports = router;
