const Favorite = require('../models/Favorite');
const Commerce = require('../models/Commerce');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parseListQuery, buildPage } = require('../utils/pagination');

exports.getMyFavorites = asyncHandler(async (req, res) => {
  const q = parseListQuery(req, { sortable: ['name', 'createdAt'], defaultSort: 'createdAt' });
  const filter = { client: req.user._id };
  const favorites = await Favorite.find(filter).populate('commerce');

  // Search / sort in memory (a client has few favorites)
  let items = favorites.filter((f) => f.commerce);
  if (q.search) items = items.filter((f) => f.commerce.name.toLowerCase().includes(q.search.toLowerCase()));
  items.sort((a, b) => {
    const av = q.sortBy === 'name' ? a.commerce.name.toLowerCase() : a.createdAt;
    const bv = q.sortBy === 'name' ? b.commerce.name.toLowerCase() : b.createdAt;
    return (av > bv ? 1 : av < bv ? -1 : 0) * q.sortDirection;
  });

  const page = items.slice(q.skip, q.skip + q.pageSize).map((f) => ({
    id: f.commerce.id,
    name: f.commerce.name,
    description: f.commerce.description,
    logo: f.commerce.logo,
    openingTime: f.commerce.openingTime,
    closingTime: f.commerce.closingTime,
    commerceTypeId: f.commerce.commerceType,
    addedAt: f.createdAt,
  }));
  res.json(buildPage(page, items.length, q));
});

exports.addFavorite = asyncHandler(async (req, res) => {
  const commerce = await Commerce.findById(req.body.commerceId);
  const owner = commerce && (await User.findById(commerce.user));
  if (!commerce || !owner || !owner.isActive) throw new ApiError(404, 'Commerce not found or inactive');

  const exists = await Favorite.exists({ client: req.user._id, commerce: commerce._id });
  if (exists) throw new ApiError(409, 'The commerce is already in your favorites');

  const favorite = await Favorite.create({ client: req.user._id, commerce: commerce._id });
  res.status(201).json({ id: favorite.id, commerceId: commerce.id, createdAt: favorite.createdAt });
});

exports.removeFavorite = asyncHandler(async (req, res) => {
  const result = await Favorite.deleteOne({ client: req.user._id, commerce: req.params.commerceId });
  if (!result.deletedCount) throw new ApiError(404, 'Favorite not found');
  res.status(204).send();
});
