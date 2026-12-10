# 系统架构与扩展方案

## 当前实现

React + TypeScript + Vite。功能目录独立，页面通过 Store 调用 Command 服务，领域层负责状态与基本不变量，本地 Repository 负责持久化。无生产后端。依赖版本以 package-lock.json 为准。

```mermaid
flowchart LR
  UI[业务页面 features] --> Store[应用状态 app/store]
  Store --> Cmd[命令服务 data/service]
  Cmd --> Domain[领域实体与状态规则 domain]
  Store --> Repo[Repository 存储接口]
  Repo --> Local[LocalStorage 演示实现]
```

当前同步 Repository 适合单浏览器演示；接入服务端时将接口改为异步，通过请求缓存维护远端状态，Command 改为调用后端命令端点。领域类型可迁入共享 contracts 包，服务端实现同样的状态约束，避免仅依赖前端校验。

## 推荐生产形态

优先采用模块化单体：Web 管理端、外部供应商门户、应用 API、PostgreSQL、对象存储及后台任务 Worker。按 Story / Case / Company / Evidence / Identity / Audit / Integration 划分模块。只有出现独立伸缩或组织边界后再拆分服务。

```mermaid
flowchart TB
  Web[内部管理端] --> API[应用 API / 身份与数据范围校验]
  Supplier[外部供应商门户] --> API
  API --> Story[Story 模块]
  API --> Cases[Case 模块]
  API --> Master[Company 主数据]
  API --> Evidence[文件与证据模块]
  Story --> DB[(PostgreSQL)]
  Cases --> DB
  Master --> DB
  Evidence --> Objects[(对象存储)]
  API --> Audit[审计事件]
  Audit --> DB
  API --> Outbox[(事务 Outbox)]
  Outbox --> Worker[集成与通知 Worker]
  Worker --> SAP[SAP]
  Worker --> Logistics[Logistics]
  Worker --> Notifications[邮件 / Teams]
```

## 实体关系

```mermaid
erDiagram
  PROJECT ||--o{ STORY : contains
  STORY ||--o{ CHAIN_NODE : defines
  COMPANY ||--o{ CHAIN_NODE : supplies
  CHAIN_NODE ||--o{ CHAIN_NODE : upstream
  STORY ||--o{ TRACE_CASE : owns
  CHAIN_NODE ||--o{ TRACE_CASE : investigated_by
  TRACE_CASE ||--o{ EVIDENCE : collects
  STORY ||--o{ EVIDENCE : includes_internal_exhibits
  STORY ||--o{ COMMENT : discusses
  TRACE_CASE ||--o{ COMMENT : discusses
  STORY ||--o{ AUDIT_EVENT : changes
  TRACE_CASE ||--o{ AUDIT_EVENT : changes
```

生产表建议采用 UUID 主键与独立展示编号，Story 编号用数据库序列或事务分配；本地按最大编号递增仅适合单用户演示。所有业务表增加 organization_id、created_by、created_at、updated_at、version。生产数据库可按明确外键分别存放 Story/Case 评论与文件关系，避免任意 object_type/object_id 失去参照完整性。

关键约束：

- Company 的规范化名称/简称唯一范围需业务确认，再建立数据库唯一索引。
- Case 的 story_id、chain_node_id 必须属于同一 Story；节点/批次重复策略确认后落唯一约束。
- 提交 Story、生成编号、写入审计事件和 Outbox 应在同一事务完成。
- 采用乐观锁 version 防止多个用户覆盖；POST 命令支持 Idempotency-Key 防重复提交。
- Complete 为终态；若需要重开，新增独立权限与审批流程，不直接改变现有规则。
- Graph 若升级为 DAG，应使用独立 chain_edges 表，并校验无环、物料一致性与既有 Case 引用保护。

## API 起点（建议契约，尚未实现）

