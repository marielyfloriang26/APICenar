const mongoose = require('mongoose');
const toJSON = require('./toJSON');

const ROLES = ['Admin', 'Client', 'Delivery', 'Commerce'];

const roleSchema = new mongoose.Schema({ name: { type: String, required: true, unique: true, enum: ROLES } });
roleSchema.plugin(toJSON);

const Role = mongoose.model('Role', roleSchema);
Role.ROLES = ROLES;
module.exports = Role;
