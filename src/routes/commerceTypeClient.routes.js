const router = require('express').Router();
const ctrl = require('../controllers/catalogController');
const v = require('../validators/catalog');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');

router.get('/', authenticate, authorize('Client'), v.listCommerceTypes, validate, ctrl.getCommerceTypes);

module.exports = router;
