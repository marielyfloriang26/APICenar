const router = require('express').Router();
const ctrl = require('../controllers/configurationsController');
const v = require('../validators/configurations');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');

router.use(authenticate, authorize('Admin'));
router.get('/', ctrl.getConfigurations);
router.get('/:key', v.key, validate, ctrl.getConfigurationByKey);
router.put('/:key', v.update, validate, ctrl.updateConfiguration);

module.exports = router;
