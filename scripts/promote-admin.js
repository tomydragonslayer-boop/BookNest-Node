require("node:dns/promises").setServers(["1.1.1.1", "8.8.8.8"]);

require('../src/config/loadEnv')();
const { connectDatabase, disconnectDatabase } = require('../src/config/database');
const notificationService = require('../src/services/notification.service');
const User = require('../src/models/user.model');

const getEmailArgument = () => {
  const emailFlagIndex = process.argv.findIndex((arg) => arg === '--email');
  const emailFromFlag = emailFlagIndex >= 0 ? process.argv[emailFlagIndex + 1] : null;
  const email = emailFromFlag || process.env.ADMIN_EMAIL;

  return email ? email.trim().toLowerCase() : '';
};

const getRoleArgument = () => {
  const roleFlagIndex = process.argv.findIndex((arg) => arg === '--role');
  const roleFromFlag = roleFlagIndex >= 0 ? process.argv[roleFlagIndex + 1] : null;
  const role = roleFromFlag || process.env.ADMIN_ROLE || 'admin';

  return role.trim().toLowerCase();
};

const promoteAdmin = async () => {
  const email = getEmailArgument();
  const role = getRoleArgument();

  if (!email) {
    throw new Error('Provide an email with --email user@example.com or ADMIN_EMAIL=user@example.com');
  }

  if (!['admin', 'superadmin'].includes(role)) {
    throw new Error('Role must be admin or superadmin');
  }

  await connectDatabase();

  if (role === 'superadmin') {
    const existingSuperAdmin = await User.findOne({
      role: 'superadmin',
      email: { $ne: email }
    })
      .select('email')
      .lean();

    if (existingSuperAdmin) {
      throw new Error(`A superadmin already exists: ${existingSuperAdmin.email}`);
    }
  }

  const user = await User.findOneAndUpdate(
    { email },
    { role },
    {
      new: true,
      runValidators: true
    }
  ).select('firstName lastName email role isActive');

  if (!user) {
    throw new Error(`No user found with email: ${email}. Register the account first, then rerun this script.`);
  }

  await notificationService.createNotification({
    recipient: user._id,
    type: 'role_changed',
    message: user.role === 'admin'
      ? 'Your account was promoted to admin.'
      : 'Your account was promoted to superadmin.',
    actionPath: user.role === 'admin' ? '/admin' : '/admin'
  });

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
