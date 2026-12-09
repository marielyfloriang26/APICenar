const c = require('./common');

const fields = [
  c.requiredString('label', { max: 60 }),
  c.requiredString('street', { max: 150 }),
  c.requiredString('sector', { max: 100 }),
  c.requiredString('city', { max: 100 }),
  c.requiredString('reference', { max: 200 }),
];

exports.id = [c.idParam('id')];
exports.list = c.listQuery(['label', 'city', 'createdAt']);
exports.create = fields;
exports.update = [c.idParam('id'), ...fields];
