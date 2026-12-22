const mongoose = require('mongoose');
const env = require('./env');

async function connectDatabase() {
  mongoose.set('strictQuery', true);
  mongoose.set('sanitizeFilter', true);

  const connection = await mongoose.connect(env.mongoUri, {
    serverSelectionTimeoutMS: 8000,
    autoIndex: !env.isProduction,
  });

  console.log(
    `[Event Booking Platform] MongoDB connected: ${connection.connection.host}/${connection.connection.name}`
  );
  return connection;
}

async function disconnectDatabase() {
  await mongoose.disconnect();
}

module.exports = connectDatabase;
module.exports.disconnectDatabase = disconnectDatabase;
