const crypto = require('crypto');

function generateTrackingId() {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = crypto.randomInt(1000, 10000);

  return `SP${timestamp}${random}`;
}

module.exports = generateTrackingId;
