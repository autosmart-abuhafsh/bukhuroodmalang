import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import vercelHandler, { config } from '../api/[...route]';

test('Vercel serverless handler exports config with bodyParser disabled and handles /api/public/site & /api/auth/status', async () => {
  assert.equal(config.api.bodyParser, false);

  const server = http.createServer(vercelHandler);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));

  try {
    const addr = server.address();
    assert.ok(addr && typeof addr === 'object');
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    const siteRes = await fetch(`${baseUrl}/api/public/site`);
    assert.equal(siteRes.status, 200);
    const siteJson = (await siteRes.json()) as Record<string, unknown>;
    assert.ok(Array.isArray(siteJson.products));
    assert.equal('agreements' in siteJson, false);

    const statusRes = await fetch(`${baseUrl}/api/auth/status`);
    assert.equal(statusRes.status, 200);
    const statusJson = (await statusRes.json()) as { storageMode: string };
    assert.equal(statusJson.storageMode, 'server_persistent');
  } finally {
    await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  }
});
