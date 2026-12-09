const Commerce = require('../models/Commerce');
const CommerceType = require('../models/CommerceType');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Favorite = require('../models/Favorite');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parseListQuery, buildPage, searchRegex } = require('../utils/pagination');

const formatCommerceCard = (commerce, favoriteIds = new Set()) => ({
  id: commerce.id,
  name: commerce.name,
  description: commerce.description,
  logo: commerce.logo,
  openingTime: commerce.openingTime,
  closingTime: commerce.closingTime,
  commerceTypeId: commerce.commerceType && commerce.commerceType._id ? commerce.commerceType.id : commerce.commerceType,
  isFavorite: favoriteIds.has(commerce.id),
});

const activeCommerceUserIds = () => User.find({ role: 'Commerce', isActive: true }).distinct('_id');

exports.activeCommerceUserIds = activeCommerceUserIds;
exports.formatCommerceCard = formatCommerceCard;

// GET /api/commerce-types (Client)
exports.getCommerceTypes = asyncHandler(async (req, res) => {
  const q = parseListQuery(req, { sortable: ['name', 'createdAt'], defaultSort: 'name', defaultDirection: 'asc' });
  const filter = { isActive: true };
  if (q.search) filter.name = searchRegex(q.search);

  const [types, total] = await Promise.all([
    CommerceType.find(filter).sort({ [q.sortBy]: q.sortDirection }).skip(q.skip).limit(q.pageSize),
    CommerceType.countDocuments(filter),
  ]);
  res.json(buildPage(types.map((t) => ({ id: t.id, name: t.name, icon: t.icon })), total, q));
});

// GET /api/commerce (Client)
exports.getCommerces = asyncHandler(async (req, res) => {
  const q = parseListQuery(req, { sortable: ['name', 'createdAt'], defaultSort: 'name', defaultDirection: 'asc' });
  const typeExists = await CommerceType.exists({ _id: req.query.commerceTypeId });
  if (!typeExists) throw new ApiError(400, 'commerceTypeId does not exist');

  const filter = { commerceType: req.query.commerceTypeId, user: { $in: await activeCommerceUserIds() } };
  if (q.search) filter.name = searchRegex(q.search);

  const [commerces, total] = await Promise.all([
    Commerce.find(filter).sort({ [q.sortBy]: q.sortDirection }).skip(q.skip).limit(q.pageSize),
    Commerce.countDocuments(filter),
  ]);

  const favorites = await Favorite.find({ client: req.user._id, commerce: { $in: commerces.map((c) => c._id) } });
  const favoriteIds = new Set(favorites.map((f) => String(f.commerce)));

  res.json(buildPage(commerces.map((c) => formatCommerceCard(c, favoriteIds)), total, q));
});

// GET /api/commerce/:commerceId/catalog (Client)
exports.getCatalog = asyncHandler(async (req, res) => {
  const commerce = await Commerce.findById(req.params.commerceId).populate('user', 'isActive');
  if (!commerce || !commerce.user || !commerce.user.isActive) throw new ApiError(404, 'Commerce not found');

  const [categories, products, favorite] = await Promise.all([
    Category.find({ commerce: commerce._id }).sort({ name: 1 }),
    Product.find({ commerce: commerce._id, isActive: true }).sort({ name: 1 }),
    Favorite.exists({ client: req.user._id, commerce: commerce._id }),
  ]);

  const catalog = categories
    .map((category) => ({
      id: category.id,
      name: category.name,
      description: category.description,
      products: products
        .filter((p) => String(p.category) === category.id)
        .map((p) => ({ id: p.id, name: p.name, description: p.description, price: p.price, image: p.image })),
    }))
    .filter((category) => category.products.length > 0);

  res.json({
    commerce: { ...formatCommerceCard(commerce, new Set(favorite ? [commerce.id] : [])) },
    categories: catalog,
  });
});
