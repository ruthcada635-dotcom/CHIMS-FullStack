function validateId(req, res, next) {
  const id = req.params.id;
  if (!/^\d+$/.test(id) || Number(id) <= 0 || !Number.isSafeInteger(Number(id))) {
    return res.status(400).json({
      error: 'Please provide a valid resident ID.'
    });
  }
  next();
}
module.exports = validateId;
