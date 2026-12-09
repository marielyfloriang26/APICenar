const Product = require('../models/Product');
const Category = require('../models/Category');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parseListQuery, buildPage, searchRegex } = require('../utils/pagination');
const { toPublicPath, removeStoredFile } = require('../middlewares/upload');

const format = (p) => ({
  id: p.id,
  name: p.name,
  description: p.description,
  price: p.price,
  image: p.image,
  isActive: p.isActive,
  category: p.category && p.category.name ? { id: p.category.id, name: p.category.name } : { id: p.category },
  createdAt: p.createdAt,
  updatedAt: p.updatedAt,
});

const findOwn = async (req) => {
  const product = await Product.findOne({ _id: req.params.id, commerce: req.commerce._id });
  if (!product) throw new ApiError(404, 'Product not found');
  return product;
};

const ensureOwnCategory = async (req, categoryId) => {
  const category = await Category.findOne({ _id: categoryId, commerce: req.commerce._id });
  if (!category) throw new ApiError(400, 'categoryId does not exist or does not belong to your commerce');
};

exports.getMyProducts = asyncHandler(async (req, res) => {
  const q = parseListQuery(req, { sortable: ['name', 'price', 'createdAt'], defaultSort: 'name', defaultDirection: 'asc' });
  const filter = { commerce: req.commerce._id };
  if (req.query.categoryId) filter.category = req.query.categoryId;
  if (q.search) filter.$or = [{ name: searchRegex(q.search) }, { description: searchRegex(q.search) }];

  const [products, total] = await Promise.all([
    Product.find(filter).populate('category', 'name').sort({ [q.sortBy]: q.sortDirection }).skip(q.skip).limit(q.pageSize),
    Product.countDocuments(filter),
  ]);
  res.json(buildPage(products.map(format), total, q));
});

exports.getProductById = asyncHandler(async (req, res) => {
  const product = await findOwn(req);
  await product.populate('category', 'name');
  res.json(format(product));
});

exports.createProduct = asyncHandler(async (req, res) => {
  const { name, description, price, categoryId } = req.body;
  await ensureOwnCategory(req, categoryId);
  const product = await Product.create({
    commerce: req.commerce._id, category: categoryId, name, description, price, image: toPublicPath(req.file),
  });
  await product.populate('category', 'name');
  res.status(201).json(format(product));
});

exports.updateProduct = asyncHandler(async (req, res) => {
  const product = await findOwn(req);
  const { name, description, price, categoryId, isActive } = req.body;
  await ensureOwnCategory(req, categoryId);

  const oldImage = product.image;
  Object.assign(product, { name, description, price, category: categoryId });
  if (isActive !== undefined) product.isActive = isActive;
  if (req.file) product.image = toPublicPath(req.file);
  await product.save();
  if (req.file) removeStoredFile(oldImage);

  await product.populate('category', 'name');
  res.json(format(product));
});

exports.deleteProduct = asyncHandler(async (req, res) => {
  const product = await findOwn(req);
  await product.deleteOne();
  removeStoredFile(product.image);
  res.status(204).send();
});
