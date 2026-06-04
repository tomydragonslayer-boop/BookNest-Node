const cloudinary = require('cloudinary').v2;
const AppError = require('../utils/AppError');

let isConfigured = false;

const configureCloudinary = () => {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;

  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    throw new AppError('Cloudinary credentials are not configured', 500);
  }

  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true
  });

  isConfigured = true;

  return cloudinary;
};

const getCloudinaryClient = () => {
  if (!isConfigured) {
    return configureCloudinary();
  }

  return cloudinary;
};

module.exports = {
  configureCloudinary,
  getCloudinaryClient
};
