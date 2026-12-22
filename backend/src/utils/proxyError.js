/**
 * Normalize downstream FastAPI / microservice error payloads into a readable string
 * so the frontend never receives an array/object as an error message.
 */
export function extractDetailMessage(data, fallbackMsg) {
  const detail = data?.error?.message ?? data?.detail ?? data?.message;
  if (!detail) return fallbackMsg;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    const parts = detail
      .map((item) => {
        if (typeof item === 'string') return item;
        if (item && typeof item === 'object') {
          const loc = Array.isArray(item.loc) ? item.loc.slice(1).join('.') : '';
          const msg = item.msg || item.message || JSON.stringify(item);
          return loc ? `${loc}: ${msg}` : msg;
        }
        return String(item);
      })
      .filter(Boolean);
    return parts.length ? parts.join('; ') : fallbackMsg;
  }
  if (typeof detail === 'object') {
    return detail.message || detail.msg || JSON.stringify(detail);
  }
  return String(detail);
}

export function forwardServiceError(res, error, code, fallbackMsg) {
  if (error.response) {
    const existingCode = error.response.data?.error?.code;
    return res.status(error.response.status).json({
      error: {
        code: existingCode || code,
        message: extractDetailMessage(error.response.data, fallbackMsg),
      },
    });
  }
  return res.status(502).json({
    error: { code: 'SERVICE_UNAVAILABLE', message: fallbackMsg },
  });
}
