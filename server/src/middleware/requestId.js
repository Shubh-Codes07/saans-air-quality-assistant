/**
 * Attaches a per-request correlation ID to `req.id` and `X-Request-Id` response header.
 */
export function requestIdMiddleware(req, res, next) {
  const id = globalThis.crypto.randomUUID();
  req.id = id;
  res.setHeader('X-Request-Id', id);
  next();
}
