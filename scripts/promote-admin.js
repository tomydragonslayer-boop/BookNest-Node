require("node:dns/promises").setServers(["1.1.1.1", "8.8.8.8"]);

const path = require('path');
require('dotenv').config({
  path: path.resolve(__dirname, '..', '..', '.env')
});
require('dotenv').config({
  path: path.resolve(__dirname, '..', '.env')
});

const { connectDatabase, disconnectDatabase } = require('../src/config/database');
const User = require('../src/models/user.model');

const getEmailArgument = () => {
  const emailFlagIndex = process.argv.findIndex((arg) => arg === '--email');
  const emailFromFlag = emailFlagIndex >= 0 ? process.argv[emailFlagIndex + 1] : null;
  const email = emailFromFlag || process.env.ADMIN_EMAIL;

  return email ? email.trim().toLowerCase() : '';
};

const promoteAdmin = async () => {
  const email = getEmailArgument();

  if (!email) {
    throw new Error('Provide an email with --email user@example.com or ADMIN_EMAIL=user@example.com');
  }

  await connectDatabase();

  const user = await User.findOneAndUpdate(
    { email },
    { role: 'admin' },
    {
      new: true,
      runValidators: true
    }
  ).select('firstName lastName email role isActive');

  if (!user) {
    throw new Error(`No user found with email: ${email}. Register the account first, then rerun this script.`);
  }

  console.log(`Promoted ${user.email} to ${user.role}.`);
};

promoteAdmin()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
