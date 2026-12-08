const mongoose = require('mongoose');

async function connectDB() {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    throw new Error('MONGO_URI is not defined. Add it to backend/.env.');
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);

  console.log(
    `MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`
  );

  return mongoose.connection;
}

module.exports = connectDB;
