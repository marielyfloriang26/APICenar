const c = require('./common');

const fields = [c.requiredString('name', { max: 100 }), c.requiredString('description', { max: 300 })];

exports.id = [c.idParam('id')];
exports.list = c.listQuery(['name', 'createdAt']);
exports.create = fields;
exports.update = [c.idParam('id'), ...fields];
