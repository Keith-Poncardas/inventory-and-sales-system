const router = require('express').Router();
const { body } = require('express-validator');
const ctrl = require('../controllers/inventory.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validate.middleware');

router.use(authenticate);

router.get('/', ctrl.getAll);
router.get('/movements', ctrl.getMovements);

router.post(
  '/adjust',
  [
    body('product_id').isUUID().withMessage('Valid product ID required'),
    body('type').isIn(['IN', 'OUT', 'ADJUSTMENT']).withMessage('Type must be IN, OUT, or ADJUSTMENT'),
    body('quantity').isInt({ min: 1 }).withMessage('Quantity must be a positive integer'),
  ],
  validate,
  ctrl.adjust
);

module.exports = router;
