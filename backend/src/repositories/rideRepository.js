const { pool } = require('../config/db');

async function createRide({ customerId, pickup, destination, estimatedDistance, estimatedFare, requestedTime, notes }) {
  const result = await pool.query(
    `INSERT INTO rides
       (customer_id, pickup, destination, estimated_distance, estimated_fare, requested_time, notes, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'REQUESTED')
     RETURNING *`,
    [customerId, pickup, destination, estimatedDistance, estimatedFare, requestedTime, notes || null]
  );
  return result.rows[0];
}

async function findById(id) {
  const result = await pool.query('SELECT * FROM rides WHERE id = $1', [id]);
  return result.rows[0] || null;
}

async function findByCustomer(customerId) {
  const result = await pool.query(
    'SELECT * FROM rides WHERE customer_id = $1 ORDER BY created_at DESC',
    [customerId]
  );
  return result.rows;
}

async function findByDriver(driverId) {
  const result = await pool.query(
    'SELECT * FROM rides WHERE driver_id = $1 ORDER BY created_at DESC',
    [driverId]
  );
  return result.rows;
}

async function findRequested() {
  const result = await pool.query(
    "SELECT * FROM rides WHERE status = 'REQUESTED' ORDER BY requested_time ASC"
  );
  return result.rows;
}

// This is the core concurrency-safety mechanism for the assignment.
// Two drivers can call POST /rides/:id/accept at nearly the same instant.
// Postgres serializes concurrent UPDATEs to the same row: whichever
// transaction commits first wins, and the WHERE clause guarantees the
// second one affects zero rows instead of overwriting the first driver.
// The caller checks rowCount to know if it actually won the race.
async function acceptRideIfAvailable(rideId, driverId) {
  const result = await pool.query(
    `UPDATE rides
     SET driver_id = $1, status = 'ACCEPTED', updated_at = NOW()
     WHERE id = $2 AND status = 'REQUESTED' AND driver_id IS NULL
     RETURNING *`,
    [driverId, rideId]
  );
  return result.rows[0] || null; // null means another driver won the race, or ride not in a valid state
}

// Generic guarded status transition: only succeeds if the ride is still
// in the expected "fromStatus" at the moment of the UPDATE. This protects
// against a second stale request re-applying an already-superseded change.
async function updateStatusIfCurrent(rideId, fromStatus, toStatus) {
  const result = await pool.query(
    `UPDATE rides
     SET status = $1, updated_at = NOW()
     WHERE id = $2 AND status = $3
     RETURNING *`,
    [toStatus, rideId, fromStatus]
  );
  return result.rows[0] || null;
}

async function findAll({ status, driverId, customerId, dateFrom, dateTo }) {
  const clauses = [];
  const params = [];

  if (status) {
    params.push(status);
    clauses.push(`status = $${params.length}`);
  }
  if (driverId) {
    params.push(driverId);
    clauses.push(`driver_id = $${params.length}`);
  }
  if (customerId) {
    params.push(customerId);
    clauses.push(`customer_id = $${params.length}`);
  }
  if (dateFrom) {
    params.push(dateFrom);
    clauses.push(`requested_time >= $${params.length}`);
  }
  if (dateTo) {
    params.push(dateTo);
    clauses.push(`requested_time <= $${params.length}`);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const result = await pool.query(
    `SELECT * FROM rides ${where} ORDER BY created_at DESC`,
    params
  );
  return result.rows;
}

async function getMetrics() {
  const result = await pool.query(`
    SELECT
      COUNT(*) AS total_rides,
      COUNT(*) FILTER (WHERE status = 'REQUESTED') AS requested_rides,
      COUNT(*) FILTER (WHERE status IN ('ACCEPTED','DRIVER_ARRIVING','STARTED')) AS active_rides,
      COUNT(*) FILTER (WHERE status = 'COMPLETED') AS completed_rides,
      COUNT(*) FILTER (WHERE status = 'CANCELLED') AS cancelled_rides,
      COALESCE(SUM(estimated_fare) FILTER (WHERE status = 'COMPLETED'), 0) AS total_completed_revenue
    FROM rides
  `);
  return result.rows[0];
}

module.exports = {
  createRide,
  findById,
  findByCustomer,
  findByDriver,
  findRequested,
  acceptRideIfAvailable,
  updateStatusIfCurrent,
  findAll,
  getMetrics,
};
