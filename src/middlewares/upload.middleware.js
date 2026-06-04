const { Readable } = require('stream');
const multer = require('multer');
const AppError = require('../utils/AppError');
const { getCloudinaryClient } = require('../config/cloudinary');
const logger = require('../utils/logger');

const megabytes = (value) => value * 1024 * 1024;

const BOOK_FILE_MAX_SIZE = megabytes(50);
const COVER_IMAGE_MAX_SIZE = megabytes(5);
const PROFILE_IMAGE_MAX_SIZE = megabytes(2);

const BOOK_FILE_MIME_TYPES = ['application/pdf', 'application/epub+zip'];
const IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const storage = multer.memoryStorage();

const getBookFileType = (mimetype) => {
  if (mimetype === 'application/pdf') {
    return 'pdf';
  }

  if (mimetype === 'application/epub+zip') {
    return 'epub';
  }

  return null;
};

const rejectFile = (callback, message) => {
  callback(new AppError(message, 400), false);
};

const bookAssetsFileFilter = (req, file, callback) => {
  if (file.fieldname === 'bookFile') {
    if (!BOOK_FILE_MIME_TYPES.includes(file.mimetype)) {
      rejectFile(callback, 'Only PDF and EPUB book files are allowed');
      return;
    }

    callback(null, true);
    return;
  }

  if (file.fieldname === 'coverImage') {
    if (!IMAGE_MIME_TYPES.includes(file.mimetype)) {
      rejectFile(callback, 'Only JPEG, PNG, and WEBP cover images are allowed');
      return;
    }

    callback(null, true);
    return;
  }

  rejectFile(callback, `Unexpected upload field: ${file.fieldname}`);
};

const profileImageFileFilter = (req, file, callback) => {
  if (!IMAGE_MIME_TYPES.includes(file.mimetype)) {
    rejectFile(callback, 'Only JPEG, PNG, and WEBP profile images are allowed');
    return;
  }

  callback(null, true);
};

const uploadBookAssets = multer({
  storage,
  limits: {
    fileSize: BOOK_FILE_MAX_SIZE,
    files: 2
  },
  fileFilter: bookAssetsFileFilter
}).fields([
  { name: 'bookFile', maxCount: 1 },
  { name: 'coverImage', maxCount: 1 }
]);

const uploadProfileImage = multer({
  storage,
  limits: {
    fileSize: PROFILE_IMAGE_MAX_SIZE,
    files: 1
  },
  fileFilter: profileImageFileFilter
}).single('profileImage');

const validateFileSize = (file, maxSize, label) => {
  if (file && file.size > maxSize) {
    throw new AppError(`${label} must be ${Math.floor(maxSize / 1024 / 1024)}MB or smaller`, 400);
  }
};

const validateBookUploadSizes = (req, res, next) => {
  try {
    const bookFile = req.files?.bookFile?.[0];
    const coverImage = req.files?.coverImage?.[0];

    validateFileSize(bookFile, BOOK_FILE_MAX_SIZE, 'Book file');
    validateFileSize(coverImage, COVER_IMAGE_MAX_SIZE, 'Cover image');

    next();
  } catch (error) {
    next(error);
  }
};

const normalizeCloudinaryResponse = (result) => ({
  url: result.secure_url,
  publicId: result.public_id,
  resourceType: result.resource_type,
  format: result.format,
  bytes: result.bytes
});

const uploadBufferToCloudinary = async (file, options) => {
  const cloudinary = getCloudinaryClient();

  logger.info('File upload started', {
    originalName: file.originalname,
    mimetype: file.mimetype,
    resourceType: options.resource_type
  });

  const result = await new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      options,
      (error, uploadResult) => {
        // Cloudinary exposes upload_stream as a callback API; this wrapper keeps callers async/await-only.
        if (error) {
          reject(error);
          return;
        }

        resolve(uploadResult);
      }
    );

    Readable.from(file.buffer).pipe(uploadStream);
  });

  logger.info('File upload completed', {
    originalName: file.originalname,
    publicId: result.public_id,
    resourceType: result.resource_type
  });

  return normalizeCloudinaryResponse(result);
};

const uploadBookFileToCloudinary = async (file) => {
  const uploadResult = await uploadBufferToCloudinary(file, {
    folder: 'booknest/books/files',
    resource_type: 'raw',
    use_filename: true,
    unique_filename: true
  });

  return uploadResult;
};

const uploadCoverImageToCloudinary = async (file) => {
  const uploadResult = await uploadBufferToCloudinary(file, {
    folder: 'booknest/books/covers',
    resource_type: 'image',
    use_filename: true,
    unique_filename: true,
    transformation: [
      {
        width: 1200,
        height: 1800,
        crop: 'limit',
        quality: 'auto',
        fetch_format: 'auto'
      }
    ]
  });

  return uploadResult;
};

const uploadProfileImageToCloudinary = async (file) => {
  const uploadResult = await uploadBufferToCloudinary(file, {
    folder: 'booknest/users/profile-images',
    resource_type: 'image',
    use_filename: true,
    unique_filename: true,
    transformation: [
      {
        width: 600,
        height: 600,
        crop: 'fill',
        gravity: 'face',
        quality: 'auto',
        fetch_format: 'auto'
      }
    ]
  });

  return uploadResult;
};

module.exports = {
  BOOK_FILE_MAX_SIZE,
  COVER_IMAGE_MAX_SIZE,
  PROFILE_IMAGE_MAX_SIZE,
  BOOK_FILE_MIME_TYPES,
  IMAGE_MIME_TYPES,
  getBookFileType,
  uploadBookAssets,
  uploadProfileImage,
  validateBookUploadSizes,
  uploadBookFileToCloudinary,
  uploadCoverImageToCloudinary,
  uploadProfileImageToCloudinary
};
