import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFile(resolve(root, path), 'utf8');

test('package exports resolve and dependencies follow the dsh 0.4.0 host model', async () => {
  const pkg = JSON.parse(await read('package.json'));
  assert.equal(pkg.version, '0.3.12');
  assert.equal(pkg.exports['.'], './lib/index.js');
  assert.equal(pkg.exports['./client'], undefined);
  assert.equal(pkg.engines.node, '>=20');

  // Host-provided packages are peers covering dsh 0.2.1-rc.4, 0.2.2-alpha.2,
  // 0.2.2-rc.1, 0.2.2-rc.3, 0.2.2-rc.5, 0.3.0-rc.1, 0.3.0-rc.2, 0.3.0-rc.3, 0.3.0-rc.4, 0.4.0-rc.1, and 0.4.0-rc.2; runtime-only protocol
  // dependencies stay in `dependencies`.
  for (const name of [
    '@deepseek-ai/dsh-credentials',
    '@deepseek-ai/dsh-launch-environment',
    '@deepseek-ai/dsh-web',
  ]) {
    assert.equal(pkg.dependencies[name], undefined);
    assert.equal(
      pkg.peerDependencies[name],
      '^0.2.1-rc.4 || ^0.2.2-alpha.2 || ^0.2.2-rc.1 || ^0.2.2-rc.3 || ^0.2.2-rc.5 || ^0.3.0-rc.1 || ^0.3.0-rc.2 || ^0.3.0-rc.3 || ^0.3.0-rc.4 || ^0.4.0-rc.1 || ^0.4.0-rc.2',
    );
  }
  // cordis/schemastery follow their own release lines; 0.3.0-rc.1 and rc.2 ship
  // cordis 4.2.0 and schemastery 3.20.0, rc.3 and rc.4 ship cordis 4.2.1
  // and schemastery 3.20.1, 0.4.0-rc.1 and rc.2 ship cordis 4.3.0 and schemastery 3.21.0,
  // and the earlier lines stay in the peer range.
  assert.match(pkg.peerDependencies['@deepseek-ai/cordis'], /~4\.1\.0/);
  assert.match(pkg.peerDependencies['@deepseek-ai/cordis'], /~4\.2\.0/);
  assert.match(pkg.peerDependencies['@deepseek-ai/cordis'], /~4\.3\.0/);
  assert.match(pkg.peerDependencies['@deepseek-ai/schemastery'], /~3\.19\.0/);
  assert.match(pkg.peerDependencies['@deepseek-ai/schemastery'], /~3\.20\.0/);
  assert.match(pkg.peerDependencies['@deepseek-ai/schemastery'], /~3\.21\.0/);
  // Dev dependencies pin the host the plugin is developed and smoked against.
  assert.equal(pkg.devDependencies['@deepseek-ai/cordis'], '~4.3.0');
  assert.equal(pkg.devDependencies['@deepseek-ai/schemastery'], '~3.21.0');
  for (const name of [
    '@deepseek-ai/dsh-credentials',
    '@deepseek-ai/dsh-launch-environment',
    '@deepseek-ai/dsh-llm',
    '@deepseek-ai/dsh-web',
  ]) {
    assert.equal(pkg.devDependencies[name], '0.4.0-rc.2');
  }
  assert.equal(pkg.dependencies.undici, '6.28.0');
  assert.equal(pkg.dependencies['ipaddr.js'], '2.5.0');
  assert.equal(pkg.dependencies['@modelcontextprotocol/sdk'], '1.30.0');

  // dsh 0.1.7 dropped the settings owner seam and the document-backed
  // settings card; the plugin owns no browser half anymore.
  assert.equal(pkg.dsh.client, undefined);
  assert.equal(pkg.peerDependencies['@deepseek-ai/dsh-settings'], undefined);
  assert.equal(pkg.peerDependencies['@deepseek-ai/dsh-api-remotes'], undefined);
});

test('host half resolves config from the profile row without a settings scope', async () => {
  const host = await read('lib/index.js');
  assert.match(host, /export const inject = \['web'\]/);
  assert.match(host, /const current = \(\) => config;/);
  assert.match(host, /ctx\.web\.registerSearchProvider/);
  assert.doesNotMatch(host, /settings\.register\(SEARCH_MCP_SETTINGS_NAMESPACE/);
  assert.doesNotMatch(host, /from '@deepseek-ai\/dsh-settings'/);
});

test('HTTP transport pins DNS and applies one guarded fetch to every SDK request', async () => {
  const transport = await read('lib/client.js');
  assert.match(transport, /validateHttpEndpoint\(server\.url, \{ signal \}\)/);
  assert.match(transport, /new Agent\(\{[\s\S]*connect: \{ lookup: validated\.lookup \}/);
  assert.match(transport, /requestUrl\.origin !== expectedOrigin/);
  assert.match(transport, /dispatcher: agent/);
  assert.match(transport, /redirect: 'error'/);
  assert.match(transport, /fetch: secureFetch/);
  assert.match(transport, /await client\.close\(\)[\s\S]*await runtime\?\.close\(\)/);
  assert.doesNotMatch(transport, /new URL\(server\.url\)[\s\S]*new StreamableHTTPClientTransport\(url, \{\s*requestInit:/);
});

test('bundle replaces built-in search and leaves default row endpoint-free', async () => {
  const patch = await read('cordis.patch.yml');
  assert.match(patch, /searchProvider: search-mcp/);
  assert.match(patch, /fetchProvider: http/);
  assert.match(patch, /- id: web-search-deepseek\s+disabled: true/);
  assert.match(patch, /- id: tool-web\s+disabled: false/);
  assert.match(patch, /fetch: false/);
  assert.match(patch, /searchMaxResults: 50/);
  assert.match(patch, /searchMaxQueries: 4/);
  const defaultRow = patch.slice(patch.indexOf('- id: tavily'), patch.indexOf('- id: web'));
  assert.doesNotMatch(defaultRow, /url:|toolName:|authParam:|transport:/);
});
