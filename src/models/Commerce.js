const mongoose = require('mongoose');
const toJSON = require('./toJSON');

const commerceSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    commerceType: { type: mongoose.Schema.Types.ObjectId, ref: 'CommerceType', required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    openingTime: { type: String, required: true },
    closingTime: { type: String, required: true },
    logo: { type: String, required: true },
  },
  { timestamps: true }
);
commerceSchema.plugin(toJSON);

module.exports = mongoose.model('Commerce', commerceSchema);
