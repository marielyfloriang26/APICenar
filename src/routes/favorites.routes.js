const router = require('express').Router();
const ctrl = require('../controllers/favoritesController');
const v = require('../validators/favorites');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');

router.use(authenticate, authorize('Client'));
router.get('/', v.list, validate, ctrl.getMyFavorites);
router.post('/', v.add, validate, ctrl.addFavorite);
router.delete('/:commerceId', v.remove, validate, ctrl.removeFavorite);

module.exports = router;
