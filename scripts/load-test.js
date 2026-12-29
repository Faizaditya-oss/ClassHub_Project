const TARGET_URL = process.env.LOAD_TARGET || 'http://localhost:3000';
const TOTAL_REQUESTS = Number(process.env.LOAD_REQUESTS) || 200;
const CONCURRENCY = Number(process.env.LOAD_CONCURRENCY) || 20;
const TIMEOUT_MS = Number(process.env.LOAD_TIMEOUT_MS) || 5000;
const ENDPOINTS = ['/health', '/'];

/**
 * Menghitung nilai persentil dari array durasi dalam milidetik.
 * @param {number[]} values - Daftar durasi request.
 * @param {number} p - Persentil target (0 hingga 100).
 * @returns {string} Nilai persentil terformat.
 */
function percentile(values, p) {
  if (values.length === 0) return '0.00 ms';
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.ceil((p / 100) * sorted.length) - 1;
  return `${sorted[Math.max(0, idx)].toFixed(2)} ms`;
}

/**
 * Menjalankan satu request HTTP dengan batas waktu timeout.
 * @param {string} url - URL tujuan pengujian.
 * @returns {Promise<{duration: number, status: string}>} Durasi dan kode status.
 */
async function sendRequest(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const startedAt = process.hrtime.bigint();

  try {
    const response = await fetch(url, { signal: controller.signal });
    await response.arrayBuffer();
    const duration = Number(process.hrtime.bigint() - startedAt) / 1e6;
    return { duration, status: String(response.status) };
  } catch (error) {
    const duration = Number(process.hrtime.bigint() - startedAt) / 1e6;
    return {
      duration,
      status: error.name === 'AbortError' ? 'TIMEOUT' : 'ERROR'
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Menjalankan pengujian beban pada satu endpoint dengan concurrency tertentu.
 * @param {string} endpoint - Path endpoint yang diuji.
 * @returns {Promise<Object>} Ringkasan hasil uji beban endpoint.
 */
async function runEndpointTest(endpoint) {
  const url = `${TARGET_URL}${endpoint}`;
  const durations = [];
  const statusMap = {};
  let nextIndex = 0;

  const startedAt = process.hrtime.bigint();

  const workers = Array.from({ length: Math.min(CONCURRENCY, TOTAL_REQUESTS) }, async () => {
    while (nextIndex < TOTAL_REQUESTS) {
      nextIndex += 1;
      const result = await sendRequest(url);
      durations.push(result.duration);
      statusMap[result.status] = (statusMap[result.status] || 0) + 1;
    }
  });

  await Promise.all(workers);

  const totalSeconds = Number(process.hrtime.bigint() - startedAt) / 1e9;
  const rps = totalSeconds > 0 ? (TOTAL_REQUESTS / totalSeconds).toFixed(2) : '0.00';
  const statusSummary = Object.entries(statusMap)
    .map(([code, count]) => `${code}: ${count}`)
    .join(', ');

  return {
    Endpoint: endpoint,
    p50: percentile(durations, 50),
    p95: percentile(durations, 95),
    p99: percentile(durations, 99),
    RPS: rps,
    'HTTP Status': statusSummary
  };
}

async function main() {
  console.log(`Target       : ${TARGET_URL}`);
  console.log(`Requests     : ${TOTAL_REQUESTS}`);
  console.log(`Concurrency  : ${CONCURRENCY}`);
  const results = [];

  for (const endpoint of ENDPOINTS) {
    results.push(await runEndpointTest(endpoint));
  }

  console.table(results);
}

main();
