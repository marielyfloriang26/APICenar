const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

exports.getMetrics = asyncHandler(async (req, res) => {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const count = (role, isActive) => User.countDocuments({ role, isActive });

  const [
    ordersTotal, ordersToday, commercesActive, commercesInactive, clientsActive, clientsInactive,
    deliveriesActive, deliveriesInactive, productsTotal,
  ] = await Promise.all([
    Order.countDocuments(),
    Order.countDocuments({ createdAt: { $gte: startOfDay } }),
    count('Commerce', true), count('Commerce', false),
    count('Client', true), count('Client', false),
    count('Delivery', true), count('Delivery', false),
    Product.countDocuments(),
  ]);

  res.json({
    orders: { total: ordersTotal, today: ordersToday },
    commerces: { active: commercesActive, inactive: commercesInactive },
    clients: { active: clientsActive, inactive: clientsInactive },
    deliveries: { active: deliveriesActive, inactive: deliveriesInactive },
    products: { total: productsTotal },
  });
});
