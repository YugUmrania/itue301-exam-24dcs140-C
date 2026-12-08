const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const calculateCharge = require('../utils/charge');

const HUB_SEED = [
  {
    name: 'SwiftParcel Main Hub',
    city: 'Ahmedabad',
    pincode: '380001',
    isOperational: true
  },
  {
    name: 'SwiftParcel North Hub',
    city: 'Gandhinagar',
    pincode: '382010',
    isOperational: true
  },
  {
    name: 'SwiftParcel South Hub',
    city: 'Surat',
    pincode: '395003',
    isOperational: false
  }
];

async function seed() {
  await connectDB();

  const hubs = [];

  for (const hubDetails of HUB_SEED) {
    const hub = await Hub.findOneAndUpdate(
      { name: hubDetails.name },
      { $set: hubDetails },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    hubs.push(hub);
  }

  const passwordCustomer = await bcrypt.hash('Customer@123', 10);
  const passwordAgent = await bcrypt.hash('Agent@123', 10);

  const customer = await Customer.findOneAndUpdate(
    { email: 'customer@swiftparcel.test' },
    {
      $set: {
        name: 'Aarav Customer',
        phone: '9876543210',
        role: 'customer'
      },
      $setOnInsert: { password: passwordCustomer }
    },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );

  const agent = await Customer.findOneAndUpdate(
    { email: 'agent@swiftparcel.test' },
    {
      $set: {
        name: 'Riya Agent',
        phone: '9876501234',
        role: 'agent'
      },
      $setOnInsert: { password: passwordAgent }
    },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );

  const existingParcels = await Parcel.countDocuments({ customerId: customer._id });

  if (existingParcels === 0) {
    const origin = hubs.find((hub) => hub.isOperational) || hubs[0];

    await Parcel.create([
      {
        trackingId: 'SPDEMO1001',
        customerId: customer._id,
        originHubId: origin._id,
        destinationCity: 'Mumbai',
        weightKg: 2,
        serviceType: 'express',
        charge: calculateCharge(2, 'express'),
        status: 'booked'
      },
      {
        trackingId: 'SPDEMO1002',
        customerId: customer._id,
        originHubId: origin._id,
        destinationCity: 'Pune',
        weightKg: 1.5,
        serviceType: 'standard',
        charge: calculateCharge(1.5, 'standard'),
        status: 'in-transit'
      },
      {
        trackingId: 'SPDEMO1003',
        customerId: customer._id,
        originHubId: origin._id,
        destinationCity: 'Bengaluru',
        weightKg: 4,
        serviceType: 'express',
        charge: calculateCharge(4, 'express'),
        status: 'delivered'
      }
    ]);
  }

  console.log('Seed complete.');
  console.log('Customer:', customer.email, '/ Customer@123');
  console.log('Agent   :', agent.email, '/ Agent@123');
  console.log('Hubs    :', hubs.map((hub) => `${hub.name} (${hub.city})`).join(', '));
  console.log('Customer ID:', customer._id.toString());

  await mongoose.disconnect();
}

seed().catch(async (error) => {
  console.error('Seed failed:', error);
  await mongoose.disconnect().catch(() => {});
  process.exitCode = 1;
});
