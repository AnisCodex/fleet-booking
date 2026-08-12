const rideRepository = require('../repositories/rideRepository');
const rideHistoryRepository = require('../repositories/rideHistoryRepository');
const userRepository = require('../repositories/userRepository');
const { calculateFare } = require('./fareService');
const { canTransition } = require('./rideStateMachine');
const { AppError } = require('../middleware/errorHandler');

async function createRide(customerId, { pickup, destination, estimatedDistance, requestedTime, notes }) {
  const estimatedFare = calculateFare(estimatedDistance);

  const ride = await rideRepository.createRide({
    customerId,
    pickup: pickup.trim(),
    destination: destination.trim(),
    estimatedDistance,
    estimatedFare,
    requestedTime,
    notes: notes ? notes.trim() : null,
  });

  await rideHistoryRepository.recordTransition({
    rideId: ride.id,
    previousStatus: null,
    newStatus: 'REQUESTED',
    changedBy: customerId,
  });

  return ride;
}

async function getRideForUser(rideId, user) {
  const ride = await rideRepository.findById(rideId);
  if (!ride) {
    throw new AppError(404, 'Ride not found');
  }

  const isOwner =
    (user.role === 'CUSTOMER' && ride.customer_id === user.id) ||
    (user.role === 'DRIVER' && ride.driver_id === user.id);

  if (user.role !== 'ADMIN' && !isOwner) {
    throw new AppError(403, 'You do not have access to this ride');
  }

  const history = await rideHistoryRepository.findByRide(rideId);
  return { ...ride, history };
}

async function listRidesForUser(user, filters) {
  if (user.role === 'CUSTOMER') {
    return rideRepository.findByCustomer(user.id);
  }
  if (user.role === 'DRIVER') {
    // Drivers see rides open for acceptance plus rides already assigned to them.
    const [requested, assigned] = await Promise.all([
      rideRepository.findRequested(),
      rideRepository.findByDriver(user.id),
    ]);
    const combined = [...assigned, ...requested.filter((r) => !assigned.some((a) => a.id === r.id))];
    return combined;
  }
  // ADMIN: full filtered list
  return rideRepository.findAll(filters);
}

// This is the concurrency-critical path: see rideRepository.acceptRideIfAvailable
// for the guarded UPDATE that makes this safe under simultaneous requests.
async function acceptRide(rideId, driverId) {
  const ride = await rideRepository.acceptRideIfAvailable(rideId, driverId);

  if (!ride) {
    // Either the ride never existed, or another driver already won the race.
    const existing = await rideRepository.findById(rideId);
    if (!existing) {
      throw new AppError(404, 'Ride not found');
    }
    throw new AppError(409, 'This ride has already been accepted by another driver');
  }

  await rideHistoryRepository.recordTransition({
    rideId: ride.id,
    previousStatus: 'REQUESTED',
    newStatus: 'ACCEPTED',
    changedBy: driverId,
  });

  return ride;
}

async function updateStatus(rideId, newStatus, actingUser) {
  const ride = await rideRepository.findById(rideId);
  if (!ride) {
    throw new AppError(404, 'Ride not found');
  }

  if (actingUser.role === 'DRIVER' && ride.driver_id !== actingUser.id) {
    throw new AppError(403, 'You are not the assigned driver for this ride');
  }
  if (actingUser.role === 'CUSTOMER') {
    throw new AppError(403, 'Customers cannot update ride status directly');
  }

  if (!canTransition(ride.status, newStatus)) {
    throw new AppError(400, `Cannot move ride from ${ride.status} to ${newStatus}`);
  }

  const updated = await rideRepository.updateStatusIfCurrent(rideId, ride.status, newStatus);
  if (!updated) {
    // Someone else changed the status between our read and write.
    throw new AppError(409, 'Ride status changed before this update could be applied. Please refresh and try again.');
  }

  await rideHistoryRepository.recordTransition({
    rideId,
    previousStatus: ride.status,
    newStatus,
    changedBy: actingUser.id,
  });

  return updated;
}

async function cancelRide(rideId, actingUser) {
  const ride = await rideRepository.findById(rideId);
  if (!ride) {
    throw new AppError(404, 'Ride not found');
  }

  if (actingUser.role === 'CUSTOMER' && ride.customer_id !== actingUser.id) {
    throw new AppError(403, 'You can only cancel your own rides');
  }

  if (!canTransition(ride.status, 'CANCELLED')) {
    throw new AppError(400, `Ride cannot be cancelled from status ${ride.status}`);
  }

  const updated = await rideRepository.updateStatusIfCurrent(rideId, ride.status, 'CANCELLED');
  if (!updated) {
    throw new AppError(409, 'Ride status changed before cancellation could be applied. Please refresh and try again.');
  }

  await rideHistoryRepository.recordTransition({
    rideId,
    previousStatus: ride.status,
    newStatus: 'CANCELLED',
    changedBy: actingUser.id,
  });

  return updated;
}

async function attachCustomerAndDriverNames(rides) {
  const ids = new Set();
  rides.forEach((r) => {
    ids.add(r.customer_id);
    if (r.driver_id) ids.add(r.driver_id);
  });
  const users = await userRepository.findDriversByIds([...ids]);
  const userMap = new Map(users.map((u) => [u.id, u]));

  return rides.map((r) => ({
    ...r,
    customer: userMap.get(r.customer_id) || null,
    driver: r.driver_id ? userMap.get(r.driver_id) || null : null,
  }));
}

async function getMetrics() {
  return rideRepository.getMetrics();
}

module.exports = {
  createRide,
  getRideForUser,
  listRidesForUser,
  acceptRide,
  updateStatus,
  cancelRide,
  attachCustomerAndDriverNames,
  getMetrics,
};
