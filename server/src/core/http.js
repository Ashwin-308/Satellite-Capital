export class HttpError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** Lets async route handlers throw; Express 4 does not catch those by itself. */
export const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export function errorHandler(err, req, res, _next) {
  if (!(err instanceof HttpError)) console.error(err);
  res.status(err.status || 500).json({
    error: err.status ? err.message : 'Something went wrong on our side. Please try again.',
    code: err.code,
  });
}
