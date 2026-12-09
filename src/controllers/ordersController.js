const Order = require('../models/Order');
const Product = require('../models/Product');
const Address = require('../models/Address');
const Commerce = require('../models/Commerce');
const Configuration = require('../models/Configuration');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parseListQuery, buildPage } = require('../utils/pagination');

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const itemsCount = (items) => items.reduce((sum, i) => sum + i.quantity, 0);
const formatItems = (items) =>
  items.map((i) => ({ productId: i.product, name: i.name, price: i.price, quantity: i.quantity, lineTotal: i.lineTotal }));
const formatAddress = (a) => a && { label: a.label, street: a.street, sector: a.sector, city: a.city, reference: a.reference };

const getItbisPercentage = async () => {
  const config = await Configuration.findOne({ key: 'ITBIS' });
  if (!config || Number.isNaN(Number(config.value))) throw new ApiError(500, 'ITBIS configuration is missing or invalid');
  return Number(config.value);
};

const totals = (o) => ({
  subtotal: o.subtotal,
  itbisPercentage: o.itbisPercentage,
  itbisAmount: o.itbisAmount,
  total: o.total,
});

// ---------------------------------------------------------------- CLIENT
exports.createOrder = asyncHandler(async (req, res) => {
  const { addressId, items } = req.body;

  const address = await Address.findById(addressId);
  if (!address) throw new ApiError(404, 'Address not found');
  if (!address.client.equals(req.user._id)) throw new ApiError(403, 'The address does not belong to the authenticated client');

  // Merge repeated products
  const quantities = new Map();
  items.forEach((i) => quantities.set(String(i.productId), (quantities.get(String(i.productId)) || 0) + Number(i.quantity)));

  const products = await Product.find({ _id: { $in: [...quantities.keys()] } });
  if (products.length !== quantities.size) throw new ApiError(404, 'One or more products were not found');

  if (new Set(products.map((p) => String(p.commerce))).size > 1) {
    throw new ApiError(400, 'All products must belong to the same commerce');
  }
  if (products.some((p) => !p.isActive)) throw new ApiError(400, 'One or more products are not available');

  const commerce = await Commerce.findById(products[0].commerce).populate('user', 'isActive');
  if (!commerce || !commerce.user || !commerce.user.isActive) throw new ApiError(400, 'The commerce is not active');

  const orderItems = products.map((p) => {
    const quantity = quantities.get(p.id);
    return { product: p._id, name: p.name, price: p.price, quantity, lineTotal: round2(p.price * quantity) };
  });

  const itbisPercentage = await getItbisPercentage();
  const subtotal = round2(orderItems.reduce((sum, i) => sum + i.lineTotal, 0));
  const itbisAmount = round2((subtotal * itbisPercentage) / 100);
  const total = round2(subtotal + itbisAmount);

  const order = await Order.create({
    client: req.user._id,
    commerce: commerce._id,
    address: address._id,
    deliveryAddress: formatAddress(address),
    status: 'Pending',
    items: orderItems,
    subtotal,
    itbisPercentage,
    itbisAmount,
    total,
  });

  res.status(201).json({
    id: order.id,
    status: order.status,
    commerceId: commerce.id,
    clientId: req.user.id,
    addressId: address.id,
    items: formatItems(order.items),
    ...totals(order),
    createdAt: order.createdAt,
  });
});

const summary = (o) => ({
  id: o.id,
  status: o.status,
  commerceName: o.commerce && o.commerce.name,
  commerceLogo: o.commerce && o.commerce.logo,
  total: o.total,
  itemsCount: itemsCount(o.items),
  createdAt: o.createdAt,
});

const listOrders = async (req, res, baseFilter, mapFn, populate) => {
  const q = parseListQuery(req, { sortable: ['createdAt', 'total', 'status'], defaultSort: 'createdAt', defaultDirection: 'desc' });
  const filter = { ...baseFilter };
  if (req.query.status) filter.status = req.query.status;

  const [orders, total] = await Promise.all([
    Order.find(filter).populate(populate).sort({ [q.sortBy]: q.sortDirection }).skip(q.skip).limit(q.pageSize),
    Order.countDocuments(filter),
  ]);
  res.json(buildPage(orders.map(mapFn), total, q));
};

