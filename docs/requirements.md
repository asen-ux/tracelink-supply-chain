# 需求来源与实现边界

来源：[溯源系统详细设计1203](https://my.feishu.cn/wiki/GNoHwzz3zivEN9k4c6pcXI1Pnqb)。通过 Chrome 阅读创建流程、数据来源/去重规则、状态权限矩阵、列表及基础数据章节；本次实现记录更新于 2026-12-08。源文档未作修改。

## Story 创建与详情

| 范围         | 文档规则与实现                                                                                                                                                                                                                                                                                                       |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Project Info | Project Name 可搜索选择；PO# Voltage 按项目联动；Supply Company 自动展示；Shipment 按 PO 联动；PL 自动只读；Shipment B/L 必填；Entry No. 选填并可按提单匹配；Story Type 默认 Product，可选 BOM。ETD/ETA 在列表与详情展示，不要求创建时手填。                                                                         |
| 数据来源变更 | Project / PO / Shipment 改变后清空派生文件、原材料与地图。有配置时先弹 Confirm Data Refresh，Cancel 保留全部当前值。                                                                                                                                                                                                 |
| 文件         | Packing List / SAP Material Supplier File；Get Raw Material List、Preview、Download、Upload 替换。单个 .xlsx、最大 100 MB，ExcelJS 解析和生成真实工作簿。上传内容存本机 IndexedDB。                                                                                                                                  |
| 原材料       | Material Code、Material Batch、Material Description、Tier 1 Supplier Name、Receipt Date。Code + Batch 去重，Receipt Date / Code 升序，每页 10 条，勾选范围。创建过程中不提供搜索或过滤。                                                                                                                             |
| Map          | 所选原材料按 Main Ingredient + Tier 1 Supplier Company ID 分组。Tier 1 来自源文件不可手工换企业；可展开对应物料明细。新增连续 Tier、为各 Tier 添加多个有序 Trader、同 Tier Trader 去重、同路径供应商不能重复。新增 Tier 必须填公司；删除中间 Tier 会确认并级联删除后续层及 Trader。View Map 展示尚未保存的实时配置。 |
| Save         | 直接保存不完整 Draft，重复编辑保留同一内部 ID，返回列表。                                                                                                                                                                                                                                                            |
| Submit       | 项目信息 → 文件/原材料 → Map 顺序校验，定位并突出第一个错误；成功分配独立 TS26 展示编号，进入 Pending Create Case 并返回列表。                                                                                                                                                                                       |
| 详情         | Project Info、Raw Material List / 文件、Supply Chain Map、Internal Exhibits、Cases、Updates & Comments。                                                                                                                                                                                                             |
| 状态操作     | Draft：Edit / Submit / Delete Story；Pending：Edit / Create Case；Ongoing：Edit Map / Complete / Upload、Delete Internal Exhibits；Complete：查看、下载，不显示写操作。                                                                                                                                              |
| Ongoing 编辑 | 被 Case 引用的节点不可编辑/删除；项目及原材料锁定，可编辑无 Case 的后续节点与 Trader。服务层重复验证节点引用保护。                                                                                                                                                                                                   |
| 原生组件替换 | 全站原生 select、date input、window.confirm 已移除。统一搜索下拉、应用内日历、确认对话框及复选框外观。文件输入由应用内按钮/拖拽区域触发；选择本地文件时浏览器仍使用安全文件选择器。                                                                                                                                  |
| 语言         | 英文默认，EN / 中文切换保留表单内容。需求里的英文名称保留；用户文件与自由文本不擅自翻译。                                                                                                                                                                                                                            |

## 已识别的文档冲突

- Step 4 Save 明确写“不校验 Project，直接保存草稿”，后文状态定义仍写“Project Info 必填项校验通过”。按具体操作步骤执行：Save 不校验，Submit 完整校验。
- 一般背景描述 Story 不处理批次，但新的 Raw Material Table / Map 规则明确按 Material Code + Material Batch 关联。采用较具体的创建规则；Case 仍独立保存其调查批次。

## 当前实现边界

这是可运行的本地系统框架，当前固定 Internal Audit 演示身份。项目、PO、Shipment、SAP 原材料由明确标记的 demo adapter 提供；真实 Logistics/SAP API、范围授权、登录与服务端校验待接入。外部接口没有真实请求，邮件/Teams 没有发送。

真实导入/下载适用于本地 .xlsx 工作簿，源文件替换会重新解析 SAP 材料表。企业工作簿如列名与已识别别名不同，需要在 `files.ts` 增加映射。Internal Exhibits 当前提供 .xlsx 本地附件流程，完整附件类型、分类、审核与版本仍须补齐。文件未上传到云端。

既有旧演示 Story 保留原数据，不凭空补造历史文件及批次。新建或重新导入的 Story 可使用完整明细页。多用户编号、防并发覆盖、文件审计、持久删除回收与权限需在后端实现。当前只有单浏览器本地持久化。

Case 创建/归档仍使用已有演示流程；Create Case 全量批次生成、完整证据闭环、Trace Chart、Sync to Story 及通知队列不在本次前端扩展中。Story 的最终 Complete 条件未在已读取内容中具体列全，暂保留“所有关联 Case 已归档”，确认对话框明确显示此限制。

## 验证

自动测试覆盖不完整草稿、幂等保存、提交失败原子性、编号、文件前置条件、材料去重/分组、层级连续性、重复企业/Trader、Tier 1 来源一致性、Case 节点锁定、终态保护及真实 .xlsx 解析往返。

浏览器验证创建字段联动、Entry No. 匹配、原材料分页、Excel 预览、Tier/Trader 选择、Submit 错误定位、View Map、刷新 Cancel 保留、提交返回列表与编号、详情页面。最终运行结果见交付说明。
