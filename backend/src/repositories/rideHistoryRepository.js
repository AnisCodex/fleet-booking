const { pool } = require('../config/db');

async function recordTransition({ rideId, previousStatus, newStatus, changedBy }) {
  const result = await pool.query(
    `INSERT INTO ride_status_history (ride_id, previous_status, new_status, changed_by)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [rideId, previousStatus, newStatus, changedBy]
  );
  return result.rows[0];
}

async function findByRide(rideId) {
  const result = await pool.query(
    'SELECT * FROM ride_status_history WHERE ride_id = $1 ORDER BY timestamp ASC',
    [rideId]
  );
  return result.rows;
}

module.exports = { recordTransition, findByRide };
