const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const Commerce = require('../models/Commerce');
const CommerceType = require('../models/CommerceType');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { hashPassword, comparePassword, generateToken, hashToken } = require('../utils/security');
const { sendActivationEmail, sendResetPasswordEmail } = require('../services/mailService');
const { toPublicPath } = require('../middlewares/upload');

const ACTIVATION_TTL_MS = 24 * 60 * 60 * 1000;
const RESET_TTL_MS = 60 * 60 * 1000;

const ensureUnique = async (userName, email) => {
  const existing = await User.findOne({
    $or: [{ userName: userName.trim().toLowerCase() }, { email: email.trim().toLowerCase() }],
  });
  if (existing) throw new ApiError(409, 'userName or email already exists');
};

// Creates an inactive user and sends the activation email
const createInactiveUser = async (data, role) => {
  const { token, hash } = generateToken();
  const user = await User.create({
    ...data,
    password: await hashPassword(data.password),
    role,
    isActive: false,
    activationToken: hash,
    activationTokenExpires: new Date(Date.now() + ACTIVATION_TTL_MS),
  });
  await sendActivationEmail(user, token);
  return user;
};

const registerWithProfileImage = (role) =>
  asyncHandler(async (req, res) => {
    const { firstName, lastName, userName, email, password, phone } = req.body;
    await ensureUnique(userName, email);
    const user = await createInactiveUser(
      { firstName, lastName, userName, email, password, phone, profileImage: toPublicPath(req.file) },
      role
    );
    res.status(201).json({
      message: 'User registered. Check your email to activate the account.',
      user: { id: user.id, userName: user.userName, email: user.email, role: user.role, isActive: user.isActive },
    });
  });

exports.registerClient = registerWithProfileImage('Client');
exports.registerDelivery = registerWithProfileImage('Delivery');

exports.registerCommerce = asyncHandler(async (req, res) => {
  const { userName, email, password, name, description, phone, openingTime, closingTime, commerceTypeId } = req.body;
  await ensureUnique(userName, email);

  const commerceType = await CommerceType.findById(commerceTypeId);
  if (!commerceType) throw new ApiError(400, 'commerceTypeId does not exist');

  const user = await createInactiveUser({ userName, email, password, phone }, 'Commerce');
  let commerce;
  try {
    commerce = await Commerce.create({
      user: user._id,
      commerceType: commerceType._id,
      name,
      description: description || '',
      openingTime,
      closingTime,
      logo: toPublicPath(req.file),
    });
  } catch (err) {
    await User.deleteOne({ _id: user._id });
    throw err;
  }

  res.status(201).json({
    message: 'Commerce registered. Check your email to activate the account.',
    user: { id: user.id, userName: user.userName, email: user.email, role: user.role, isActive: user.isActive },
    commerce: { id: commerce.id, name: commerce.name, logo: commerce.logo, commerceTypeId: commerceType.id },
  });
});

exports.login = asyncHandler(async (req, res) => {
  const identifier = req.body.userNameOrEmail.trim().toLowerCase();
  const user = await User.findOne({ $or: [{ userName: identifier }, { email: identifier }] }).select('+password');

  if (!user || !(await comparePassword(req.body.password, user.password))) {
    throw new ApiError(401, 'Invalid credentials');
  }
  if (!user.isActive) throw new ApiError(401, 'Account is inactive. Please confirm your email or contact an administrator');

  const token = jwt.sign({ sub: user.id, role: user.role }, env.jwt.secret, { expiresIn: env.jwt.expiresIn });
  const { exp } = jwt.decode(token);

  res.json({
    token,
    expiresAt: new Date(exp * 1000).toISOString(),
    user: { id: user.id, userName: user.userName, email: user.email, role: user.role },
  });
});

exports.confirmEmail = asyncHandler(async (req, res) => {
  const user = await User.findOne({ activationToken: hashToken(req.body.token) }).select('+activationTokenExpires');
  if (!user) throw new ApiError(404, 'Token not found');
  if (!user.activationTokenExpires || user.activationTokenExpires < new Date()) {
    throw new ApiError(400, 'Token is invalid or expired');
  }
  await User.updateOne(
    { _id: user._id },
    { $set: { isActive: true }, $unset: { activationToken: '', activationTokenExpires: '' } }
  );
  res.json({ message: 'Account confirmed. You can now log in.' });
});

exports.forgotPassword = asyncHandler(async (req, res) => {
  const identifier = req.body.userNameOrEmail.trim().toLowerCase();
  const user = await User.findOne({ $or: [{ userName: identifier }, { email: identifier }] });
  if (user) {
    const { token, hash } = generateToken();
    await User.updateOne(
      { _id: user._id },
      { $set: { resetToken: hash, resetTokenExpires: new Date(Date.now() + RESET_TTL_MS) } }
    );
    await sendResetPasswordEmail(user, token);
  }
  // Same response whether the user exists or not (avoids user enumeration)
  res.json({ message: 'If the account exists, a password recovery email has been sent.' });
});

exports.resetPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({
    resetToken: hashToken(req.body.token),
    resetTokenExpires: { $gt: new Date() },
  });
  if (!user) throw new ApiError(400, 'Token is invalid or expired');

  await User.updateOne(
    { _id: user._id },
    {
      $set: { password: await hashPassword(req.body.password) },
      $unset: { resetToken: '', resetTokenExpires: '' },
    }
  );
  res.json({ message: 'Password updated successfully.' });
});

