const path = require('path');
const dotenv = require('dotenv');

const loadEnv = () => {
  dotenv.config({
    path: path.resolve(__dirname, '..', '..', '..', '.env')
  });

  dotenv.config({
    path: path.resolve(__dirname, '..', '..', '.env')
  });
};

module.exports = loadEnv;
