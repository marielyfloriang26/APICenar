const router = require('express').Router();
const ctrl = require('../controllers/ordersController');
const v = require('../validators/orders');
const validate = require('../middlewares/validate');
const { authenticate, authorize, attachCommerce } = require('../middlewares/auth');

router.use(authenticate);

// Client
router.post('/', authorize('Client'), v.create, validate, ctrl.createOrder);
router.get('/my-orders', authorize('Client'), v.list, validate, ctrl.getMyOrders);
router.get('/my-orders/:id', authorize('Client'), v.detail, validate, ctrl.getMyOrderDetail);

// Commerce
router.get('/commerce', authorize('Commerce'), attachCommerce, v.list, validate, ctrl.getCommerceOrders);
router.get('/commerce/:id', authorize('Commerce'), attachCommerce, v.detail, validate, ctrl.getCommerceOrderDetail);
router.patch('/:id/assign-delivery', authorize('Commerce'), attachCommerce, v.detail, validate, ctrl.assignDelivery);

// Delivery
router.get('/delivery', authorize('Delivery'), v.list, validate, ctrl.getDeliveryOrders);
router.get('/delivery/:id', authorize('Delivery'), v.detail, validate, ctrl.getDeliveryOrderDetail);
router.patch('/:id/complete', authorize('Delivery'), v.detail, validate, ctrl.completeOrder);

module.exports = router;
