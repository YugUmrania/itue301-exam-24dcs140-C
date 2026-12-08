function errorHandler(err, _req, res, _next) {
  if (res.headersSent) {
    return;
  }

  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((item) => item.message);
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: messages
    });
  }

  if (err.code === 11000) {
    const duplicateField = Object.keys(err.keyPattern || err.keyValue || {})[0];
    return res.status(409).json({
      success: false,
      message: duplicateField
        ? `A record with this ${duplicateField} already exists`
        : 'A duplicate record already exists'
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid value for ${err.path || 'identifier'}`
    });
  }

  console.error('Unhandled server error:', err);
  return res.status(500).json({
    success: false,
    message: 'Internal server error'
  });
}

module.exports = errorHandler;
