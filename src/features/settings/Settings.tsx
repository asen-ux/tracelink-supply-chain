import { t } from "../../i18n";
import {
  Database,
  ShieldCheck,
  Plug,
  Server,
  ArrowRight,
  FileText,
} from "lucide-react";
import { PageHeading } from "../../components/ui";
export function SettingsPage() {
  return (
    <>
      <PageHeading
        eyebrow={t("SYSTEM & INTEGRATIONS")}
        title={t("系统与集成")}
        description={t("从可运行的业务框架，逐步扩展为完整的溯源系统。")}
      />
      <div className="system-banner">
        <ShieldCheck size={28} />
        <div>
          <h3>{t("本地演示工作区")}</h3>
          <p>
            {t(
              "当前以 Internal Audit 角色演示，数据仅保存在此浏览器。尚未连接生产系统。 ",
            )}
          </p>
        </div>
        <span className="badge amber">{t("DEMO")}</span>
      </div>
      <div className="integration-grid">
        {[
          {
            icon: Database,
            title: "Logistics",
            desc: "项目、PO、Shipment、统筹箱单与报关信息",
            status: "待接入",
            items: [
              "项目与运输计划联动",
              "获取最新已同步箱单",
              "切换来源时确认并清空派生数据",
            ],
          },
          {
            icon: Server,
            title: "SAP",
            desc: "BOM、物料目录与物料批次",
            status: "待接入",
            items: [
              "BOM 文件与结构解析",
              "原材料范围映射",
              "批次与采购信息查询",
            ],
          },
          {
            icon: ShieldCheck,
            title: "身份与权限",
            desc: "账号、角色、功能权限及数据范围",
            status: "待接入",
            items: [
              "企业 SSO / 密码策略",
              "服务端权限与数据范围校验",
              "Internal / External User 隔离",
            ],
          },
          {
            icon: Plug,
            title: "通知与文件",
            desc: "邮件、Teams、证据文件及审计日志",
            status: "待接入",
            items: [
              "提交与任务变更通知",
              "对象存储、签名下载与文件核验",
              "不可篡改的服务端审计记录",
            ],
          },
        ].map((item) => (
          <div className="panel integration-card" key={item.title}>
            <span className="integration-icon">
              <item.icon size={24} />
            </span>
            <div className="integration-title">
              <h3>{t(item.title)}</h3>
              <span className="tag">{t(item.status)}</span>
            </div>
            <p>{t(item.desc)}</p>
            <ul>
              {item.items.map((s) => (
                <li key={s}>
                  <ArrowRight size={13} />
                  {t(s)}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="panel padded">
        <h3>
          <FileText size={17} />
          {t("扩展路径 ")}
        </h3>
        <div className="roadmap">
          <div>
            <span>{t("01")}</span>
            <strong>{t("业务骨架")}</strong>
            <p>{t("模块导航、实体关系、基础工作流与本地演示")}</p>
            <b>{t("当前版本")}</b>
          </div>
          <div>
            <span>{t("02")}</span>
            <strong>{t("真实业务闭环")}</strong>
            <p>{t("后端 API、数据库、企业登录与证据文件管理")}</p>
          </div>
          <div>
            <span>{t("03")}</span>
            <strong>{t("企业系统集成")}</strong>
            <p>{t("SAP / Logistics 对接、通知与完整审计")}</p>
          </div>
          <div>
            <span>{t("04")}</span>
            <strong>{t("深化追溯能力")}</strong>
            <p>{t("复杂链路编辑、Trace Chart、报告导出与供应商门户")}</p>
          </div>
        </div>
      </div>
    </>
  );
}
