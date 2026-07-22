const { check, validationResult } = require('express-validator');

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array().map(err => ({ field: err.path, message: err.msg }))
    });
  }
  next();
};

const validateRegister = [
  check('name', 'Name is required').notEmpty().trim(),
  check('email', 'Please include a valid email').isEmail().normalizeEmail(),
  check('password', 'Password must be at least 6 characters long').isLength({ min: 6 }),
  handleValidationErrors
];

const validateLogin = [
  check('email', 'Please include a valid email').isEmail().normalizeEmail(),
  check('password', 'Password is required').notEmpty(),
  handleValidationErrors
];

const validateTrade = [
  check('symbol', 'Stock symbol is required').notEmpty().toUpperCase().trim(),
  check('type', 'Transaction type must be BUY or SELL').isIn(['BUY', 'SELL']),
  check('quantity', 'Quantity must be a positive number').isFloat({ gt: 0 }),
  handleValidationErrors
];

const validateStock = [
  check('symbol', 'Stock symbol is required').notEmpty().toUpperCase().trim(),
  check('companyName', 'Company name is required').notEmpty().trim(),
  check('currentPrice', 'Price must be a positive number').isFloat({ gt: 0 }),
  check('sector', 'Sector is required').notEmpty().trim(),
  handleValidationErrors
];

module.exports = {
  validateRegister,
  validateLogin,
  validateTrade,
  validateStock
};
