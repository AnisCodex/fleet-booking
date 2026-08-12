const express = require('express');
const rideController = require('../controllers/rideController');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, requireRole('ADMIN'));

router.get('/metrics', rideController.metrics);

module.exports = router;
