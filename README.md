# @letter2025/dsh-search-mcp

用搜索类 MCP 服务器完整替代 DeepSeek Harness（DSH）内置网页搜索的独立插件。

> 当前兼容基线：DeepSeek Harness `0.2.1-rc.4`、`0.2.2-alpha.2`、`0.2.2-rc.1`、`0.2.2-rc.3`、`0.2.2-rc.5`、`0.3.0-rc.1`、`0.3.0-rc.2`、`0.3.0-rc.3`、`0.3.0-rc.4`、`0.4.0-rc.1` 与 `0.4.0-rc.2`（同一 peer 范围 `^0.2.1-rc.4 || ^0.2.2-alpha.2 || ^0.2.2-rc.1 || ^0.2.2-rc.3 || ^0.2.2-rc.5 || ^0.3.0-rc.1 || ^0.3.0-rc.2 || ^0.3.0-rc.3 || ^0.3.0-rc.4 || ^0.4.0-rc.1 || ^0.4.0-rc.2`；`0.2.1-rc.2` 及更早不再声明支持），Node.js 20 或更高版本。
>
> 本仓库基于 [gxpppp/dsh-search-mcp](https://github.com/gxpppp/dsh-search-mcp) 继续维护，并适配 dsh 0.2.1-rc.4 / 0.2.2-alpha.2 / 0.2.2-rc.1 / 0.2.2-rc.3 / 0.2.2-rc.5 / 0.3.0-rc.1 / 0.3.0-rc.2 / 0.3.0-rc.3 / 0.3.0-rc.4 / 0.4.0-rc.1 / 0.4.0-rc.2。

## 功能

- 模型侧继续使用原生 `web_search`，插件只替换底层 search provider。
- 支持 Tavily、Brave、Exa、Perplexity、DuckDuckGo 和自定义 HTTP/stdio MCP。
- 已知 provider 只需选择服务商并填写 CDKey/API key，不需要填写 URL、命令、鉴权参数或工具名。
- 自定义 MCP 保留 URL、stdio 命令、鉴权方式和工具名等高级配置。
- 密钥写在插件行的 secret 字段，或只填引用名交由 DSH credentials domain / 启动环境变量在搜索时解析；密钥值不会出现在普通设置字段中。
- DSH RC2 支持一次 `web_search` 提交多个查询，默认上限为 4。
- 卸载插件后 bundle 覆盖层随之移除，DSH 内置搜索组合恢复。

## 安装

```powershell
# 从 npm 安装（推荐）
dsh plugin --profile web add @letter2025/dsh-search-mcp
dsh web

# 或本地源码 + link:，改完即时生效
git clone https://github.com/Letter2025/dsh-search-mcp.git
cd dsh-search-mcp
npm install
dsh plugin --profile web add link:<仓库的绝对路径>
dsh web
```

`link:` 会让源码更新直接作用于 profile。插件只有宿主侧代码，改完重启 DSH Web 即可生效。

如果 profile 中已有独立搜索 MCP 行，建议先移除重复入口，避免同时暴露 `mcp__...` 工具和本插件提供的 `web_search`。

## 配置

打开：

**设置 → 插件 → 插件配置 → 搜索 MCP**

### 已知 provider

1. 点击 Tavily、Brave、Exa、Perplexity 或 DuckDuckGo 快捷按钮。
2. 展开服务器行。
3. 对需要凭据的 provider 填写 CDKey/API key，然后保存。
4. DuckDuckGo 无需 key。

已知 provider 的 endpoint、transport、鉴权方式、工具名和结果参数由 Host catalog 固定管理，设置页只显示服务商、ID、结果数和密钥字段。CDKey/API key 直接保存在插件行的 secret 字段；也可以只填 `apiKeyEnv` 引用名，搜索时按 内联 `apiKey` → credentials domain → 启动环境变量 的顺序解析。

也可以预先在 `$DSH_HOME/.credentials.yaml` 中保存凭据，再在设置页填写引用名：

```yaml
TAVILY_API_KEY: <your-key>
EXA_API_KEY: <your-key>
PERPLEXITY_API_KEY: <your-key>
BRAVE_API_KEY: <your-key>
```

凭据在每次搜索时按需解析，插件不缓存密钥值，也不会把密钥写回普通设置字段。

### 自定义 MCP

添加 `custom` 服务器后，可配置：

| 字段 | 说明 |
|---|---|
| `id` | 服务器唯一标识，供 `defaultServer` 引用 |
| `transport` | `http`（Streamable HTTP）或 `stdio` |
| `url` | 仅 HTTP 自定义 MCP 使用 |
| `command` / `args` | 仅 stdio 自定义 MCP 使用 |
| `apiKey` | 写入方向的 CDKey/API key 输入 |
| `apiKeyEnv` | 环境变量或 DSH credential reference |
| `authStyle` | HTTP 的 `query` 或 `header` |
| `authParam` | query/header 参数名；stdio 下作为环境变量名 |
| `toolName` | MCP 搜索工具名称 |
| `maxResults` | 单服务器结果数覆盖 |

### 全局选项

| 字段 | 说明 |
|---|---|
| `defaultServer` | 默认服务器 id；留空时使用第一行 |
| `maxResults` | 全局结果数上限，默认 8，可选 1–50 |
| `searchTimeoutMs` | 每次 MCP 搜索超时，默认 30000 ms；界面以秒显示 |

## Provider 预设

| kind | Host 管理的连接 | 凭据 | 搜索工具 | 结果数参数 |
|---|---|---|---|---|
| `tavily` | hosted Streamable HTTP | CDKey/API key | `tavily_search` | `max_results` |
| `brave` | `@brave/brave-search-mcp-server@2.1.3` stdio | `BRAVE_API_KEY` | `brave_web_search` | `count` |
| `exa` | hosted Streamable HTTP | `x-api-key` | `web_search_exa` | `numResults` |
| `perplexity` | hosted Streamable HTTP | Bearer token | `perplexity_search` | `max_results` |
| `duckduckgo` | `duckduckgo-mcp-server@0.1.2` stdio | 无 | `duckduckgo_web_search` | `count` |
| `custom` | 用户配置 | 用户配置 | 用户配置 | 无预设 |

旧配置中的 known-provider URL、transport、auth 和 tool 字段仍可被 schema 读取，但运行时会忽略它们；下一次保存服务器列表时会清理这些冗余字段。只有 `custom` 使用用户提供的连接信息。

插件在调用 known provider 前会把结果数限制到上游 MCP schema 接受的范围：Tavily 为 5–20，Brave、Perplexity 和 DuckDuckGo 为 1–20；Exa 当前保留插件的 1–50 范围。该限制只影响传给上游的参数，最终返回数量仍会受到插件全局/单服务器限制和实际 agent preset 的 `tool-web.searchMaxResults` 共同约束。

## DSH 0.2.1-rc.4 / 0.2.2-alpha.2 / 0.2.2-rc.1 / 0.2.2-rc.3 / 0.2.2-rc.5 / 0.3.0-rc.1 / 0.3.0-rc.2 / 0.3.0-rc.3 / 0.3.0-rc.4 / 0.4.0-rc.1 / 0.4.0-rc.2 适配

- 宿主依赖按 peer 声明 `^0.2.1-rc.4 || ^0.2.2-alpha.2 || ^0.2.2-rc.1 || ^0.2.2-rc.3 || ^0.2.2-rc.5 || ^0.3.0-rc.1 || ^0.3.0-rc.2 || ^0.3.0-rc.3 || ^0.3.0-rc.4 || ^0.4.0-rc.1 || ^0.4.0-rc.2`（cordis `~4.0.5 || ~4.0.6-alpha.1 || ~4.1.0 || ~4.2.0 || ~4.3.0`、schemastery `^3.18.0 || ~3.18.6-alpha.1 || ~3.19.0 || ~3.20.0 || ~3.21.0`）。cordis 与 schemastery 走独立发版线，不跟随 dsh 版本号；rc.1 / rc.3 / rc.5 宿主使用 cordis 4.1.0 / schemastery 3.19.0，0.3.0-rc.1 与 0.3.0-rc.2 宿主使用 cordis 4.2.0 / schemastery 3.20.0，0.3.0-rc.3 与 0.3.0-rc.4 宿主使用 cordis 4.2.1 / schemastery 3.20.1，0.4.0-rc.1 与 0.4.0-rc.2 宿主使用 cordis 4.3.0 / schemastery 3.21.0。
- 0.2.2-rc.1 的 web、credentials、launch-environment 三个宿主包相对 0.2.2-alpha.2 只有版本号变化，插件 API 无改动，因此插件源码无需适配；`test/dsh-load.test.js` 用真实 rc.5 的 cordis/dsh-web 包导入并挂载插件，断言 provider 注册进了 `ctx.web` 注册表——语法检查无法发现宿主 API 改名，这个冒烟可以。
- 0.2.2-rc.3 的 web 包新增 provider 选择器元数据（`WebSearchProvider.title?` / `description?`）、`ctx.web.listProviders()` 与 `web/providers-changed` 事件；网页搜索与获取设置页按 provider 分别选择（当时默认搜索 provider 为 `deepseek-search-api`；0.2.2-rc.4 起改为按模型路由选择，见下一条）。插件给 provider 补上可选的 `title`/`description`，设置页因此显示可读名称与说明；冒烟测试相应断言 `listProviders()` 列出 `{ id, title, description }`，并断言注册与销毁各触发一次 `web/providers-changed`。credentials/launch-environment 在 rc.3 无破坏性变化（`CredentialInfo` 只新增可选 `masked`；`resolve`/`credentialRef` 不变），`@deepseek-ai/dsh-llm` 的 `HarnessError` 迁到 `@deepseek-ai/dsh-error` 后仍从原路径再导出，`WebError` 用法不变。
- 0.2.2-rc.4 / rc.5 的 web 变化：共享 base 不再固定 `web.searchProvider`，dsh-web 在未配置 provider 时按模型请求的路由选择搜索 provider——`deepseek-official` / `deepseek-account` 路由用 `deepseek-official`（DeepSeek 服务端 Messages 搜索，无按次费用），其它路由以及不属于模型请求的搜索用 `deepseek-search-api`；设置页的搜索 provider 菜单新增 **Automatic**。`WebSearchRequest` 新增可选 `llmProvider`（由 `dsh-tool-web` 从会话请求上下文填入，仅供 seam 选择使用，provider 可忽略）；`listProviders()`、`web/providers-changed` 与 `WebSearchProvider` 字段均无变化。升级指南明确「composition 自己设置 `web.searchProvider` 时行为不变」，本插件 patch 显式钉住 `search-mcp`，所以路由默认不生效；冒烟测试用两个真实 Context 对比证明：未钉住时 rc.5 会把 DeepSeek 路由的搜索交给 `deepseek-official`，钉住后即使请求带 `llmProvider: 'deepseek-official'` 仍选中 `search-mcp`。credentials/launch-environment 在 rc.5 仍只有版本号变化。

- 0.3.0-rc.1 的 web 包相对 rc.5 只有一处非语义改动：`packages/web/web/src/types.ts` 第 8 行把 `HarnessError` 的导入从 `@deepseek-ai/dsh-llm` 换成 `@deepseek-ai/dsh-error`（`dsh-web` 的 peer 依赖随之从 `dsh-llm` 换成 `dsh-error`），`WebSearchRequest`（`query` / `maxResults?` / `llmProvider?`）、`WebSearchProvider`、`listProviders()`、`web/providers-changed`、`registerSearchProvider()` 与 `searchReady()` 签名全部未变；插件只从 `@deepseek-ai/dsh-web` 取 `WebError`，所以 `lib/` 源码无需改动。破坏性变化在 `@deepseek-ai/dsh-tool-web`：新增的 `src/readiness.ts` 在 `web/providers-changed`、Agent 创建、模型或凭据变化时按 Agent 重新判断，`ctx.web.searchReady(llmProvider)` 为 false 就隐藏 `web_search` / `web_fetch`（rc.5 是执行时才报错）。本插件不实现 `ready()`，seam 按 `provider.ready?.(llmProvider) ?? true` 视为可用，所以默认可见性不变；测试遍历 `deepseek-official`、`deepseek-account`、其它路由与未知路由，断言 `searchReady()` 恒为 true 且请求仍落到本插件。v0.2.3-alpha.1 至 v0.3.0-alpha.1 的升级指南没有 web 搜索相关条目，与这次 diff 一致。MCP 侧插件不依赖 `@deepseek-ai/dsh-mcp-*`，自带 `@modelcontextprotocol/sdk` 1.30.0 客户端，宿主的 `@modelcontextprotocol/client|core` 2.2.0 与本插件互不影响；本插件不注册工具，`tool-registry-roots` 变化也不涉及它。cordis 4.2.0 的 emit 错误隔离与 listener 移除快照只影响事件监听写法，本插件 `lib/` 不注册监听、不调用 `ctx.emit`，`ctx.effect` 继续由 `registerSearchProvider` 承担。
- 0.3.0-rc.2 的 web、credentials、launch-environment 三个宿主包相对 rc.1 只有版本号变化：`packages/web/web/src/index.ts` 与 `packages/web/web/src/types.ts` 均未改动（web 目录下只有 README 与 package.json 变化，web-deepseek-api 只改了两行注释链接），`WebSearchRequest`、`WebSearchProvider`、`listProviders()`、`web/providers-changed`、`registerSearchProvider()`、`searchReady()` 以及 `@deepseek-ai/dsh-tool-web` 的 `readiness.ts` 全部保持 rc.1 状态，插件 `lib/` 无需改动。rc.2 的 `packages/` 非注释源码改动集中在 cua bundle 迁移、plugin-manager 的 `plugins.item.control` 插槽与 `official-bundles` 调整，以及 `agent-loop` 把 rc.1 对 `agents` 配置的硬失败改为忽略并打印警告；新增 upgrade guide 只有 `v0.3.0-rc.2/cua-native-cleanup`，均不涉及本插件的 web seam。冒烟测试改在真实 0.3.0-rc.2 宿主包上运行。
- 0.3.0-rc.3 的 web、credentials、launch-environment 三个宿主包相对 rc.2 只有版本号变化（三个目录下仅有各 package.json 的版本号 +1，无源码改动），`WebSearchRequest`、`WebSearchProvider`、`listProviders()`、`web/providers-changed`、`registerSearchProvider()`、`searchReady()` 与 `@deepseek-ai/dsh-tool-web` 的 `readiness.ts` 全部保持 rc.2 状态，插件 `lib/` 无需改动。rc.3 的 `packages/` 非注释源码改动集中在 computer-use 与 app-cast、bundle/preset 的 `chat.patch.yml`、`tool-registry-native` 新增可选 `allow` 过滤、user-questions 超时链路、liveshare 端点分类与 extensions 的 slot/api catalog；新增 upgrade guide 为 `v0.3.0-rc.2` 下的 `chat-tools`、`computer-use-skill`、`cua-default-enabled`，均不涉及本插件的 web seam；宿主 cordis 由 4.2.0 升到 4.2.1、schemastery 由 3.20.0 升到 3.20.1，仍在 peer 的 `~4.2.0` / `~3.20.0` 范围内。冒烟测试改在真实 0.3.0-rc.3 宿主包上运行。
- 0.3.0-rc.4 的 web、credentials、launch-environment 三个宿主包相对 rc.3 只有版本号变化（三个目录下仅有各 package.json 的版本号 +1，无源码改动），`WebSearchRequest`、`WebSearchProvider`、`listProviders()`、`web/providers-changed`、`registerSearchProvider()`、`searchReady()` 与 `@deepseek-ai/dsh-tool-web` 的 `readiness.ts` 全部保持 rc.3 状态，插件 `lib/` 无需改动。rc.3 → rc.4 之间只有两个提交（release 版本号 + `fix(bash): backport optional runtime descriptions`），非清单源码改动仅 `packages/shell/tool-bash/src/index.ts` 与 `packages/client/ui-tool/src/client/tool/models/terminal-card-model.ts`，无新增 upgrade guide，均不涉及本插件的 web seam；宿主 cordis 4.2.1 / schemastery 3.20.1 仍在 peer 的 `~4.2.0` / `~3.20.0` 范围内。冒烟测试改在真实 0.3.0-rc.4 宿主包上运行。
- 0.4.0-rc.1 的 web、credentials、launch-environment 三个宿主包相对 0.3.0-rc.4 只有版本号变化，插件所依赖的源码没有改动（`packages/web/web/src`、`packages/credentials/credentials/src`、`packages/util/launch-environment/src` 的 `git diff` 为空；`web-deepseek-api/src/index.ts` 与 `tool-web/src/fetch.ts` 只有文档注释精简），`WebSearchRequest`、`WebSearchProvider`、`listProviders()`、`web/providers-changed`、`registerSearchProvider()`、`searchReady()` 与 `web.config.searchProvider` 钉住行为全部未变；`@deepseek-ai/dsh-web` 仍从 `@deepseek-ai/dsh-error` 再导出 `WebError`。插件只从 `@deepseek-ai/dsh-web` 取 `WebError`，从 `@deepseek-ai/dsh-credentials` 取 `credentialRef` 并调用 `credentials.resolve(ref)`，从 `@deepseek-ai/dsh-launch-environment` 取 `launchEnvironmentOf(ctx).get(name)`，均与 0.4.0-rc.1 的签名一致（credentials 0.4.0 只新增 `isCredentialRefName`、`credentialKey` 系列、记录类方法及 `resolveCredentialRef`/`credentialRefConfigured` 辅助函数，`resolve()` 与 `credentialRef()` 不变；launch-environment 无变化）。0.4.0-rc.1 的升级指南（v0.4.0-alpha.1 的 `cordis-associate-colon`、`cordis-event-options`、`workspace-environment`、`agent-carrier`、`auxiliary-models`，alpha.2 的 17 条，alpha.3 的 `llm-type-map-declarations`）均不涉及本插件：`lib/` 不使用带 `.` 的关联服务键，不调用 `ctx.on`/`ctx.once`（`registerSearchProvider` 内部负责 `ctx.effect` 清理），测试中唯一的 `ctx.on('web/providers-changed', fn)` 是两参形式。共享 base 仍组合 `web-search-deepseek` 且不固定 `searchProvider`，本插件 patch 显式设置 `web.searchProvider: search-mcp` 仍会钉住搜索 provider（设置页 **Automatic** 不出现），`web-deepseek-api` 行保留。宿主根 `engines.node` 为 `^24.22.3 || >=26.13.1`，本插件 `engines.node` 保持 `>=20`（`engines.node` 不参与插件兼容性闸门；闸门只看 `engines.dsh` 或 `@deepseek-ai/dsh*` peer，本插件新增的 `^0.4.0-rc.1` peer 在 `includePrerelease` 下放行 0.4.0-rc.1）。冒烟测试改在真实 0.4.0-rc.1 宿主包上运行。
- 0.4.0-rc.2 的 web、credentials、launch-environment 三个宿主包相对 0.4.0-rc.1 只有版本号变化，插件所依赖的源码没有改动（`packages/web/web/src`、`packages/credentials/credentials/src`、`packages/util/launch-environment/src` 的 `git diff` 为空；`packages/web/web/package.json` 只把版本号加一），`WebSearchRequest`、`WebSearchProvider`、`listProviders()`、`web/providers-changed`、`registerSearchProvider()`、`searchReady()` 与 `web.config.searchProvider` 钉住行为全部未变；`@deepseek-ai/dsh-web` 仍从 `@deepseek-ai/dsh-error` 再导出 `WebError`，credentials 与 launch-environment 的对外签名不变。0.4.0-rc.2 相对 rc.1 的源码改动集中在客户端 UI 与 `packages/util/file-operations/src/index.ts`（POSIX 新建文本文件默认 0644 并受 umask 约束、`writeBytes` 0600、替换保留权限、move 保留源权限位），唯一新增升级指南为 `v0.4.0-rc.2/new-text-file-permissions`，均不涉及本插件的 web seam；宿主 cordis 4.3.0 / schemastery 3.21.0 与 rc.1 相同，仍在 peer 的 `~4.3.0` / `~3.21.0` 范围内。冒烟测试改在真实 0.4.0-rc.2 宿主包上运行。
- 插件只有宿主半边：dsh 0.1.7 起设置页按插件 Config schema 自动生成表单，`dsh.client`、`./client` 导出与浏览器 bundle 均已删除。
- 插件行的 profile 配置（bundle patch + profile 覆盖）是唯一配置来源；设置页保存会重载插件实例，`apply` 收到新配置。
- 密钥字段用 `role('secret')`、引用名用 `role('credential-ref')`；解析顺序为内联 `apiKey` → DSH credentials domain → 启动环境变量。
- `tool-web.searchMaxQueries` 配置为 4，与 RC2 默认多查询能力一致。

## URL 安全策略

所有自定义 HTTP MCP 请求在联网前执行安全校验：

- 只允许 `http:` 和 `https:`，拒绝 userinfo 与非规范 IPv4 表示。
- 拒绝 localhost、环回、RFC1918 私网、链路本地、CGNAT、benchmark、文档/测试、多播、保留和广播地址。
- IPv4-mapped IPv6 先映射为 IPv4 再判断；IPv4-compatible IPv6、IPv6 ULA、link-local、NAT64/转换、Teredo、6to4、文档和保留范围同样拒绝。
- 域名会解析全部 A/AAAA 结果；任意一个结果不公开可路由时整体拒绝，DNS 等待也受同一个搜索 AbortSignal/超时约束。
- 每次搜索使用独占 Undici Agent 和预解析地址的 pinned lookup，同时保留原始 Host 与 TLS SNI，防止 DNS rebinding。
- GET、POST、DELETE 和 SSE 重连都通过同一 fetch wrapper，HTTP 重定向设置为 `error`。
- 先关闭 MCP client，再关闭本次 Agent，不共享连接池。
- 错误信息不会输出包含 CDKey 的完整 URL。

如果代理或 TUN 把公共域名解析到 `198.18.0.0/15` fake-IP，本插件会按 benchmark/test 网段安全拒绝。应让 DSH 进程获得真实公网 DNS 结果，而不是放宽策略。

## 组合覆盖

插件通过 `cordis.patch.yml`：

- 注册 `search-mcp` provider（带 rc.3 选择器元数据，设置页显示为 “Search MCP”）。
- 设置 `web.searchProvider: search-mcp`。
- 禁用 `web-search-deepseek`。
- 保持 `web_fetch` 关闭。
- 请求 `tool-web.searchMaxResults: 50` 和 `searchMaxQueries: 4`。

0.2.2-rc.4 起共享 base 不再固定搜索 provider；只有未配置 `searchProvider` 时 dsh-web 才按模型路由选择（DeepSeek 路由用 `deepseek-official`，其它路由与模型请求之外用 `deepseek-search-api`）。本插件在 `web` 行显式设置 `searchProvider: search-mcp`，因此路由默认不会生效，默认搜索固定走 MCP；设置页的 **Automatic** 只在部署未组合该能力时出现，所以本插件下搜索菜单不出现 Automatic。`web-deepseek-api` 行保留（该行没有按能力开关，且其 fetch provider 可被手动选择），`web-search-deepseek` 行按插件「替代内置搜索」的定位禁用。

RC2 的 standard、code、cordis agent preset 各自包含 `tool-web` 行，并且都省略了 `searchMaxResults` 和 `searchMaxQueries`，因此实际采用 `dsh-tool-web` 默认值 8 和 4。agent-scoped 工具会遮蔽根层同名工具，所以根层 patch 中的 50 条请求不会提高这些 shipped preset 的实际上限。验证结果上限时必须检查 session 使用的 preset，不能只依据根层 `--dump-config`。

## 验证

```powershell
npm test
npm run check
npm pack --dry-run
```

自动测试（`npm test`，23 个用例）覆盖 0.2.1-rc.4 / 0.2.2-alpha.2 / 0.2.2-rc.1 / 0.2.2-rc.3 / 0.2.2-rc.5 / 0.3.0-rc.1 / 0.3.0-rc.2 / 0.3.0-rc.3 / 0.3.0-rc.4 / 0.4.0-rc.1 / 0.4.0-rc.2 依赖锁定与宿主 config 解析、known/custom catalog 边界、provider 契约（含 rc.3 选择器元数据）与结果数上限、结果归一化、URL/DNS/pinning 安全策略，以及在真实 0.4.0-rc.2 宿主包上的插件加载、provider 注册/清单冒烟、「显式 searchProvider 钉住 vs 模型路由默认」的对比冒烟，和「钉住后每条路由都 ready、请求都进本插件」的可见性冒烟。

2026-08-30 的隔离 RC2 Web 冒烟检查确认：插件卡片可加载；默认 Tavily 行不显示链接或高级连接字段；DuckDuckGo 摘要显示“无需密钥”，展开后只有 ID、provider 和结果数；测试草稿已放弃且没有写入 settings。无密钥 DuckDuckGo stdio server 能启动并收到正确的 `duckduckgo_web_search`/`count` 调用，但当次公开搜索被 DuckDuckGo 上游异常流量检测拒绝，因此未取得可用于结果归一化验收的真实来源。

组合检查：

```powershell
dsh --profile web --dump-config |
  Select-String -Pattern "searchProvider|search-mcp|web-search-deepseek|searchMaxResults|searchMaxQueries"
```

预期至少包括：

- `web.searchProvider: search-mcp`
- `web-search-deepseek.disabled: true`
- `tool-web.disabled: false`
- `fetch: false`

实际 agent preset 的结果数和多查询上限应在隔离 profile/session 中单独验证。

## 故障排查

- `no search MCP servers configured`：在设置页添加 provider。
- `has no API key`：填写 CDKey/API key，或填写已有 credential reference。
- “凭证未配置”：引用名存在于 settings，但 credentials provider 当前找不到对应值。
- `defaultServer "x" is not configured`：默认 id 没有匹配任何服务器行。
- `URL policy` 拒绝：endpoint 非 HTTP(S)，或 DNS 结果包含本地、私有、保留/测试地址。
- stdio 启动失败：确认 Node/npm 可用，且运行环境允许 `npx` 获取或执行对应 MCP 包。
- 设置页没有 Search MCP 表单：确认 profile 中的插件行已启用（`dsh --profile <profile> --dump-config`），然后重启 DSH Web。
- 返回结果仍被截断：检查实际 agent preset 中的 `tool-web.searchMaxResults`，以及全局/单服务器 `maxResults`。

## 卸载

```powershell
dsh plugin --profile web remove @letter2025/dsh-search-mcp
```

随后重启 DSH Web。不要只禁用 `search-mcp` 行，因为 bundle 还覆盖了 `web`、`web-search-deepseek` 和 `tool-web`；完整卸载 bundle 才会恢复内置组合。

## License

MIT
