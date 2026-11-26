import crypto from 'crypto';

/**
 * In-memory telemetry metrics store
 */
const metrics = {
  startTime: Date.now(),
  totalRequests: 0,
  statusCodes: {
    '2xx': 0,
    '3xx': 0,
    '4xx': 0,
    '5xx': 0
  },
  totalResponseTimeMs: 0,
  endpointCounts: {}
};

/**
 * Structured Logger
 */
export const logger = {
  info: (msg, meta = {}) => {
    outputLog('INFO', msg, meta);
  },
  warn: (msg, meta = {}) => {
    outputLog('WARN', msg, meta);
  },
  error: (msg, meta = {}) => {
    outputLog('ERROR', msg, meta);
  },
  debug: (msg, meta = {}) => {
    if (process.env.NODE_ENV !== 'production' || process.env.DEBUG) {
      outputLog('DEBUG', msg, meta);
    }
  }
};

function outputLog(level, msg, meta) {
  const timestamp = new Date().toISOString();
  if (process.env.NODE_ENV === 'production') {
    console.log(JSON.stringify({ timestamp, level, message: msg, ...meta }));
  } else {
    const metaStr = Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : '';
    console.log(`[${timestamp}] [${level}] ${msg}${metaStr}`);
  }
}

/**
 * Request Tracing & Correlation ID Middleware
 */
export function requestCorrelationMiddleware(req, res, next) {
  const incomingId = req.headers['x-request-id'];
  const requestId = incomingId && typeof incomingId === 'string' 
    ? incomingId 
    : `req-${crypto.randomUUID().slice(0, 8)}`;

  req.id = requestId;
  res.setHeader('X-Request-Id', requestId);
  next();
}

/**
 * HTTP Access Logging & Telemetry Middleware
 */
export function httpLoggerMiddleware(req, res, next) {
  const start = process.hrtime.bigint();
  metrics.totalRequests++;

  const cleanPath = req.path || req.url;
  metrics.endpointCounts[cleanPath] = (metrics.endpointCounts[cleanPath] || 0) + 1;

  res.on('finish', () => {
    const end = process.hrtime.bigint();
    const durationMs = Number(end - start) / 1_000_000;
    metrics.totalResponseTimeMs += durationMs;

    const status = res.statusCode;
    if (status >= 200 && status < 300) metrics.statusCodes['2xx']++;
    else if (status >= 300 && status < 400) metrics.statusCodes['3xx']++;
    else if (status >= 400 && status < 500) metrics.statusCodes['4xx']++;
    else if (status >= 500) metrics.statusCodes['5xx']++;

    // Only log API requests to avoid noisy static asset logs
    if (req.url.startsWith('/api')) {
      const level = status >= 500 ? 'error' : status >= 400 ? 'warn' : 'info';
      logger[level](`${req.method} ${req.originalUrl || req.url} ${status} - ${durationMs.toFixed(2)}ms`, {
        requestId: req.id,
        status,
        durationMs: Number(durationMs.toFixed(2)),
        ip: req.ip || req.socket?.remoteAddress
      });
    }
  });

  next();
}

/**
 * Retrieve current server metrics snapshot
 */
export function getMetricsSnapshot(_db) {
  const uptimeSeconds = Math.floor((Date.now() - metrics.startTime) / 1000);
  const avgResponseTimeMs = metrics.totalRequests > 0
    ? Number((metrics.totalResponseTimeMs / metrics.totalRequests).toFixed(2))
    : 0;

  const mem = process.memoryUsage();

  return {
    uptimeSeconds,
    totalRequests: metrics.totalRequests,
    avgResponseTimeMs,
    statusCodes: { ...metrics.statusCodes },
    memory: {
      rssMb: Number((mem.rss / 1024 / 1024).toFixed(2)),
      heapUsedMb: Number((mem.heapUsed / 1024 / 1024).toFixed(2)),
      heapTotalMb: Number((mem.heapTotal / 1024 / 1024).toFixed(2))
    },
    topEndpoints: Object.entries(metrics.endpointCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([endpoint, count]) => ({ endpoint, count }))
  };
}
