const router = require('express').Router();
const { body } = require('express-validator');
const ctrl = require('../controllers/products.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validate.middleware');

router.use(authenticate);

router.get('/', ctrl.getAll);
router.get('/:id', ctrl.getOne);

router.post(
  '/',
  [
    body('sku').trim().notEmpty().withMessage('SKU required'),
    body('name').trim().notEmpty().withMessage('Name required'),
    body('unit_price').isFloat({ min: 0 }).withMessage('Valid unit price required'),
  ],
  validate,
  ctrl.create
);

router.put('/:id', ctrl.update);
router.delete('/:id', ctrl.remove);

module.exports = router;
