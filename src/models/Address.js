const mongoose = require('mongoose');
const toJSON = require('./toJSON');

const addressSchema = new mongoose.Schema(
  {
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    label: { type: String, required: true, trim: true },
    street: { type: String, required: true, trim: true },
    sector: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    reference: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);
addressSchema.plugin(toJSON);

module.exports = mongoose.model('Address', addressSchema);
