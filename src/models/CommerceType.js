const mongoose = require('mongoose');
const toJSON = require('./toJSON');

const commerceTypeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    icon: { type: String, required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);
commerceTypeSchema.plugin(toJSON);

module.exports = mongoose.model('CommerceType', commerceTypeSchema);
