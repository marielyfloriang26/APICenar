const router = require('express').Router();
const ctrl = require('../controllers/adminUsersController');
const v = require('../validators/admin');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');

router.use(authenticate, authorize('Admin'));
router.get('/clients', v.listClients, validate, ctrl.getClients);
router.get('/deliveries', v.listDeliveries, validate, ctrl.getDeliveries);
router.get('/commerces', v.listCommerces, validate, ctrl.getCommerces);
router.get('/admins', v.listAdmins, validate, ctrl.getAdmins);
router.post('/admins', v.createAdmin, validate, ctrl.createAdmin);
router.put('/admins/:id', v.updateAdmin, validate, ctrl.updateAdmin);
router.patch('/:id/status', v.updateStatus, validate, ctrl.updateStatus);

module.exports = router;
