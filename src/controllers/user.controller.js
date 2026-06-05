const Book = require('../models/book.model');
const ReadingProgress = require('../models/readingProgress.model');
const User = require('../models/user.model');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/responseFormatter');
const { uploadProfileImageToCloudinary } = require('../middlewares/upload.middleware');

const publicUserSelect = 'firstName lastName email role profileImage isActive createdAt updatedAt';
const privateUserSelect = '-password -refreshTokenHash -refreshTokenExpiresAt';
const profileBookSelect = 'title author coverImage isPublished createdAt updatedAt';

const getPublicUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findOne({
    _id: req.params.id,
    isActive: true
  })
    .select(publicUserSelect)
    .lean();

  if (!user) {
    throw new AppError('User not found', 404);
  }

  return sendSuccess(res, 200, 'User profile retrieved successfully', user);
});

const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  if (!user || !user.isActive) {
    throw new AppError('User not found', 404);
  }

  if (req.body.email && req.body.email !== user.email) {
    const existingUser = await User.findOne({ email: req.body.email })
      .select('_id')
      .lean();

    if (existingUser) {
      throw new AppError('Email is already registered', 409);
    }
  }

  const allowedFields = ['firstName', 'lastName', 'email'];

  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(req.body, field)) {
      user[field] = req.body[field];
    }
  }

  await user.save();

  const updatedUser = await User.findById(user._id)
    .select(privateUserSelect)
    .lean();

  return sendSuccess(res, 200, 'Profile updated successfully', updatedUser);
});

const changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id)
    .select('+password');

  if (!user || !user.isActive) {
    throw new AppError('User not found', 404);
  }

  const currentPasswordIsValid = await user.comparePassword(req.body.currentPassword);

  if (!currentPasswordIsValid) {
    throw new AppError('Current password is incorrect', 401);
  }

  user.password = req.body.newPassword;
  user.clearRefreshToken();
  await user.save();

  return sendSuccess(res, 200, 'Password changed successfully');
});

const uploadProfileImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('Profile image is required', 400);
  }

  const uploadResult = await uploadProfileImageToCloudinary(req.file);

  const user = await User.findByIdAndUpdate(
    req.user._id,
    {
      profileImage: uploadResult.url
    },
    {
      new: true,
      runValidators: true
    }
  )
    .select(privateUserSelect)
    .lean();

  if (!user) {
    throw new AppError('User not found', 404);
  }

  return sendSuccess(res, 200, 'Profile image uploaded successfully', user);
});

const getCurrentUserActivity = asyncHandler(async (req, res) => {
  const [uploads, booksRead] = await Promise.all([
    Book.find({ uploadedBy: req.user._id })
      .select(profileBookSelect)
      .sort({ createdAt: -1 })
      .lean(),
    ReadingProgress.countDocuments({
      user: req.user._id,
      progressPercent: 100
    })
  ]);

  return sendSuccess(res, 200, 'Profile activity retrieved successfully', {
    uploads,
    stats: {
      uploads: uploads.length,
      booksRead
    }
  });
});

module.exports = {
  getPublicUserProfile,
  updateProfile,
  changePassword,
  uploadProfileImage,
  getCurrentUserActivity
};
