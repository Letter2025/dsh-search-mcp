/**
 * Real-composition smoke: import the published entry point into an actual
 * dsh 0.3.0-rc.1 Cordis app, mount the web seam from `@deepseek-ai/dsh-web`,
 * and prove this plugin registers its provider into that live registry.
 *
 * Syntax-only checks cannot catch a renamed host API; this test fails with
 * ERR_MODULE_NOT_FOUND / missing-service errors instead. It never hits the
 * network: the configured custom server has no tool name, so the provider
 * throws its own deterministic pre-connect error after being selected.
 *
 * The registry assertions follow the rc.3+ seam: `listProviders()` lists
 * `{ id, title?, description? }` entries and each committed registration or
 * disposal emits `web/providers-changed`. Since 0.2.2-rc.4 an unpinned search
 * prefers the DeepSeek provider of the model request's route; the second test
 * contrasts that default with this plugin's explicit `web.searchProvider:
 * search-mcp` pin (what `cordis.patch.yml` composes).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Context } from '@deepseek-ai/cordis';
import { WebError, WebRuntime } from '@deepseek-ai/dsh-web';
import * as plugin from '../lib/index.js';

const pluginConfig = {
  defaultServer: 'smoke',
  servers: [
    { id: 'smoke', kind: 'custom', transport: 'http', url: 'http://127.0.0.1:1/mcp', toolName: '' },
  ],
};

/** A usable stand-in for a shipped DeepSeek search provider; records its calls. */
function builtinProvider(id, content, calls) {
  return {
    id,
    available: () => true,
    search: async () => {
      calls.push(id);
      return { sources: [], truncated: false, content };
    },
  };
}

test('plugin loads on dsh 0.3.0-rc.1 and registers its search provider', async () => {
  const ctx = new Context();
  const webFiber = await ctx.plugin(WebRuntime, { searchProvider: 'search-mcp' });
  try {
    assert.equal(typeof ctx.web.registerSearchProvider, 'function');

    // rc.3 added the provider picker: the live registry exposes its entries and
    // announces every committed change, so these assertions fail if the plugin
    // silently stops registering (or stops carrying its picker metadata).
    let changes = 0;
    ctx.on('web/providers-changed', () => {
      changes += 1;
    });

    const pluginFiber = await ctx.plugin(plugin, pluginConfig);
    try {
      assert.equal(plugin.name, 'search-mcp');
      assert.deepEqual(plugin.inject, ['web']);
      assert.equal(changes, 1);
      assert.deepEqual(ctx.web.listProviders().search, [
        {
          id: 'search-mcp',
          title: 'Search MCP',
          description: {
            en: 'Searches through the search MCP server configured in this plugin. Results, charges, and reachable sources are set by that server.',
            zh: '通过本插件中配置的搜索 MCP 服务器执行搜索。结果数量、费用与可访问来源由该服务器决定。',
          },
        },
      ]);

      // `ctx.web.search` resolves the provider through the live registry at call
      // time. A missing registration would surface as a selection error; the
      // provider's own "no MCP tool name" error proves this plugin answered.
      // The rc.5 `llmProvider` field is accepted: the configured pin wins even
      // on a DeepSeek model route, where an unpinned seam prefers Messages search.
      await assert.rejects(
        ctx.web.search({ query: 'smoke', llmProvider: 'deepseek-official' }),
        (err) => {
          assert.ok(err instanceof WebError);
          assert.equal(err.code, 'WEB_PROVIDER_ERROR');
          assert.match(err.message, /no MCP tool name/);
          return true;
        },
      );
    } finally {
      await pluginFiber.dispose();
    }

    // Disposal unregisters the provider through the calling fiber's effect.
    assert.deepEqual(ctx.web.listProviders().search, []);
    assert.equal(changes, 2);
  } finally {
    await webFiber.dispose();
  }
});

test('explicit searchProvider pin wins over the rc.1 model-route default', async () => {
  // Control: with no configured provider, the seam routes a DeepSeek request
  // to `deepseek-official`, not to this plugin's registered provider.
  const unpinned = new Context();
  const unpinnedCalls = [];
  try {
    await unpinned.plugin(WebRuntime, {});
    unpinned.web.registerSearchProvider(builtinProvider('deepseek-official', 'messages', unpinnedCalls));
    unpinned.web.registerSearchProvider(builtinProvider('deepseek-search-api', 'api', unpinnedCalls));
    await unpinned.plugin(plugin, pluginConfig);

    const routed = await unpinned.web.search({ query: 'smoke', llmProvider: 'deepseek-official' });
    assert.equal(routed.content, 'messages');
    assert.deepEqual(unpinnedCalls, ['deepseek-official']);
  } finally {
    await unpinned.fiber.dispose();
  }

  // The composed pin (`web.searchProvider: search-mcp`) bypasses that default:
  // the plugin's provider answers even for a DeepSeek model route.
  const pinned = new Context();
  const pinnedCalls = [];
  try {
    await pinned.plugin(WebRuntime, { searchProvider: 'search-mcp' });
    pinned.web.registerSearchProvider(builtinProvider('deepseek-official', 'messages', pinnedCalls));
    pinned.web.registerSearchProvider(builtinProvider('deepseek-search-api', 'api', pinnedCalls));
    await pinned.plugin(plugin, pluginConfig);

    await assert.rejects(
      pinned.web.search({ query: 'smoke', llmProvider: 'deepseek-official' }),
      (err) => {
        assert.ok(err instanceof WebError);
        assert.equal(err.code, 'WEB_PROVIDER_ERROR');
        assert.match(err.message, /no MCP tool name/);
        return true;
      },
    );
    assert.deepEqual(pinnedCalls, []);
  } finally {
    await pinned.fiber.dispose();
  }
});

test('the pinned provider answers every chat route and reports ready', async () => {
  // 0.3.0-rc.1 moved `dsh-tool-web` from "fail at execution" to "each Agent
  // sees `web_search` only while the selected provider can authenticate"
  // (packages/web/tool-web/src/readiness.ts:40-53 asks per Agent;
  // packages/web/web/src/index.ts:220-222 answers through
  // `provider.ready?.(llmProvider) ?? true`, and index.ts:297-302 keeps a
  // selection failure answering true). This provider defines no `ready()`, so
  // the gate must see it as ready on every route; otherwise the pinned
  // composition would silently hide `web_search` from the model.
  const ctx = new Context();
  const builtinCalls = [];
  try {
    await ctx.plugin(WebRuntime, { searchProvider: 'search-mcp' });
    ctx.web.registerSearchProvider(builtinProvider('deepseek-official', 'messages', builtinCalls));
    ctx.web.registerSearchProvider(builtinProvider('deepseek-search-api', 'api', builtinCalls));
    await ctx.plugin(plugin, pluginConfig);

    for (const route of ['deepseek-official', 'deepseek-account', 'other-route', undefined]) {
      assert.equal(await ctx.web.searchReady(route), true, `searchReady(${String(route)})`);
      await assert.rejects(
        ctx.web.search({ query: 'smoke', ...route === undefined ? {} : { llmProvider: route } }),
        (err) => {
          assert.ok(err instanceof WebError);
          assert.equal(err.code, 'WEB_PROVIDER_ERROR');
          assert.match(err.message, /no MCP tool name/);
          return true;
        },
      );
    }
    assert.deepEqual(builtinCalls, []);
  } finally {
    await ctx.fiber.dispose();
  }
});
