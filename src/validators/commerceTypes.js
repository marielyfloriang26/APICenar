const c = require('./common');

exports.id = [c.idParam('id')];
exports.list = c.listQuery(['name', 'createdAt']);
exports.create = [c.requiredString('name', { max: 80 }), c.fileRequired('icon')];
exports.update = [c.idParam('id'), c.optionalString('name', { max: 80 })];
