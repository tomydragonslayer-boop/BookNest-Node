require("node:dns/promises").setServers(["1.1.1.1", "8.8.8.8"]);

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const morgan = require('morgan');
const swaggerUi = require('swagger-ui-express');
const AppError = require('./src/utils/AppError');
const logger = require('./src/utils/logger');
const swaggerSpec = require('./src/config/swagger');
const apiRouter = require('./src/routes');
const { sendSuccess } = require('./src/utils/responseFormatter');
const errorMiddleware = require('./src/middlewares/error.middleware');

const app = express();

const isProduction = process.env.NODE_ENV === 'production';
const trustProxy = process.env.TRUST_PROXY ? Number(process.env.TRUST_PROXY) : 1;
const clientOrigins = (process.env.CLIENT_URL || 'http://localhost:5173,http://localhost:3000')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
const rateLimitWindowMs = Number(process.env.RATE_LIMIT_WINDOW_MS) || 900000;
const rateLimitMaxRequests = Number(process.env.RATE_LIMIT_MAX_REQUESTS) || 100;
const authRateLimitMax = Number(process.env.AUTH_RATE_LIMIT_MAX) || 20;

const globalLimiter = rateLimit({
  windowMs: rateLimitWindowMs,
  max: rateLimitMaxRequests,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: {
    success: false,
    message: 'Too many requests, please try again later',
    errors: []
  }
});

const authLimiter = rateLimit({
  windowMs: rateLimitWindowMs,
  max: authRateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: {
    success: false,
    message: 'Too many authentication attempts, please try again later',
    errors: []
  }
});

app.disable('x-powered-by');
app.set('trust proxy', trustProxy);

app.use(helmet());
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || clientOrigins.includes(origin)) {
      callback(null, true);
      return;
    }

    callback(new AppError('CORS policy does not allow this origin', 403));
  },
  credentials: true
}));
app.use(globalLimiter);
app.use(['/api/v1/auth/login', '/api/v1/auth/register'], authLimiter);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(mongoSanitize());
app.use(morgan(isProduction ? 'combined' : 'dev', { stream: logger.stream }));

app.get('/', (req, res) => {
  return sendSuccess(res, 200, 'BookNest API is running', {
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development'
  });
});

app.get('/api/v1/health', (req, res) => {
  return sendSuccess(res, 200, 'API health check successful', {
    status: 'ok',
    uptime: process.uptime()
  });
});

app.use('/api/v1/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use('/api/v1', apiRouter);

app.use((req, res, next) => {
  next(new AppError(`Route not found: ${req.originalUrl}`, 404));
});

app.use(errorMiddleware);

module.exports = app;
