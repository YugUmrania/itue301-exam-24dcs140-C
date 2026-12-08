const mongoose = require('mongoose');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const calculateCharge = require('../utils/charge');
const generateTrackingId = require('../utils/trackingId');
const PARCEL_FLOW = require('../utils/parcelFlow');
const parcelEvents = require('../events/parcelEvents');

async function makeUniqueTrackingId() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const candidate = generateTrackingId();
    const exists = await Parcel.exists({ trackingId: candidate });

    if (!exists) {
      return candidate;
    }
  }

  throw new Error('Could not generate a unique tracking ID');
}

async function createParcel(req, res, next) {
  try {
    const {
      originHubId,
      destinationCity,
      weightKg,
      serviceType
    } = req.body || {};

    const hub = await Hub.findById(originHubId);

    if (!hub) {
      return res.status(400).json({
        success: false,
        message: 'Origin hub does not exist'
      });
    }

    if (!hub.isOperational) {
      return res.status(400).json({
        success: false,
        message: 'Origin hub is not operational'
      });
    }

    const customer = await Customer.findById(req.user.id).select('email').lean();

    if (!customer) {
      return res.status(401).json({
        success: false,
        message: 'Customer account no longer exists'
      });
    }

    const charge = calculateCharge(weightKg, serviceType);
    const trackingId = await makeUniqueTrackingId();

    const parcel = await Parcel.create({
      trackingId,
      customerId: req.user.id,
      originHubId,
      destinationCity: destinationCity.trim(),
      weightKg,
      serviceType,
      charge,
      status: 'booked'
    });

    const populatedParcel = await parcel.populate('originHubId', 'name city');

    res.status(201).json({
      success: true,
      message: 'Parcel booked successfully',
      parcel: populatedParcel
    });

    // The response is already sent; the 2-second reminder runs in the
    // background through the EventEmitter listener.
    parcelEvents.emit('parcel-booked', {
      trackingId: populatedParcel.trackingId,
      destinationCity: populatedParcel.destinationCity,
      customerEmail: customer.email
    });
  } catch (error) {
    return next(error);
  }
}

async function getMyParcels(req, res, next) {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      count: parcels.length,
      parcels
    });
  } catch (error) {
    return next(error);
  }
}

async function cancelParcel(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid parcel id'
      });
    }

    const parcel = await Parcel.findById(id);

    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found'
      });
    }

    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You can only cancel your own parcel'
      });
    }

    if (parcel.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: 'Only parcels in booked status can be cancelled'
      });
    }

    parcel.status = 'cancelled';
    await parcel.save();
    await parcel.populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      message: 'Parcel cancelled successfully',
      parcel
    });
  } catch (error) {
    return next(error);
  }
}

async function updateParcelStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body || {};

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid parcel id'
      });
    }

    const parcel = await Parcel.findById(id);

    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found'
      });
    }

    if (parcel.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'A cancelled parcel cannot move through the delivery flow'
      });
    }

    const currentIndex = PARCEL_FLOW.indexOf(parcel.status);

    if (!PARCEL_FLOW.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${PARCEL_FLOW.join(', ')}`
      });
    }

    const nextIndex = PARCEL_FLOW.indexOf(status);

    if (nextIndex !== currentIndex + 1) {
      return res.status(400).json({
        success: false,
        message: `Invalid status move. Next allowed status is ${
          PARCEL_FLOW[currentIndex + 1] || 'none'
        }`
      });
    }

    parcel.status = status;
    await parcel.save();
    await parcel.populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      message: 'Parcel status updated',
      parcel
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createParcel,
  getMyParcels,
  cancelParcel,
  updateParcelStatus
};
