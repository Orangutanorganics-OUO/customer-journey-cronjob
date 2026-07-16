require('dotenv').config();

const cron = require('node-cron');
const { run } = require('./sendOrderPacked');

const TZ = 'Asia/Kolkata';

// 8:00 AM and 8:00 PM IST every day
const SCHEDULE = '0 8,20 * * *';


// testing, every 1 minute
// const SCHEDULE = '* * * * *';

console.log(`Cron scheduled: "${SCHEDULE}" (${TZ})`);

cron.schedule(
  SCHEDULE,
  () => {
    run().catch((err) => console.error('Unhandled error in run():', err));
  },
  {timezone: "Asia/Kolkata"},
);

// Keep the process alive
process.on('SIGINT', () => {
  console.log('Shutting down.');
  process.exit(0);
});
