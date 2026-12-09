const User = require('../models/User');
const Commerce = require('../models/Commerce');
const Order = require('../models/Order');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { hashPassword, generateToken } = require('../utils/security');
const { sendActivationEmail } = require('../services/mailService');
const { parseListQuery, buildPage, searchRegex } = require('../utils/pagination');
const mongoose = require('mongoose');

const userBase = (u) => ({
  id: u.id,
  firstName: u.firstName,
  lastName: u.lastName,
  userName: u.userName,
  email: u.email,
  phone: u.phone,
  profileImage: u.profileImage,
  isActive: u.isActive,
  createdAt: u.createdAt,
});

const buildUserFilter = (req, role, q) => {
  const filter = { role };
  if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === 'true';
  if (q.search) {
    const rx = searchRegex(q.search);
    filter.$or = [{ firstName: rx }, { lastName: rx }, { userName: rx }, { email: rx }, { phone: rx }];
  }
  return filter;
};

const SORTABLE_USERS = ['firstName', 'lastName', 'userName', 'email', 'createdAt'];

const listByRole = (role, extend) =>
  asyncHandler(async (req, res) => {
    const q = parseListQuery(req, { sortable: SORTABLE_USERS, defaultSort: 'createdAt' });
    const filter = buildUserFilter(req, role, q);
    const [users, total] = await Promise.all([
      User.find(filter).sort({ [q.sortBy]: q.sortDirection }).skip(q.skip).limit(q.pageSize),
      User.countDocuments(filter),
    ]);
    const extra = extend ? await extend(users) : () => ({});
    res.json(buildPage(users.map((u) => ({ ...userBase(u), ...extra(u) })), total, q));
  });

const countMap = async (field, ids, extraMatch = {}) => {
  const rows = await Order.aggregate([
    { $match: { [field]: { $in: ids }, ...extraMatch } },
    { $group: { _id: `$${field}`, count: { $sum: 1 } } },
  ]);
  return new Map(rows.map((r) => [String(r._id), r.count]));
};

exports.getClients = listByRole('Client', async (users) => {
  const counts = await countMap('client', users.map((u) => u._id));
  return (u) => ({ ordersCount: counts.get(u.id) || 0 });
});

exports.getDeliveries = listByRole('Delivery', async (users) => {
  const counts = await countMap('delivery', users.map((u) => u._id), { status: 'Completed' });
  return (u) => ({ deliveredOrdersCount: counts.get(u.id) || 0, isAvailable: u.isAvailable });
});

exports.getAdmins = listByRole('Admin', async () => (u) => ({ isDefaultAdmin: u.isDefaultAdmin }));

// Commerces need data from both Commerce and User, so an aggregation with $lookup is used
exports.getCommerces = asyncHandler(async (req, res) => {
  const q = parseListQuery(req, {
    sortable: ['name', 'email', 'openingTime', 'closingTime', 'createdAt'], defaultSort: 'createdAt',
  });
  const sortField = q.sortBy === 'email' ? 'user.email' : q.sortBy;

  const match = {};
  if (req.query.isActive !== undefined) match['user.isActive'] = req.query.isActive === 'true';
  if (req.query.commerceTypeId) match.commerceType = new mongoose.Types.ObjectId(req.query.commerceTypeId);
  if (q.search) {
    const rx = searchRegex(q.search);
    match.$or = [{ name: rx }, { 'user.email': rx }, { 'user.userName': rx }, { 'user.phone': rx }];
  }

  const [result] = await Commerce.aggregate([
    { $lookup: { from: 'users', localField: 'user', foreignField: '_id', as: 'user' } },
    { $unwind: '$user' },
    { $match: match },
    {
      $facet: {
        data: [{ $sort: { [sortField]: q.sortDirection, _id: 1 } }, { $skip: q.skip }, { $limit: q.pageSize }],
        total: [{ $count: 'count' }],
      },
    },
  ]);

  const commerces = result.data;
  const counts = await countMap('commerce', commerces.map((c) => c._id));
  const data = commerces.map((c) => ({
    id: c._id,
    userId: c.user._id,
    name: c.name,
    logo: c.logo,
    ordersCount: counts.get(String(c._id)) || 0,
    phone: c.user.phone,
    openingTime: c.openingTime,
    closingTime: c.closingTime,
    email: c.user.email,
    isActive: c.user.isActive,
    commerceTypeId: c.commerceType,
  }));
  res.json(buildPage(data, result.total[0] ? result.total[0].count : 0, q));
});

exports.createAdmin = asyncHandler(async (req, res) => {
  const { firstName, lastName, userName, email, password, phone } = req.body;
  const existing = await User.findOne({
    $or: [{ userName: userName.trim().toLowerCase() }, { email: email.trim().toLowerCase() }],
  });
  if (existing) throw new ApiError(409, 'userName or email already exists');

  // Like every user, a new administrator starts inactive and must confirm the account
  // (or be activated by another admin with PATCH /api/admin/users/{id}/status)
  const { token, hash } = generateToken();
  const admin = await User.create({
    firstName, lastName, userName, email, phone,
    password: await hashPassword(password),
    role: 'Admin',
    isActive: false,
    activationToken: hash,
    activationTokenExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });
  await sendActivationEmail(admin, token);
  res.status(201).json(userBase(admin));
});

exports.updateAdmin = asyncHandler(async (req, res) => {
  const admin = await User.findOne({ _id: req.params.id, role: 'Admin' });
  if (!admin) throw new ApiError(404, 'Administrator not found');
  if (admin.isDefaultAdmin) throw new ApiError(403, 'The default administrator cannot be modified');
  if (admin.id === req.user.id) throw new ApiError(403, 'You cannot edit your own account');

  const { firstName, lastName, userName, email, phone } = req.body;
  const conflicts = [];
  if (userName) conflicts.push({ userName: userName.trim().toLowerCase() });
  if (email) conflicts.push({ email: email.trim().toLowerCase() });
  if (conflicts.length && (await User.exists({ $or: conflicts, _id: { $ne: admin._id } }))) {
    throw new ApiError(409, 'userName or email already exists');
  }

  if (firstName !== undefined) admin.firstName = firstName;
  if (lastName !== undefined) admin.lastName = lastName;
  if (userName !== undefined) admin.userName = userName;
  if (email !== undefined) admin.email = email;
  if (phone !== undefined) admin.phone = phone;
  await admin.save();
  res.json(userBase(admin));
});

exports.updateStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (user.isDefaultAdmin) throw new ApiError(403, 'The default administrator cannot be modified');
  if (user.id === req.user.id) throw new ApiError(403, 'You cannot change your own status');

  user.isActive = req.body.isActive;
  await user.save();
  res.json({ id: user.id, role: user.role, isActive: user.isActive });
});
