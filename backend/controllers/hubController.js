const mongoose = require('mongoose');
const Hub = require('../models/Hub');
const cache = require('../utils/cache');

const HUBS_CACHE_KEY = 'hubs:all';

async function getHubs(_req, res, next) {
  try {
    const cachedPayload = cache.get(HUBS_CACHE_KEY);

    if (cachedPayload) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json(cachedPayload);
    }

    const hubs = await Hub.find().sort({ name: 1 }).lean();
    const payload = {
      success: true,
      count: hubs.length,
      hubs
    };

    cache.set(HUBS_CACHE_KEY, payload);
    res.set('X-Cache', 'MISS');
    return res.status(200).json(payload);
  } catch (error) {
    return next(error);
  }
}

async function toggleHub(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid hub id'
      });
    }

    const hub = await Hub.findById(id);

    if (!hub) {
      return res.status(404).json({
        success: false,
        message: 'Hub not found'
      });
    }

    hub.isOperational = !hub.isOperational;
    await hub.save();

    // Invalidate the whole list so the next GET reflects the new state.
    cache.del(HUBS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      message: 'Hub availability updated',
      hub
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { getHubs, toggleHub };
