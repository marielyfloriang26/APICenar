const router = require('express').Router();
const ctrl = require('../controllers/productsController');
const v = require('../validators/products');
const validate = require('../middlewares/validate');
const { authenticate, authorize, attachCommerce } = require('../middlewares/auth');
const { uploadSingle } = require('../middlewares/upload');

router.use(authenticate, authorize('Commerce'), attachCommerce);
router.get('/', v.list, validate, ctrl.getMyProducts);
router.get('/:id', v.id, validate, ctrl.getProductById);
router.post('/', uploadSingle('image'), v.create, validate, ctrl.createProduct);
router.put('/:id', uploadSingle('image'), v.update, validate, ctrl.updateProduct);
router.delete('/:id', v.id, validate, ctrl.deleteProduct);

module.exports = router;
