const router = require('express').Router();
const ctrl = require('../controllers/addressesController');
const v = require('../validators/addresses');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');

router.use(authenticate, authorize('Client'));
router.get('/', v.list, validate, ctrl.getMyAddresses);
router.get('/:id', v.id, validate, ctrl.getAddressById);
router.post('/', v.create, validate, ctrl.createAddress);
router.put('/:id', v.update, validate, ctrl.updateAddress);
router.delete('/:id', v.id, validate, ctrl.deleteAddress);

module.exports = router;
