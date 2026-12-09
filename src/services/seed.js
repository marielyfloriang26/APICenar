const env = require('../config/env');
const Role = require('../models/Role');
const User = require('../models/User');
const Configuration = require('../models/Configuration');
const { hashPassword } = require('../utils/security');

// Idempotent: creates default roles, ITBIS configuration and the default admin
const seed = async () => {
  for (const name of Role.ROLES) {
    await Role.updateOne({ name }, { $setOnInsert: { name } }, { upsert: true });
  }

  await Configuration.updateOne(
    { key: 'ITBIS' },
    { $setOnInsert: { key: 'ITBIS', value: '18', type: 'number', min: 0, max: 100, description: 'ITBIS tax percentage applied to orders' } },
    { upsert: true }
  );

  const defaultAdmin = await User.findOne({ isDefaultAdmin: true });
  if (!defaultAdmin) {
    const { userName, email, password, firstName, lastName } = env.defaultAdmin;
    await User.create({
      userName,
      email,
      firstName,
      lastName,
      phone: '0000000000',
      password: await hashPassword(password),
      role: 'Admin',
      isActive: true,
      isDefaultAdmin: true,
    });
    console.log(`[seed] Default admin created -> ${userName} / ${email}`);
  }
};

module.exports = seed;
