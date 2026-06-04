const { validationResult } = require('express-validator');

/**
 * Middleware: returns 422 with field errors if express-validator found issues.
 */
function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ errors: errors.array() });
  }
  next();
}

module.exports = { validate };
