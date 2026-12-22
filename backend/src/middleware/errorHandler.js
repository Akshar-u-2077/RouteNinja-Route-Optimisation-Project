export default function errorHandler(err, req, res, next) {
  console.error(err.stack);

  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Internal server error'
    }
  });
}
