const router = require('express').Router();
const ctrl = require('../controllers/accountController');
const v = require('../validators/account');
const validate = require('../middlewares/validate');
const { authenticate } = require('../middlewares/auth');
const { uploadProfileOrLogo } = require('../middlewares/upload');

router.use(authenticate);
router.get('/me', ctrl.getMe);
router.patch('/me', uploadProfileOrLogo, v.updateMe, validate, ctrl.updateMe);

module.exports = router;
