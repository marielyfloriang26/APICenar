const CommerceType = require('../models/CommerceType');
const Commerce = require('../models/Commerce');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Favorite = require('../models/Favorite');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parseListQuery, buildPage, searchRegex } = require('../utils/pagination');
const { toPublicPath, removeStoredFile } = require('../middlewares/upload');

const format = (t) => ({ id: t.id, name: t.name, icon: t.icon, isActive: t.isActive, createdAt: t.createdAt, updatedAt: t.updatedAt });

const ensureNameAvailable = async (name, excludeId) => {
  const filter = { name: new RegExp(`^${searchRegex(name).source}$`, 'i') };
  if (excludeId) filter._id = { $ne: excludeId };
  if (await CommerceType.exists(filter)) throw new ApiError(400, 'A commerce type with that name already exists');
};

exports.getCommerceTypes = asyncHandler(async (req, res) => {
  const q = parseListQuery(req, { sortable: ['name', 'createdAt'], defaultSort: 'name', defaultDirection: 'asc' });
  const filter = q.search ? { name: searchRegex(q.search) } : {};
  const [types, total] = await Promise.all([
    CommerceType.find(filter).sort({ [q.sortBy]: q.sortDirection }).skip(q.skip).limit(q.pageSize),
    CommerceType.countDocuments(filter),
  ]);
  res.json(buildPage(types.map(format), total, q));
});

exports.getCommerceTypeById = asyncHandler(async (req, res) => {
  const type = await CommerceType.findById(req.params.id);
  if (!type) throw new ApiError(404, 'Commerce type not found');
  res.json(format(type));
});

exports.createCommerceType = asyncHandler(async (req, res) => {
  await ensureNameAvailable(req.body.name);
  const type = await CommerceType.create({ name: req.body.name, icon: toPublicPath(req.file) });
  res.status(201).json(format(type));
});

exports.updateCommerceType = asyncHandler(async (req, res) => {
  const type = await CommerceType.findById(req.params.id);
  if (!type) throw new ApiError(404, 'Commerce type not found');

  if (req.body.name !== undefined) {
    await ensureNameAvailable(req.body.name, type._id);
    type.name = req.body.name;
  }
  const oldIcon = type.icon;
  if (req.file) type.icon = toPublicPath(req.file);
  await type.save();
  if (req.file) removeStoredFile(oldIcon);
  res.json(format(type));
});

// Hard delete in cascade: commerces, their users, categories, products, orders and favorites
exports.deleteCommerceType = asyncHandler(async (req, res) => {
  const type = await CommerceType.findById(req.params.id);
  if (!type) throw new ApiError(404, 'Commerce type not found');

  const commerces = await Commerce.find({ commerceType: type._id });
  const commerceIds = commerces.map((c) => c._id);

  if (commerceIds.length) {
    const products = await Product.find({ commerce: { $in: commerceIds } }, 'image');

    // Delivery users with an InProgress order of these commerces become available again
    const busyDeliveries = await Order.find({ commerce: { $in: commerceIds }, status: 'InProgress' }).distinct('delivery');
    if (busyDeliveries.length) await User.updateMany({ _id: { $in: busyDeliveries } }, { $set: { isAvailable: true } });

    await Promise.all([
      Order.deleteMany({ commerce: { $in: commerceIds } }),
      Favorite.deleteMany({ commerce: { $in: commerceIds } }),
      Product.deleteMany({ commerce: { $in: commerceIds } }),
      Category.deleteMany({ commerce: { $in: commerceIds } }),
    ]);
    const owners = await User.find({ _id: { $in: commerces.map((c) => c.user) } }, 'profileImage');
    await Commerce.deleteMany({ _id: { $in: commerceIds } });
    await User.deleteMany({ _id: { $in: owners.map((u) => u._id) } });

    products.forEach((p) => removeStoredFile(p.image));
    commerces.forEach((c) => removeStoredFile(c.logo));
    owners.forEach((u) => removeStoredFile(u.profileImage));
  }

  await type.deleteOne();
  removeStoredFile(type.icon);
  res.status(204).send();
});
