const router = require('express').Router();
const ctrl = require('../controllers/commerceTypesController');
const v = require('../validators/commerceTypes');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');
const { uploadSingle } = require('../middlewares/upload');

router.use(authenticate, authorize('Admin'));
router.get('/', v.list, validate, ctrl.getCommerceTypes);
router.get('/:id', v.id, validate, ctrl.getCommerceTypeById);
router.post('/', uploadSingle('icon'), v.create, validate, ctrl.createCommerceType);
router.put('/:id', uploadSingle('icon'), v.update, validate, ctrl.updateCommerceType);
router.delete('/:id', v.id, validate, ctrl.deleteCommerceType);

module.exports = router;
