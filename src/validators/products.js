const { body, query } = require('express-validator');
const c = require('./common');

const price = (optional = false) => {
  const chain = body('price');
  if (optional) chain.optional();
  return chain.isFloat({ gt: 0 }).withMessage('price must be a number greater than 0').toFloat();
};

exports.id = [c.idParam('id')];

exports.list = [
  query('categoryId').optional().isMongoId().withMessage('categoryId must be a valid id'),
  ...c.listQuery(['name', 'price', 'createdAt']),
];

exports.create = [
  c.requiredString('name', { max: 100 }),
  c.requiredString('description', { max: 500 }),
  price(),
  body('categoryId').isMongoId().withMessage('categoryId must be a valid id'),
  c.fileRequired('image'),
];

// PUT keeps the same required fields; only the image is optional
exports.update = [
  c.idParam('id'),
  c.requiredString('name', { max: 100 }),
  c.requiredString('description', { max: 500 }),
  price(),
  body('categoryId').isMongoId().withMessage('categoryId must be a valid id'),
  body('isActive').optional().isBoolean().withMessage('isActive must be a boolean').toBoolean(),
];
