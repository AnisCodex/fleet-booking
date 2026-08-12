const { AppError } = require('../middleware/errorHandler');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateLoginInput({ email, password }) {
  if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email)) {
    throw new AppError(400, 'A valid email is required');
  }
  if (!password || typeof password !== 'string' || password.length < 1) {
    throw new AppError(400, 'Password is required');
  }
}

function validateCreateRideInput({ pickup, destination, estimatedDistance, requestedTime, notes }) {
  if (!pickup || typeof pickup !== 'string' || pickup.trim().length < 3) {
    throw new AppError(400, 'Pickup location is required (min 3 characters)');
  }
  if (!destination || typeof destination !== 'string' || destination.trim().length < 3) {
    throw new AppError(400, 'Destination is required (min 3 characters)');
  }
  const distance = Number(estimatedDistance);
  if (!estimatedDistance || Number.isNaN(distance) || distance <= 0 || distance > 2000) {
    throw new AppError(400, 'Estimated distance must be a positive number (km)');
  }
  if (!requestedTime || Number.isNaN(Date.parse(requestedTime))) {
    throw new AppError(400, 'A valid requested pickup date/time is required');
  }
  if (new Date(requestedTime).getTime() < Date.now() - 5 * 60 * 1000) {
    throw new AppError(400, 'Requested pickup time cannot be in the past');
  }
  if (notes && typeof notes === 'string' && notes.length > 500) {
    throw new AppError(400, 'Notes must be under 500 characters');
  }
}

function validateStatusUpdateInput({ status }) {
  const allowed = ['ACCEPTED', 'DRIVER_ARRIVING', 'STARTED', 'COMPLETED', 'CANCELLED'];
  if (!status || !allowed.includes(status)) {
    throw new AppError(400, `Status must be one of: ${allowed.join(', ')}`);
  }
}

module.exports = { validateLoginInput, validateCreateRideInput, validateStatusUpdateInput };
