// Centralized ride lifecycle rules.
// Every endpoint that changes ride status must go through canTransition().
// Keeping this in one place means the whole lifecycle can be explained
// and audited by reading a single file.

const TRANSITIONS = {
  REQUESTED: ['ACCEPTED', 'CANCELLED'],
  ACCEPTED: ['DRIVER_ARRIVING', 'CANCELLED'],
  DRIVER_ARRIVING: ['STARTED', 'CANCELLED'],
  STARTED: ['COMPLETED'],
  COMPLETED: [],
  CANCELLED: [],
};

function canTransition(currentStatus, nextStatus) {
  const allowed = TRANSITIONS[currentStatus];
  if (!allowed) return false;
  return allowed.includes(nextStatus);
}

function allowedNextStatuses(currentStatus) {
  return TRANSITIONS[currentStatus] || [];
}

module.exports = { canTransition, allowedNextStatuses, TRANSITIONS };
