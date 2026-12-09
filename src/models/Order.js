const mongoose = require('mongoose');
const toJSON = require('./toJSON');

const ORDER_STATUSES = ['Pending', 'InProgress', 'Completed'];

const itemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    name: { type: String, required: true },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true },
  },
  { _id: false }
);

const addressSnapshotSchema = new mongoose.Schema(
  { label: String, street: String, sector: String, city: String, reference: String },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    commerce: { type: mongoose.Schema.Types.ObjectId, ref: 'Commerce', required: true, index: true },
    address: { type: mongoose.Schema.Types.ObjectId, ref: 'Address', required: true },
    deliveryAddress: addressSnapshotSchema,
    delivery: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    status: { type: String, enum: ORDER_STATUSES, default: 'Pending', index: true },
    items: { type: [itemSchema], required: true },
    subtotal: { type: Number, required: true },
    itbisPercentage: { type: Number, required: true },
    itbisAmount: { type: Number, required: true },
    total: { type: Number, required: true },
    assignedAt: Date,
    completedAt: Date,
  },
  { timestamps: true }
);
orderSchema.plugin(toJSON);

const Order = mongoose.model('Order', orderSchema);
Order.STATUSES = ORDER_STATUSES;
module.exports = Order;
