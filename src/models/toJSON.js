// Mongoose plugin: exposes "id" instead of "_id" and hides sensitive fields
module.exports = (schema) => {
  schema.set('toJSON', {
    virtuals: true,
    versionKey: false,
    transform: (doc, ret) => {
      delete ret._id;
      delete ret.password;
      delete ret.activationToken;
      delete ret.activationTokenExpires;
      delete ret.resetToken;
      delete ret.resetTokenExpires;
      return ret;
    },
  });
};
