const camelToSnake = (value) => {
  if (value instanceof Date) {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map(camelToSnake);
  }

  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, nestedValue]) => [
        key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`),
        camelToSnake(nestedValue)
      ])
    );
  }

  return value;
};

const snakeToCamel = (value) => {
  if (value instanceof Date) {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map(snakeToCamel);
  }

  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, nestedValue]) => [
        key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase()),
        snakeToCamel(nestedValue)
      ])
    );
  }

  return value;
};

const errorCodeByStatus = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  422: 'UNPROCESSABLE_ENTITY',
  500: 'INTERNAL_SERVER_ERROR',
  502: 'BAD_GATEWAY',
  503: 'SERVICE_UNAVAILABLE',
  504: 'GATEWAY_TIMEOUT'
};

const toCanonicalResponse = (body, statusCode) => {
  if (body && typeof body === 'object' && typeof body.error === 'string') {
    return {
      success: false,
      error: {
        code: errorCodeByStatus[statusCode] || 'REQUEST_FAILED',
        message: body.error
      }
    };
  }

  return camelToSnake(body);
};

const canonicalBoundary = (req, res, next) => {
  req.body = snakeToCamel(req.body || {});
  req.params = snakeToCamel(req.params || {});

  if (req.params.routeId && !req.params.savedRouteId) {
    req.params.savedRouteId = req.params.routeId;
  }

  if (!res.__canonicalCaseAdapterApplied) {
    const originalJson = res.json.bind(res);
    res.json = (body) =>
      originalJson(toCanonicalResponse(body, res.statusCode));
    res.__canonicalCaseAdapterApplied = true;
  }

  return next();
};

const canonicalNotFound = (req, res) => {
  return res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: 'Route not found'
    }
  });
};

const canonicalCaseAdapter = (controller) => (req, res, next) => {
  return canonicalBoundary(req, res, () =>
    controller(req, res, next)
  );
};

module.exports = {
  camelToSnake,
  snakeToCamel,
  canonicalBoundary,
  canonicalCaseAdapter,
  canonicalNotFound
};
