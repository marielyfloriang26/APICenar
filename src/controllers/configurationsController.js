const Configuration = require('../models/Configuration');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const normalizeKey = (key) => String(key).trim().toUpperCase();

const findByKey = async (key) => {
  const config = await Configuration.findOne({ key: normalizeKey(key) });
  if (!config) throw new ApiError(404, `Configuration "${key}" not found`);
  return config;
};

// Validates the value according to the configuration type and its limits
const validateValue = (config, rawValue) => {
  const value = String(rawValue).trim();
  if (config.type === 'number') {
    const number = Number(value);
    if (value === '' || Number.isNaN(number)) throw new ApiError(400, `${config.key} value must be a number`);
    if (config.min !== undefined && config.min !== null && number < config.min) {
      throw new ApiError(400, `${config.key} value must be >= ${config.min}`);
    }
    if (config.max !== undefined && config.max !== null && number > config.max) {
      throw new ApiError(400, `${config.key} value must be <= ${config.max}`);
    }
  } else if (config.type === 'boolean' && !['true', 'false'].includes(value.toLowerCase())) {
    throw new ApiError(400, `${config.key} value must be true or false`);
  } else if (value === '') {
    throw new ApiError(400, `${config.key} value cannot be empty`);
  }
  return value;
};

exports.getConfigurations = asyncHandler(async (req, res) => {
  res.json(await Configuration.find().sort({ key: 1 }));
});

exports.getConfigurationByKey = asyncHandler(async (req, res) => {
  res.json(await findByKey(req.params.key));
});

exports.updateConfiguration = asyncHandler(async (req, res) => {
  const config = await findByKey(req.params.key);
  if (req.body.key && normalizeKey(req.body.key) !== config.key) {
    throw new ApiError(400, 'The key in the body must match the key in the URL');
  }
  config.value = validateValue(config, req.body.value);
  await config.save();
  res.json(config);
});
