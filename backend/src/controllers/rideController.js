const rideService = require('../services/rideService');
const { validateCreateRideInput, validateStatusUpdateInput } = require('../validators/rideValidators');
const { AppError } = require('../middleware/errorHandler');
const { asyncHandler } = require('../utils/asyncHandler');

const create = asyncHandler(async (req, res) => {
  if (req.user.role !== 'CUSTOMER') {
    throw new AppError(403, 'Only customers can create rides');
  }
  validateCreateRideInput(req.body);

  const ride = await rideService.createRide(req.user.id, req.body);
  res.status(201).json({ success: true, data: ride });
});

const list = asyncHandler(async (req, res) => {
  const filters = {
    status: req.query.status,
    driverId: req.query.driverId,
    customerId: req.query.customerId,
    dateFrom: req.query.dateFrom,
    dateTo: req.query.dateTo,
  };
  const rides = await rideService.listRidesForUser(req.user, filters);
  const enriched = await rideService.attachCustomerAndDriverNames(rides);
  res.status(200).json({ success: true, data: enriched });
});

const getById = asyncHandler(async (req, res) => {
  const ride = await rideService.getRideForUser(Number(req.params.id), req.user);
  const [enriched] = await rideService.attachCustomerAndDriverNames([ride]);
  res.status(200).json({ success: true, data: { ...enriched, history: ride.history } });
});

const accept = asyncHandler(async (req, res) => {
  if (req.user.role !== 'DRIVER') {
    throw new AppError(403, 'Only drivers can accept rides');
  }
  const ride = await rideService.acceptRide(Number(req.params.id), req.user.id);
  res.status(200).json({ success: true, data: ride });
});

const updateStatus = asyncHandler(async (req, res) => {
  validateStatusUpdateInput(req.body);
  const ride = await rideService.updateStatus(Number(req.params.id), req.body.status, req.user);
  res.status(200).json({ success: true, data: ride });
});

const cancel = asyncHandler(async (req, res) => {
  const ride = await rideService.cancelRide(Number(req.params.id), req.user);
  res.status(200).json({ success: true, data: ride });
});

const metrics = asyncHandler(async (req, res) => {
  if (req.user.role !== 'ADMIN') {
    throw new AppError(403, 'Only admins can view metrics');
  }
  const data = await rideService.getMetrics();
  res.status(200).json({ success: true, data });
});

module.exports = { create, list, getById, accept, updateStatus, cancel, metrics };
