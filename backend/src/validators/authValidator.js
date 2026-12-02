const AppError = require('../utils/appError');

const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

const validateLoginInput = (req, res, next) => {
  const { email, password } = req.body || {};

  if (!email || typeof email !== 'string' || !email.trim()) {
    return next(new AppError('College email is required.', 400, 'MISSING_EMAIL'));
  }

  const normalizedEmail = email.trim().toLowerCase();

  if (!isValidEmail(normalizedEmail)) {
    return next(new AppError('Please provide a valid email address format.', 400, 'INVALID_EMAIL_FORMAT'));
  }

  if (!password || typeof password !== 'string' || !password.trim()) {
    return next(new AppError('Password is required.', 400, 'MISSING_PASSWORD'));
  }

  req.body.email = normalizedEmail;
  req.body.password = password.trim();
  next();
};

const validateSignupInput = (req, res, next) => {
  const { name, email, password } = req.body || {};

  if (!name || typeof name !== 'string' || !name.trim()) {
    return next(new AppError('Full name is required.', 400, 'MISSING_NAME'));
  }

  const normalizedName = name.trim();
  if (normalizedName.length < 2 || normalizedName.length > 100) {
    return next(new AppError('Name must be between 2 and 100 characters.', 400, 'INVALID_NAME_LENGTH'));
  }

  if (!email || typeof email !== 'string' || !email.trim()) {
    return next(new AppError('College email is required.', 400, 'MISSING_EMAIL'));
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!isValidEmail(normalizedEmail)) {
    return next(new AppError('Please provide a valid email address format.', 400, 'INVALID_EMAIL_FORMAT'));
  }

  if (!password || typeof password !== 'string' || !password.trim()) {
    return next(new AppError('Password is required.', 400, 'MISSING_PASSWORD'));
  }

  const normalizedPassword = password.trim();
  if (normalizedPassword.length < 8) {
    return next(new AppError('Password must be at least 8 characters long.', 400, 'PASSWORD_TOO_SHORT'));
  }

  req.body.name = normalizedName;
  req.body.email = normalizedEmail;
  req.body.password = normalizedPassword;
  next();
};

module.exports = {
  validateLoginInput,
  validateSignupInput,
};
