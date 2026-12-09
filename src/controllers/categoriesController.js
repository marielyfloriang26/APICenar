const Category = require('../models/Category');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parseListQuery, buildPage, searchRegex } = require('../utils/pagination');

const format = (category, productsCount) => ({
  id: category.id,
  name: category.name,
  description: category.description,
  productsCount,
  createdAt: category.createdAt,
  updatedAt: category.updatedAt,
});

const findOwn = async (req) => {
  const category = await Category.findOne({ _id: req.params.id, commerce: req.commerce._id });
  if (!category) throw new ApiError(404, 'Category not found');
  return category;
};

exports.getMyCategories = asyncHandler(async (req, res) => {
  const q = parseListQuery(req, { sortable: ['name', 'createdAt'], defaultSort: 'name', defaultDirection: 'asc' });
  const filter = { commerce: req.commerce._id };
  if (q.search) filter.$or = [{ name: searchRegex(q.search) }, { description: searchRegex(q.search) }];

  const [categories, total] = await Promise.all([
    Category.find(filter).sort({ [q.sortBy]: q.sortDirection }).skip(q.skip).limit(q.pageSize),
    Category.countDocuments(filter),
  ]);
  const counts = await Product.aggregate([
    { $match: { category: { $in: categories.map((c) => c._id) } } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
  res.json(buildPage(categories.map((c) => format(c, countMap.get(c.id) || 0)), total, q));
});

exports.getCategoryById = asyncHandler(async (req, res) => {
  const category = await findOwn(req);
  res.json(format(category, await Product.countDocuments({ category: category._id })));
});

exports.createCategory = asyncHandler(async (req, res) => {
  const category = await Category.create({
    commerce: req.commerce._id, name: req.body.name, description: req.body.description,
  });
  res.status(201).json(format(category, 0));
});

exports.updateCategory = asyncHandler(async (req, res) => {
  const category = await findOwn(req);
  category.name = req.body.name;
  category.description = req.body.description;
  await category.save();
  res.json(format(category, await Product.countDocuments({ category: category._id })));
});

exports.deleteCategory = asyncHandler(async (req, res) => {
  const category = await findOwn(req);
  const productsCount = await Product.countDocuments({ category: category._id });
  if (productsCount > 0) {
    throw new ApiError(400, `The category has ${productsCount} associated product(s). Move or delete them first`);
  }
  await category.deleteOne();
  res.status(204).send();
});
