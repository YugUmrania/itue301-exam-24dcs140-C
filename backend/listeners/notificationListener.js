const parcelEvents = require('../events/parcelEvents');

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

parcelEvents.on('parcel-booked', async (parcel) => {
  const startedAt = new Date().toISOString();
  console.log(
    `[NOTIFY] start ${startedAt} -> ${parcel.trackingId} to ${parcel.destinationCity} (${parcel.customerEmail})`
  );

  try {
    // Simulates an external SMS provider taking two seconds.
    await wait(2000);

    console.log(
      `[NOTIFY] done ${new Date().toISOString()} -> SMS queued for ${parcel.customerEmail}`
    );
  } catch (error) {
    console.error('[NOTIFY] failed:', error.message);
  }
});

parcelEvents.on('error', (error) => {
  console.error('[NOTIFY] event error:', error.message);
});
