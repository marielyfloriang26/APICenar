const router = require('express').Router();
const ctrl = require('../controllers/catalogController');
const v = require('../validators/catalog');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');

router.use(authenticate, authorize('Client'));
router.get('/', v.listCommerces, validate, ctrl.getCommerces);
router.get('/:commerceId/catalog', v.catalog, validate, ctrl.getCatalog);

module.exports = router;
