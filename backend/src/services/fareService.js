// The frontend only ever sends estimated_distance. The backend always
// computes the fare itself so a client can never submit an arbitrary price.

const BASE_FARE = 50; // flat starting charge, in rupees
const PER_KM_RATE = 12; // rate per kilometre, in rupees

function calculateFare(estimatedDistanceKm) {
  const distance = Number(estimatedDistanceKm);
  const fare = BASE_FARE + distance * PER_KM_RATE;
  return Math.round(fare * 100) / 100;
}

module.exports = { calculateFare, BASE_FARE, PER_KM_RATE };
