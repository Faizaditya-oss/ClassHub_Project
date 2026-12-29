const TARGET_URL = process.env.E2E_TARGET || 'http://localhost:3000';

const scenarios = [
  { name: 'Health check', method: 'GET', path: '/health', expected: 200 },
  { name: 'Readiness check', method: 'GET', path: '/ready', expected: 200 },
  { name: 'Halaman beranda', method: 'GET', path: '/', expected: 200 },
  { name: 'Halaman profil', method: 'GET', path: '/profile', expected: 200 },
  { name: 'Halaman anggota', method: 'GET', path: '/members', expected: 200 },
  { name: 'Halaman kegiatan', method: 'GET', path: '/activities', expected: 200 },
  { name: 'Halaman chat', method: 'GET', path: '/chat', expected: 200 },
  {
    name: 'Validasi chat kosong (gagal terkendali)',
    method: 'POST',
    path: '/chat/send',
    body: { message: '' },
    expected: 400
  },
  {
    name: 'Akses admin tanpa login (redirect)',
    method: 'GET',
    path: '/admin/dashboard',
    redirect: 'manual',
    expected: 302
  },
  { name: 'Halaman tidak ditemukan', method: 'GET', path: '/halaman-tidak-ada', expected: 404 },
  { name: 'Endpoint metrics', method: 'GET', path: '/api/metrics', expected: 200 }
];

async function runScenario(item) {
  const options = {
    method: item.method,
    redirect: item.redirect || 'follow',
    headers: {}
  };

  if (item.body) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(item.body);
  }

  const response = await fetch(`${TARGET_URL}${item.path}`, options);
  const requestId = response.headers.get('x-request-id') || '-';
  const passed = response.status === item.expected;

  return {
    Scenario: item.name,
    Method: item.method,
    Path: item.path,
    Expected: item.expected,
    Actual: response.status,
    RequestId: requestId,
    Result: passed ? 'PASS' : 'FAIL'
  };
}

async function main() {
  const results = [];
  for (const item of scenarios) {
    results.push(await runScenario(item));
  }

  console.table(results);

  const failed = results.filter((row) => row.Result === 'FAIL').length;
  console.log(`Total: ${results.length}, Passed: ${results.length - failed}, Failed: ${failed}`);
  if (failed > 0) process.exit(1);
}

main();
