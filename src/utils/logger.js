const fs = require('fs');
const path = require('path');
const winston = require('winston');

const environment = process.env.NODE_ENV || 'development';
const isProduction = environment === 'production';
// const logsDirectory = path.join(process.cwd(), 'logs');

// if (!fs.existsSync(logsDirectory)) {
//   fs.mkdirSync(logsDirectory, { recursive: true });
// }

const consoleFormat = isProduction
  ? winston.format.combine(
      winston.format.timestamp(),
      winston.format.errors({ stack: true }),
      winston.format.json()
    )
  : winston.format.combine(
      winston.format.colorize(),
      winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
      winston.format.errors({ stack: true }),
      winston.format.printf(({ timestamp, level, message, stack, ...metadata }) => {
        const metadataOutput = Object.keys(metadata).length
          ? ` ${JSON.stringify(metadata)}`
          : '';

        return `${timestamp} ${level}: ${stack || message}${metadataOutput}`;
      })
    );

const fileFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

const logger = winston.createLogger({
  level: isProduction ? 'info' : 'debug',
  defaultMeta: {
    service: 'booknest-api'
  },
  transports: [
    new winston.transports.Console({
      format: consoleFormat
    }),
    // new winston.transports.File({
    //   filename: path.join(logsDirectory, 'error.log'),
    //   level: 'error',
    //   format: fileFormat
    // }),
    // new winston.transports.File({
    //   filename: path.join(logsDirectory, 'combined.log'),
    //   level: 'info',
    //   format: fileFormat
    // })
  ],
  exitOnError: false
});

logger.stream = {
  write: (message) => {
    logger.info(message.trim());
  }
};

module.exports = logger;
