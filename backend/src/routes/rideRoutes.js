const express = require('express');
const rideController = require('../controllers/rideController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.post('/', rideController.create);
router.get('/', rideController.list);
router.get('/:id', rideController.getById);
router.post('/:id/accept', rideController.accept);
router.patch('/:id/status', rideController.updateStatus);
router.post('/:id/cancel', rideController.cancel);

module.exports = router;
