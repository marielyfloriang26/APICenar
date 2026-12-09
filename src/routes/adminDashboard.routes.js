const router = require('express').Router();
const ctrl = require('../controllers/adminDashboardController');
const { authenticate, authorize } = require('../middlewares/auth');

router.get('/', authenticate, authorize('Admin'), ctrl.getMetrics);

module.exports = router;
