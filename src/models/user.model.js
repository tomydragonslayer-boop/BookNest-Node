const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

const getSaltRounds = () => {
  const configuredRounds = Number.parseInt(process.env.BCRYPT_SALT_ROUNDS, 10);

  if (Number.isNaN(configuredRounds) || configuredRounds < 10) {
    return 12;
  }

  return configuredRounds;
};

const hashRefreshToken = (refreshToken) => {
  return crypto.createHash('sha256').update(refreshToken).digest('hex');
};

const userSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: [true, 'First name is required'],
      trim: true,
      minlength: [2, 'First name must be at least 2 characters long'],
      maxlength: [50, 'First name must be at most 50 characters long']
    },
    lastName: {
      type: String,
      required: [true, 'Last name is required'],
      trim: true,
      minlength: [2, 'Last name must be at least 2 characters long'],
      maxlength: [50, 'Last name must be at most 50 characters long']
    },
    // Unique email index enforces account uniqueness and accelerates login lookups.
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      index: true,
      lowercase: true,
      trim: true
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters long'],
      select: false
    },
    role: {
      type: String,
      enum: ['user', 'admin', 'superadmin'],
      default: 'user'
    },
    profileImage: {
      type: String,
      default: null
    },
    isActive: {
      type: Boolean,
      default: true
    },
    refreshTokenHash: {
      type: String,
      select: false,
      default: null
    },
    refreshTokenExpiresAt: {
      type: Date,
      select: false,
      default: null
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.password;
        delete ret.refreshTokenHash;
        delete ret.refreshTokenExpiresAt;
        return ret;
      }
    },
    toObject: {
      transform(doc, ret) {
        delete ret.password;
        delete ret.refreshTokenHash;
        delete ret.refreshTokenExpiresAt;
        return ret;
      }
    }
  }
);

userSchema.pre('save', async function hashPasswordBeforeSave() {
  if (!this.isModified('password')) {
    return;
  }

  const salt = await bcrypt.genSalt(getSaltRounds());
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  const isMatch = await bcrypt.compare(candidatePassword, this.password);

  return isMatch;
};

userSchema.methods.setRefreshToken = function setRefreshToken(refreshToken, expiresAt) {
  this.refreshTokenHash = hashRefreshToken(refreshToken);
  this.refreshTokenExpiresAt = expiresAt;
};

userSchema.methods.clearRefreshToken = function clearRefreshToken() {
  this.refreshTokenHash = null;
  this.refreshTokenExpiresAt = null;
};

userSchema.methods.compareRefreshToken = function compareRefreshToken(refreshToken) {
  if (!this.refreshTokenHash) {
    return false;
  }

  return this.refreshTokenHash === hashRefreshToken(refreshToken);
};

userSchema.statics.hashRefreshToken = hashRefreshToken;

// Partial unique index enforces the single-superadmin rule without affecting normal users/admins.
userSchema.index({ role: 1 }, { unique: true, partialFilterExpression: { role: 'superadmin' } });

const User = mongoose.model('User', userSchema);

module.exports = User;
