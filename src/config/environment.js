
const Joi = require('joi');

const envSchema = Joi.object({
  PORT: Joi.number()
    .default(3000)
    .description('Server port'),

  NODE_ENV: Joi.string()
    .valid('development', 'test', 'production')
    .default('development')
    .description('Environment type'),

  MONGODB_URI: Joi.string()
    .required()
    .uri()
    .description('MongoDB connection string'),

  JWT_SECRET: Joi.string()
    .min(32)
    .required()
    .description('JWT signing secret (min 32 chars for security)'),

  JWT_EXPIRES_IN: Joi.string()
    .default('7d')
    .description('JWT expiration time'),

  ALLOWED_ORIGINS: Joi.string()
    .default('http://localhost:3000')
    .description('CORS allowed origins (comma-separated)'),
}).unknown();

const { error, value } = envSchema.validate(process.env);

if (error) {
  throw new Error(`CRITICAL: Environment configuration error:\n${error.message}`);
}

module.exports = {
  port: value.PORT,
  env: value.NODE_ENV,
  mongoUri: value.MONGODB_URI,
  jwtSecret: value.JWT_SECRET,
  jwtExpiresIn: value.JWT_EXPIRES_IN,
  allowedOrigins: value.ALLOWED_ORIGINS.split(',').map(o => o.trim()),
};
