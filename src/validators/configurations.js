const { body, param } = require('express-validator');

exports.key = [param('key').isString().trim().notEmpty().withMessage('key is required')];

exports.update = [
  param('key').isString().trim().notEmpty().withMessage('key is required'),
  body('key').optional().isString().trim(),
  body('value').exists({ values: 'null' }).withMessage('value is required').bail()
    .custom((v) => ['string', 'number', 'boolean'].includes(typeof v)).withMessage('value must be a string, number or boolean'),
];
