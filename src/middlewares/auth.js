const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const Commerce = require('../models/Commerce');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// Verifies the Bearer token. Missing/invalid/expired token or inactive user -> 401
const authenticate = asyncHandler(async (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new ApiError(401, 'Authentication required');

  let payload;
  try {
    payload = jwt.verify(token, env.jwt.secret);
  } catch (err) {
    throw new ApiError(401, 'Invalid or expired token');
  }

  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) throw new ApiError(401, 'Invalid token or inactive account');
  req.user = user;
  next();
});

// Role based access. Authenticated user with another role -> 403
const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(new ApiError(403, 'You do not have permission to access this resource'));
  }
  next();
};

// Loads the Commerce profile of the authenticated Commerce user into req.commerce
const attachCommerce = asyncHandler(async (req, res, next) => {
  const commerce = await Commerce.findOne({ user: req.user._id });
  if (!commerce) throw new ApiError(403, 'Commerce profile not found for this user');
  req.commerce = commerce;
  next();
});

module.exports = { authenticate, authorize, attachCommerce };
