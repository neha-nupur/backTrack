const { successResponse } = require('../utils/apiResponse');
const { getDBStatus, isDBConnected } = require('../config/database');

const getHealthStatus = (req, res) => {
  const dbStatus = getDBStatus();
  const healthData = {
    status: 'UP',
    timestamp: new Date().toISOString(),
    uptime: `${Math.floor(process.uptime())}s`,
    environment: process.env.NODE_ENV || 'development',
    database: dbStatus,
    databaseConnected: isDBConnected(),
  };

  return successResponse(res, 'backTrack API is running', healthData, 200);
};

module.exports = {
  getHealthStatus,
};
