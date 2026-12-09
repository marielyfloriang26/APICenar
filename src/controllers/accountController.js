const User = require('../models/User');
const Commerce = require('../models/Commerce');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { toPublicPath, removeStoredFile } = require('../middlewares/upload');

const formatCommerce = (commerce) => ({
  id: commerce.id,
  name: commerce.name,
  description: commerce.description,
  openingTime: commerce.openingTime,
  closingTime: commerce.closingTime,
  logo: commerce.logo,
  commerceType: commerce.commerceType && commerce.commerceType.name
    ? { id: commerce.commerceType.id, name: commerce.commerceType.name, icon: commerce.commerceType.icon }
    : commerce.commerceType,
});

const buildProfile = async (user) => {
  const profile = {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    userName: user.userName,
    email: user.email,
    phone: user.phone,
    profileImage: user.profileImage,
    role: user.role,
    isActive: user.isActive,
  };
  if (user.role === 'Delivery') profile.isAvailable = user.isAvailable;
  if (user.role === 'Commerce') {
    const commerce = await Commerce.findOne({ user: user._id }).populate('commerceType', 'name icon');
    profile.commerce = commerce ? formatCommerce(commerce) : null;
  }
  return profile;
};

exports.getMe = asyncHandler(async (req, res) => {
  res.json(await buildProfile(req.user));
});

exports.updateMe = asyncHandler(async (req, res) => {
  const { user } = req;
  const { role } = user;
  const newImage = toPublicPath(req.file);

  if (role === 'Client' || role === 'Delivery') {
    // A Client/Delivery can't upload a logo
    if (req.files && req.files.logo) throw new ApiError(400, 'logo is only allowed for Commerce users');
    const { firstName, lastName, phone } = req.body;
    const oldImage = user.profileImage;
    if (firstName !== undefined) user.firstName = firstName;
    if (lastName !== undefined) user.lastName = lastName;
    if (phone !== undefined) user.phone = phone;
    if (newImage) user.profileImage = newImage;
    await user.save();
    if (newImage) removeStoredFile(oldImage);
  } else if (role === 'Commerce') {
    if (req.files && req.files.profileImage) throw new ApiError(400, 'profileImage is not allowed for Commerce users, use logo');
    const { email, phone, openingTime, closingTime } = req.body;
    const commerce = await Commerce.findOne({ user: user._id });
    if (!commerce) throw new ApiError(404, 'Commerce profile not found');

    if (email !== undefined) {
      const normalized = email.trim().toLowerCase();
      const taken = await User.findOne({ email: normalized, _id: { $ne: user._id } });
      if (taken) throw new ApiError(409, 'email already exists');
      user.email = normalized;
    }
    if (phone !== undefined) user.phone = phone;
    const oldLogo = commerce.logo;
    if (openingTime !== undefined) commerce.openingTime = openingTime;
    if (closingTime !== undefined) commerce.closingTime = closingTime;
    if (newImage) commerce.logo = newImage;
    await user.save();
    await commerce.save();
    if (newImage) removeStoredFile(oldLogo);
  } else {
    throw new ApiError(403, 'Administrators cannot edit their profile through this endpoint');
  }

  res.json(await buildProfile(user));
});
