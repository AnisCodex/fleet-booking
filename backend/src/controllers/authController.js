const authService = require('../services/authService');
const { validateLoginInput } = require('../validators/rideValidators');
const { asyncHandler } = require('../utils/asyncHandler');

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  validateLoginInput({ email, password });

  const result = await authService.login(email, password);
  res.status(200).json({ success: true, data: result });
});

module.exports = { login };