| 方法     | 路径                                         | 行为                        |
| -------- | -------------------------------------------- | --------------------------- |
| GET      | /api/v1/stories?q=&status=&page=&pageSize=10 | 范围内查询，ETD 倒序        |
| POST     | /api/v1/stories                              | 建立草稿                    |
| PATCH    | /api/v1/stories/:id                          | version 条件更新            |
| POST     | /api/v1/stories/:id/submit                   | 完整校验、状态变更、Outbox  |
| POST     | /api/v1/stories/:id/complete                 | 核验完成条件、终态锁定      |
| GET/POST | /api/v1/stories/:id/cases                    | 查看/创建具体节点与批次调查 |
| POST     | /api/v1/cases/:id/actions                    | 按确认后的工作流执行命令    |
| GET/POST | /api/v1/companies                            | 主数据查询/维护             |
| POST     | /api/v1/evidence/uploads                     | 授权、预签名上传与扫描      |
| GET/POST | /api/v1/stories/:id/comments                 | 对象权限内查询/评论         |
| GET      | /api/v1/stories/:id/events                   | Story 自身的业务变化        |

错误统一为 `{ code, message, fieldErrors, requestId }`。分页统一为 `{ items, page, pageSize, total }`。时间使用 ISO 8601 UTC 存储，展示按用户时区转换。当前 UI 使用 Asia/Shanghai。

## 身份、权限与审计

认证在服务端或身份提供方完成。所有查询和命令同时检查角色、功能权限、数据范围及对象状态；供应商仅能访问明确授权的 Case / 文件。禁止通过前端隐藏菜单充当权限校验。当前 fixed currentActor 仅用于演示，必须在生产替换。

审计写入服务端追加日志，记录操作者、请求、对象、旧值、新值和时间；普通用户无修改权限。评论与审计事件分开，不将保存草稿/自动刷新大量写入业务动态。Case 业务事件只进入 Case，Story 仅记录自身状态变化。

密码重置、复杂度、历史密码、登录锁定/过期策略按原文及组织身份策略落实，不在本地存储密码。组织安全策略由后端统一执行。

## 外部系统和文件

`src/data/ports.ts` 定义集成边界。由服务端 Adapter 持有凭据，不向浏览器暴露密钥。Worker 应支持重试、指数退避、死信和人工重放；通过外部对象 ID + 版本实现同步幂等性。

文件使用短期预签名地址，上传后核验 MIME、大小、哈希并扫描；通过后关联业务对象。证据版本与审核结论独立管理。Trace Chart、Chain Map 报告及 Sync to Story 应由可重试任务生成，并保留来源与版本。

## 阶段划分与验收

1. 当前：模块外壳、主实体、状态约束、本地持久化、基础可交互流程。
2. 业务闭环：数据库迁移、API、身份与数据权限、文件证据、完整 Case 工作流；验证并发、越权和失败恢复。
3. 集成：SAP/Logistics、通知、不可篡改审计；验证幂等、超时、重试与权限继承。
4. 深化：图编辑、Trace Chart、归档导出、供应商门户、自动化部署与监控。

当前测试覆盖核心状态、非法转换、重复 Case、节点关联、终态只读、主数据重复、评论与审计边界。浏览器验收覆盖页面与主流程。未进行生产权限、真实外部接口或大规模负载验证。

## Story 扩展（2026-12-08）

- `domain/story.ts`：原材料去重、按成分和企业 ID 分组、地图生成及分步字段校验。保留节点 ID，避免范围变更时丢失同一链的配置。
- `data/storySource.ts`：明确隔离的 Logistics / SAP 示例适配器，可替换为按用户数据范围查询的后端 API。
- `data/files.ts`：文件元数据与二进制分离，IndexedDB 持久化实际文件。ExcelJS 按需加载，主页面不预先下载工作簿解析包。生产用对象存储替换此边界。
- Story 新增 `rawMaterials`、`files`、`supplyCompanyId`、`eta`、`storyNo`；ChainNode 新增 `chainId`、`rawIds`、`traders`。字段为可选以兼容旧的浏览器记录。
- `saveStory` 将保存与正式提交纳入单次命令，校验失败时数据库不改变。旧数据保留原始主键，新建采用 UUID 内部标识，提交后产生单独展示编号。
- `StoryParts.tsx` 共享原材料表、文件操作、供应链编辑与实时地图；创建页和详情页使用同一模型。`controls.tsx` 提供自定义 Select、DateInput 和 ConfirmDialog。

已知边界：文件二进制写入与 Story 元数据不构成跨 IndexedDB / localStorage 事务；取消文件替换可能留下未引用的本地 Blob，后端落地时需临时文件清理任务。大工作簿解析尚未放入 Worker，100 MB 为上传上限，不代表已完成最大体积性能测试。
