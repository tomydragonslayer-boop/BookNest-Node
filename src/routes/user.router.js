const express = require('express');
const userController = require('../controllers/user.controller');
const authenticate = require('../middlewares/auth.middleware');
const { uploadProfileImage } = require('../middlewares/upload.middleware');
const { validate, validateRequest } = require('../middlewares/validate.middleware');
const {
  changePasswordSchema,
  updateProfileSchema,
  userIdParamSchema
} = require('../validators/user.validator');

const router = express.Router();

/**
 * @swagger
 * tags:
 *   - name: Users
 *     description: Public profiles and current-user profile management
 *
 * /users/{id}:
 *   get:
 *     summary: Get public user profile
 *     description: Returns a public profile for an active user.
 *     tags: [Users]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: User profile retrieved successfully
 *       404:
 *         description: User not found
 *
 * /users/profile:
 *   patch:
 *     summary: Update own profile
 *     description: Updates the authenticated user's profile fields.
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               firstName: { type: string }
 *               lastName: { type: string }
 *               email: { type: string, format: email }
 *     responses:
 *       200:
 *         description: Profile updated successfully
 *       401:
 *         description: Missing or invalid token
 *       409:
 *         description: Email already registered
 *
 * /users/change-password:
 *   patch:
 *     summary: Change password
 *     description: Changes the authenticated user's password and clears the stored refresh token.
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [currentPassword, newPassword]
 *             properties:
 *               currentPassword: { type: string, format: password }
 *               newPassword: { type: string, format: password, example: StrongPass1! }
 *     responses:
 *       200:
 *         description: Password changed successfully
 *       401:
 *         description: Current password is incorrect or token is invalid
 *
 * /users/profile-image:
 *   post:
 *     summary: Upload profile image
 *     description: Uploads the authenticated user's profile image to Cloudinary.
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [profileImage]
 *             properties:
 *               profileImage:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Profile image uploaded successfully
 *       400:
 *         description: Upload validation failed
 *       401:
 *         description: Missing or invalid token
 */
router.patch(
  '/profile',
  authenticate,
  validate(updateProfileSchema),
  userController.updateProfile
);

router.patch(
  '/change-password',
  authenticate,
  validate(changePasswordSchema),
  userController.changePassword
);

router.post(
  '/profile-image',
  authenticate,
  uploadProfileImage,
  userController.uploadProfileImage
);

router.get(
  '/profile/activity',
  authenticate,
  userController.getCurrentUserActivity
);

router.get(
  '/:id',
  validateRequest({
    params: userIdParamSchema
  }),
  userController.getPublicUserProfile
);

module.exports = router;
