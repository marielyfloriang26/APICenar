const Address = require('../models/Address');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parseListQuery, buildPage, searchRegex } = require('../utils/pagination');

const pick = (body) => ({
  label: body.label, street: body.street, sector: body.sector, city: body.city, reference: body.reference,
});

const findOwn = async (req) => {
  const address = await Address.findOne({ _id: req.params.id, client: req.user._id });
  if (!address) throw new ApiError(404, 'Address not found');
  return address;
};

exports.getMyAddresses = asyncHandler(async (req, res) => {
  const q = parseListQuery(req, { sortable: ['label', 'city', 'createdAt'], defaultSort: 'createdAt' });
  const filter = { client: req.user._id };
  if (q.search) {
    const rx = searchRegex(q.search);
    filter.$or = [{ label: rx }, { street: rx }, { sector: rx }, { city: rx }, { reference: rx }];
  }
  const [addresses, total] = await Promise.all([
    Address.find(filter).sort({ [q.sortBy]: q.sortDirection }).skip(q.skip).limit(q.pageSize),
    Address.countDocuments(filter),
  ]);
  res.json(buildPage(addresses, total, q));
});

exports.getAddressById = asyncHandler(async (req, res) => res.json(await findOwn(req)));

exports.createAddress = asyncHandler(async (req, res) => {
  const address = await Address.create({ ...pick(req.body), client: req.user._id });
  res.status(201).json(address);
});

exports.updateAddress = asyncHandler(async (req, res) => {
  const address = await findOwn(req);
  Object.assign(address, pick(req.body));
  await address.save();
  res.json(address);
});

exports.deleteAddress = asyncHandler(async (req, res) => {
  const address = await findOwn(req);
  await address.deleteOne();
  res.status(204).send();
});
