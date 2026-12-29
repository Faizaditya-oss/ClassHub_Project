const crypto = require('crypto');

const MAX_SAMPLES = 1000;
const durations = [];
const statusCounts = {};
let totalRequests = 0;
let totalErrors5xx = 0;

/**
 * Menghitung persentil dari daftar durasi request dalam milidetik.
 * @param {number[]} values - Array durasi request.
 * @param {number} percentile - Nilai persentil (0 hingga 100).
 * @returns {number} Nilai persentil yang dibulatkan 2 desimal.
 */
function calculatePercentile(values, percentile) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.ceil((percentile / 100) * sorted.length) - 1;
  return Number(sorted[Math.max(0, index)].toFixed(2));
}

/**
 * Middleware untuk menambahkan X-Request-Id, mencatat log request JSON,
 * dan merekam metrik performa aplikasi tanpa menyimpan data sensitif.
 * @param {import('express').Request} req - Objek request Express.
 * @param {import('express').Response} res - Objek response Express.
 * @param {import('express').NextFunction} next - Callback berikutnya.
 * @returns {void}
 */
function requestLogger(req, res, next) {
  const incomingId = req.headers['x-request-id'];
  const requestId = typeof incomingId === 'string' && incomingId.trim() !== ''
    ? incomingId.trim()
    : `req-${crypto.randomBytes(6).toString('hex')}`;

  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);

  const startedAt = process.hrtime.bigint();

  res.on('finish', () => {
    const elapsedMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
    const roundedMs = Number(elapsedMs.toFixed(2));
    const status = res.statusCode;

    totalRequests += 1;
    statusCounts[status] = (statusCounts[status] || 0) + 1;
    if (status >= 500) {
      totalErrors5xx += 1;
    }

    durations.push(roundedMs);
    if (durations.length > MAX_SAMPLES) {
      durations.shift();
    }

    const logEntry = {
      timestamp: new Date().toISOString(),
      request_id: requestId,
      method: req.method,
      path: req.originalUrl.split('?')[0],
      status,
      response_time_ms: roundedMs
    };

    console.log(JSON.stringify(logEntry));
  });

  next();
}

/**
 * Mengembalikan ringkasan metrik performa aplikasi saat ini.
 * @returns {Object} Ringkasan metrik HTTP, persentil latensi, dan memori proses.
 */
function getMetricsSnapshot() {
  const memory = process.memoryUsage();
  return {
    total_requests: totalRequests,
    error_5xx: totalErrors5xx,
    status_counts: statusCounts,
    latency_ms: {
      p50: calculatePercentile(durations, 50),
      p95: calculatePercentile(durations, 95),
      p99: calculatePercentile(durations, 99)
    },
    memory_mb: {
      rss: Number((memory.rss / 1024 / 1024).toFixed(2)),
      heap_used: Number((memory.heapUsed / 1024 / 1024).toFixed(2)),
      heap_total: Number((memory.heapTotal / 1024 / 1024).toFixed(2))
    },
    uptime_seconds: Number(process.uptime().toFixed(2))
  };
}

module.exports = {
  requestLogger,
  getMetricsSnapshot
};
