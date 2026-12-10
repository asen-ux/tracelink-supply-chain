import { t, useLocale } from "../i18n";
import { LanguageSwitch } from "../i18n/LanguageSwitch";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  FileText,
  GitBranch,
  Network,
  Building2,
  Activity,
  Settings,
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
  ArrowUpRight,
  HelpCircle,
  Leaf,
  ShieldCheck,
} from "lucide-react";
import { useStore } from "./store";
import { Avatar, Empty, Modal } from "../components/ui";
import { Dashboard } from "../features/dashboard/Dashboard";
import { StoriesPage, StoryDetail } from "../features/stories/Stories";
import { StoryWizard } from "../features/stories/StoryWizard";
import { CasesPage, CaseDetail, CaseForm } from "../features/cases/Cases";
import { CompaniesPage } from "../features/companies/Companies";
import { NetworkPage } from "../features/network/Network";
import { ActivityPage } from "../features/activity/Activity";
import { SettingsPage } from "../features/settings/Settings";
const nav = [
  { id: "dashboard", label: "工作台", en: "Overview", icon: LayoutDashboard },
  { id: "stories", label: "溯源报告", en: "Stories", icon: FileText },
  { id: "cases", label: "溯源 Case", en: "Cases", icon: GitBranch },
  { id: "network", label: "供应链地图", en: "Supply Chain Map", icon: Network },
  {
    id: "companies",
    label: "供应商管理",
    en: "Supply Company",
    icon: Building2,
  },
  {
    id: "activity",
    label: "协作动态",
    en: "Updates & Comments",
    icon: Activity,
  },
];
export function App() {
  const locale = useLocale();
  const { db } = useStore();
  const [route, setRoute] = useState(location.hash.slice(2) || "dashboard");
  const [collapsed, setCollapsed] = useState(false);

  const [caseModal, setCaseModal] = useState<string | null>(null);
  const [help, setHelp] = useState(false);
  const [toast, setToast] = useState("");
  useEffect(() => {
    const listener = () => {
      setRoute(location.hash.slice(2) || "dashboard");
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", listener);
    return () => window.removeEventListener("hashchange", listener);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const timeout = setTimeout(() => setToast(""), 4000);
    return () => clearTimeout(timeout);
  }, [toast]);
  const [page, id, action] = route.split("/");
  const active = nav.find((n) => n.id === page);
  const saved = (id: string, type: "stories" | "cases") => {
    setCaseModal(null);
    location.hash = `/${type}/${id}`;
    setToast(
      type === "stories" ? "Story 已保存，可继续提交。" : "Case 已创建。",
    );
  };
  let content;
  switch (page) {
    case "dashboard":
      content = <Dashboard onCreate={() => (location.hash = "/stories/new")} />;
      break;
    case "stories":
      content =
        id === "new" || action === "edit" ? (
          <StoryWizard
            key={id}
            initial={
              id === "new" ? undefined : db.stories.find((s) => s.id === id)
            }
            onClose={() => {
              location.hash = "/stories";
            }}
            onSaved={() => {
              location.hash = "/stories";
              setToast("Story saved successfully.");
            }}
          />
        ) : id ? (
          <StoryDetail key={id} id={id} onCreateCase={setCaseModal} />
        ) : (
          <StoriesPage onCreate={() => (location.hash = "/stories/new")} />
        );
      break;
    case "cases":
      content = id ? (
        <CaseDetail key={id} id={id} />
      ) : (
        <CasesPage onCreate={() => setCaseModal("")} />
      );
      break;
    case "network":
      content = <NetworkPage />;
      break;
    case "companies":
      content = <CompaniesPage selectedId={id} />;
      break;
    case "activity":
      content = <ActivityPage />;
      break;
    case "settings":
      content = <SettingsPage />;
      break;
    default:
      content = (
        <Empty
          title={t("页面不存在")}
          description={t("请从左侧导航选择业务模块。")}
        />
      );
  }
  return (
    <div className={`app-shell ${collapsed ? "collapsed" : ""}`}>
      <aside className="sidebar">
        <a href="#/dashboard" className="brand">
          <span className="brand-symbol">
            <Network size={22} />
          </span>
          <span>
            {t("TraceLink")}
            <small>{t("供应链溯源平台")}</small>
          </span>
        </a>
        <div className="workspace-label">
          <span className="workspace-icon">{t("T")}</span>
          <div>
            {t("企业工作空间")}
            <small>{t("Traceability Team")}</small>
          </div>
          <ShieldCheck size={16} />
        </div>
        <div className="nav-heading">{t("工作空间")}</div>
        <nav>
          {nav.map((item) => (
            <a
              href={`#/${item.id}`}
              title={t(item.label)}
              aria-label={t(item.label)}
              className={page === item.id ? "active" : ""}
              key={item.id}
            >
              <item.icon size={19} />
              <span>{locale === "en" ? item.en : item.label}</span>
              {t(
                item.id === "stories" && <small>{t(db.stories.length)}</small>,
              )}
              {t(
                item.id === "cases" &&
                  db.cases.some((c) => c.status === "review") && (
                    <i className="nav-dot" />
                  ),
              )}
            </a>
          ))}
        </nav>
        <div className="nav-bottom">
          <div className="sidebar-note">
            <Leaf size={20} />
            <strong>{t("透明 · 可信 · 可追溯")}</strong>
            <p>{t("连接每一环，让源头可见。")}</p>
            <a href="#/network">
              {t("探索供应链 ")}
              <ArrowUpRight size={14} />
            </a>
          </div>
          <a
            href="#/settings"
            className={`settings-link ${page === "settings" ? "active" : ""}`}
          >
            <Settings size={19} />
            <span>{t("系统与集成")}</span>
          </a>
          <button className="help-link" onClick={() => setHelp(true)}>
            <HelpCircle size={19} />
            <span>{t("使用指南")}</span>
            <ArrowUpRight size={14} />
          </button>
          <div className="sidebar-version">
            <span className="tiny-dot" />
            <span>{t("框架预览 v0.1")}</span>
            <button
              className="icon-button"
              aria-label={t(collapsed ? "展开导航" : "收起导航")}
              onClick={() => setCollapsed(!collapsed)}
            >
              {t(
                collapsed ? (
                  <PanelLeftOpen size={16} />
                ) : (
                  <PanelLeftClose size={16} />
                ),
              )}
            </button>
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumb">
            {t("工作空间")}
            <span>{t("/")}</span>
            <strong>{t(active?.label || "系统与集成")}</strong>
            {t(
              id && (
                <>
                  <span>{t("/")}</span>
                  <span className="mono">
                    {t(
                      page === "stories"
                        ? id === "new"
                          ? "Create Story"
                          : db.stories.find((s) => s.id === id)?.storyNo ||
                            (id.startsWith("TS") ? id : "Draft")
                        : id,
                    )}
                  </span>
                </>
              ),
            )}
          </div>
          <div className="topbar-right">
            <LanguageSwitch />
            <span className="demo-indicator">
              <i />
              {t("演示工作区 ")}
            </span>
            <div className="header-divider" />
            <button
              className="profile-button"
              onClick={() => {
                location.hash = "/settings";
              }}
            >
              <Avatar name={t("陈悦")} />
              <span>
                <strong>{t("陈悦")}</strong>
                <small>{t("Internal Audit")}</small>
              </span>
              <ChevronDown size={14} />
            </button>
          </div>
        </header>
        <main>
          {t(content)}
          <footer className="page-footer">
            <span>{t("TraceLink · 让供应链更透明")}</span>
            <span>
              {t("本地演示数据 ")}
              <span>{t("·")}</span>
              {t(" 数据保存在当前浏览器 ")}
            </span>
          </footer>
        </main>
      </div>
      {t(" ")}
      {t(
        caseModal !== null && (
          <CaseForm
            storyId={caseModal || undefined}
            onClose={() => setCaseModal(null)}
            onSaved={(id) => saved(id, "cases")}
          />
        ),
      )}
      {t(" ")}
      {t(
        toast && (
          <div className="toast" role="status">
            <ShieldCheck size={18} />
            {t(toast)}
          </div>
        ),
      )}
      {t(
        help && (
          <Modal title={t("开始使用 TraceLink")} onClose={() => setHelp(false)}>
            <div className="modal-body">
              <ol className="help-steps">
                <li>
                  <strong>{t("维护供应商")}</strong>
                  <p>{t("在供应商管理中录入中英文名称、角色与物料关系。")}</p>
                </li>
                <li>
                  <strong>{t("创建 Story")}</strong>
                  <p>
                    {t("填写项目与运输信息，选择物料范围并配置供应链节点。")}
                  </p>
                </li>
                <li>
                  <strong>{t("提交并创建 Case")}</strong>
                  <p>{t("提交 Story 后，按节点和批次创建 Case。")}</p>
                </li>
                <li>
                  <strong>{t("推进与完成")}</strong>
                  <p>
                    {t(
                      "演示 Case 审核、归档及 Story 完成，查看各自动态并添加备注。 ",
                    )}
                  </p>
                </li>
              </ol>
              <div className="info-note">
                {t(
                  "SAP、Logistics、真实登录、文件上传及通知尚未接入。请在“系统与集成”查看后续扩展范围。 ",
                )}
              </div>
            </div>
          </Modal>
        ),
      )}
    </div>
  );
}
