const dns = require('dns');
const mongoose = require('mongoose');
const env = require('./env');

function isSrvTimeoutError(err) {
  const msg = String(err?.message || '');
  return (
    err?.code === 'ETIMEOUT' ||
    err?.code === 'ECONNREFUSED' ||
    /querySrv\s+(ETIMEOUT|ECONNREFUSED|ESERVFAIL)/i.test(msg)
  );
}

async function connectDatabase() {
  mongoose.set('strictQuery', true);
  mongoose.set('sanitizeFilter', true);

  const connectOptions = {
    serverSelectionTimeoutMS: 10000,
    autoIndex: !env.isProduction,
  };

  let connection;
  try {
    connection = await mongoose.connect(env.mongoUri, connectOptions);
  } catch (err) {
    // Some local routers/ISPs return timeouts on Node.js c-ares SRV lookups for mongodb+srv://
    if (env.mongoUri.startsWith('mongodb+srv://') && isSrvTimeoutError(err)) {
      const fallbackDns = (process.env.DNS_SERVERS || '8.8.8.8,1.1.1.1')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      console.warn(
        `[Event Booking Platform] SRV DNS lookup timed out on default resolver. Retrying with ${fallbackDns.join(', ')}...`
      );
      dns.setServers(fallbackDns);
      connection = await mongoose.connect(env.mongoUri, connectOptions);
    } else {
      throw err;
    }
  }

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
