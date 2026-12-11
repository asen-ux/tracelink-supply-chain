# TraceLink · 供应链溯源平台

根据 Chrome 中的飞书文档《溯源系统详细设计1203》搭建的可运行系统框架。当前版本为本地演示管理端，**不是已接入企业数据的生产系统**。

## 在线访问与部署

- 网站：[TraceLink](https://asen-ux.github.io/tracelink-supply-chain/)，无需登录即可访问。
- 公开源码：[asen-ux/tracelink-supply-chain](https://github.com/asen-ux/tracelink-supply-chain)。

网站通过 GitHub Pages 发布。推送到 `main` 后，`.github/workflows/pages.yml` 会安装依赖、运行测试、构建并发布；也可在 GitHub Actions 中手动运行。仓库的 Settings → Pages → Source 使用 GitHub Actions。

Pages 构建设置 `BASE_PATH=/tracelink-supply-chain/`，确保子目录内的静态资源正确加载。页面使用 hash 路由，详情页链接可直接打开和刷新。本地开发默认仍使用 `/`。网站中的演示数据只保存在访问者自己的浏览器中。

## 运行

需要 Node.js 24+。

```sh
npm ci
npm run dev
```

访问 http://127.0.0.1:5173 。默认端口占用时，以 Vite 输出为准。

```sh
npm test           # 业务流程、状态约束与数据隔离测试
npm run build     # TypeScript 检查与生产打包
npm run preview   # 本地预览生产构建
```

## 已实现

- 工作台：由当前数据计算的指标、待办、报告和动态。
- Story：搜索、状态筛选、ETD 倒序、分页、CSV 导出、三步创建、联动表单、原材料批次、文件操作、Tier / Trader、状态相关编辑、提交与完成。
- Case：按 Story 节点和批次创建、基础演示状态流转、详情、独立动态及评论。
- Supply Chain Map：按 Tier 展示供应商和供给关系，导出关系 CSV。
- Supply Company：完整中英文字段、必填/名称与简称重复校验、列表与详情。
- 协作：按对象、事件、操作者/内容和日期筛选动态；Story / Case 分开记录。
- 完成约束：关联 Case 均归档后允许完成，完成后 Story 及关联 Case 只读。
- 响应式布局、键盘操作、弹窗焦点约束、空状态及错误反馈。

## 数据与边界

演示数据保存在当前浏览器的 `localStorage` 中（键 `tracelink.demo.v1`），刷新可保留，不会跨浏览器或设备同步。包含明确标为演示的示例公司与项目，不表示真实企业关系。

当前角色固定为 Internal Audit。页面与业务规则不替代服务端身份验证。SAP、Logistics、云端文件证据、邮件/Teams、登录和真实权限校验均尚未连接。本地 .xlsx 文件上传、解析、预览与下载已实现，文件二进制保存在 IndexedDB（tracelink.files）。Case 的“收集 → 审核 → 归档”是可替换的演示流程；原文未提供可核对的完整 Case 状态定义。Story 完成条件暂采用关联 Case 全部归档，不代表合规审核完成。

## 扩展入口

```text
src/
  app/               应用外壳、路由和状态提供器
  components/        共享基础组件
  domain/            实体类型与状态规则
  data/
    service.ts       命令入口（创建、状态流转、评论）
    repository.ts    本地存储适配器接口及实现
    ports.ts         SAP、Logistics、文件和通知接口预留
    seed.ts          演示数据
  features/          按业务域划分的页面
docs/
  architecture.md    系统分层、实体关系与后端扩展方案
  requirements.md    来源、需求映射及待确认范围
tests/               业务规则测试
```

扩展顺序建议：后端 API + PostgreSQL → 身份与数据权限 → 对象存储与证据闭环 → Logistics/SAP → 通知、审计、报告和供应商门户。先采用模块化单体，避免在业务尚未稳定时过早拆分微服务。

## 界面语言

默认英文，使用需求文档中的英文模块、字段和状态名称。仅保留全局页面右上角的 **EN / 中文** 切换入口，弹窗等其他位置不再提供独立开关；刷新后保留选择。翻译文件为 `src/i18n/en.ts`；语言状态及动态文案由 `src/i18n/index.ts` 管理。表单值、筛选值与业务记录不因语言切换而重置。