exports.getMyOrders = asyncHandler((req, res) =>
  listOrders(req, res, { client: req.user._id }, summary, { path: 'commerce', select: 'name logo' })
);

exports.getMyOrderDetail = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, client: req.user._id }).populate('commerce', 'name logo');
  if (!order) throw new ApiError(404, 'Order not found');
  res.json({
    ...summary(order),
    commerce: { id: order.commerce.id, name: order.commerce.name, logo: order.commerce.logo },
    items: formatItems(order.items),
    ...totals(order),
    deliveryAddress: order.deliveryAddress,
  });
});

// -------------------------------------------------------------- COMMERCE
exports.getCommerceOrders = asyncHandler((req, res) =>
  listOrders(
    req, res, { commerce: req.commerce._id },
    (o) => ({
      id: o.id,
      status: o.status,
      clientName: o.client ? `${o.client.firstName || ''} ${o.client.lastName || ''}`.trim() : undefined,
      total: o.total,
      itemsCount: itemsCount(o.items),
      createdAt: o.createdAt,
    }),
    { path: 'client', select: 'firstName lastName' }
  )
);

exports.getCommerceOrderDetail = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, commerce: req.commerce._id })
    .populate('client', 'firstName lastName phone')
    .populate('delivery', 'firstName lastName phone');
  if (!order) throw new ApiError(404, 'Order not found');
  res.json({
    id: order.id,
    status: order.status,
    canAssignDelivery: order.status === 'Pending',
    client: order.client && {
      id: order.client.id, firstName: order.client.firstName, lastName: order.client.lastName, phone: order.client.phone,
    },
    delivery: order.delivery && {
      id: order.delivery.id, firstName: order.delivery.firstName, lastName: order.delivery.lastName, phone: order.delivery.phone,
    },
    items: formatItems(order.items),
    ...totals(order),
    createdAt: order.createdAt,
  });
});

exports.assignDelivery = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, commerce: req.commerce._id });
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.status !== 'Pending') throw new ApiError(400, 'Only Pending orders can be assigned to a delivery');

  // Atomically takes the first active & available delivery and marks it as occupied
  const delivery = await User.findOneAndUpdate(
    { role: 'Delivery', isActive: true, isAvailable: true },
    { $set: { isAvailable: false } },
    { sort: { createdAt: 1 }, new: true }
  );
  if (!delivery) throw new ApiError(409, 'There is no delivery available at the moment');

  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: 'Pending' },
    { $set: { status: 'InProgress', delivery: delivery._id, assignedAt: new Date() } },
    { new: true }
  );
  if (!updated) {
    await User.updateOne({ _id: delivery._id }, { $set: { isAvailable: true } });
    throw new ApiError(400, 'Only Pending orders can be assigned to a delivery');
  }

  res.json({
    id: updated.id,
    status: updated.status,
    delivery: { id: delivery.id, firstName: delivery.firstName, lastName: delivery.lastName, phone: delivery.phone },
    assignedAt: updated.assignedAt,
  });
});

// -------------------------------------------------------------- DELIVERY
exports.getDeliveryOrders = asyncHandler((req, res) =>
  listOrders(req, res, { delivery: req.user._id }, summary, { path: 'commerce', select: 'name logo' })
);

exports.getDeliveryOrderDetail = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, delivery: req.user._id }).populate('commerce', 'name logo');
  if (!order) throw new ApiError(404, 'Order not found');
  const result = {
    ...summary(order),
    items: formatItems(order.items),
    ...totals(order),
  };
  // The address is only visible while the order is InProgress
  if (order.status === 'InProgress') result.deliveryAddress = order.deliveryAddress;
  res.json(result);
});

exports.completeOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, delivery: req.user._id });
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.status !== 'InProgress') throw new ApiError(400, 'Only InProgress orders can be completed');

  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: 'InProgress' },
    { $set: { status: 'Completed', completedAt: new Date() } },
    { new: true }
  );
  if (!updated) throw new ApiError(400, 'Only InProgress orders can be completed');

  await User.updateOne({ _id: req.user._id }, { $set: { isAvailable: true } });
  res.json({ id: updated.id, status: updated.status, completedAt: updated.completedAt });
});
