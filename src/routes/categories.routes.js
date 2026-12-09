const router = require('express').Router();
const ctrl = require('../controllers/categoriesController');
const v = require('../validators/categories');
const validate = require('../middlewares/validate');
const { authenticate, authorize, attachCommerce } = require('../middlewares/auth');

router.use(authenticate, authorize('Commerce'), attachCommerce);
router.get('/', v.list, validate, ctrl.getMyCategories);
router.get('/:id', v.id, validate, ctrl.getCategoryById);
router.post('/', v.create, validate, ctrl.createCategory);
router.put('/:id', v.update, validate, ctrl.updateCategory);
router.delete('/:id', v.id, validate, ctrl.deleteCategory);

module.exports = router;
