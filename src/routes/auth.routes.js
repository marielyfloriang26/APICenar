const router = require('express').Router();
const ctrl = require('../controllers/authController');
const v = require('../validators/auth');
const validate = require('../middlewares/validate');
const { uploadSingle } = require('../middlewares/upload');

// Public endpoints. Multer runs first so express-validator can read multipart fields.
router.post('/login', v.login, validate, ctrl.login);
router.post('/register-client', uploadSingle('profileImage'), v.registerClient, validate, ctrl.registerClient);
router.post('/register-delivery', uploadSingle('profileImage'), v.registerDelivery, validate, ctrl.registerDelivery);
router.post('/register-commerce', uploadSingle('logo'), v.registerCommerce, validate, ctrl.registerCommerce);
router.post('/confirm-email', v.confirmEmail, validate, ctrl.confirmEmail);
router.post('/forgot-password', v.forgotPassword, validate, ctrl.forgotPassword);
router.post('/reset-password', v.resetPassword, validate, ctrl.resetPassword);

module.exports = router;
