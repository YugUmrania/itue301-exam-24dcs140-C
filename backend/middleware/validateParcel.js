const mongoose = require('mongoose');

function validateParcel(req, res, next) {
  const {
    originHubId,
    destinationCity,
    weightKg,
    serviceType
  } = req.body || {};
  const errors = [];

  if (!originHubId || !mongoose.isValidObjectId(originHubId)) {
    errors.push('A valid origin hub is required');
  }

  if (
    typeof destinationCity !== 'string' ||
    destinationCity.trim().length === 0
  ) {
    errors.push('Destination city is required');
  }

  if (
    typeof weightKg !== 'number' ||
    !Number.isFinite(weightKg) ||
    weightKg < 0.1 ||
    weightKg > 30
  ) {
    errors.push('Weight must be a number between 0.1 and 30 kg');
  }

  if (!['standard', 'express'].includes(serviceType)) {
    errors.push('Service type must be standard or express');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Invalid parcel details',
      errors
    });
  }

  return next();
}

module.exports = validateParcel;
