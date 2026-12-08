const EventEmitter = require('events');

class ParcelEvents extends EventEmitter {}

// A single shared instance keeps listeners and emitters on the same process.
module.exports = new ParcelEvents();
