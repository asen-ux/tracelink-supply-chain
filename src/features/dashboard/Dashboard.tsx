import { t, getIntlLocale } from "../../i18n";
import {
  ArrowUpRight,
  ArrowRight,
  FileText,
  GitBranch,
  Building2,
  CheckCheck,
  Clock3,
  Plus,
  Network,
} from "lucide-react";
import { useStore } from "../../app/store";
import {
  PageHeading,
  Metric,
  Status,
  Avatar,
  SectionLink,
} from "../../components/ui";
import { ActivityList } from "../activity/Activity";
export function Dashboard({ onCreate }: { onCreate: () => void }) {
  const { db } = useStore();
  const pending = db.stories.filter((s) => s.status === "pending");
  const reviewing = db.cases.filter((c) => c.status === "review");
  const done = db.stories.filter((s) => s.status === "complete").length;
  const active = db.stories.filter((s) => s.status === "ongoing").length;
  return (
    <>
      <PageHeading
        eyebrow={t("WORKSPACE OVERVIEW")}
        title={t("工作台")}
        description={t("让每一条供应链，都清晰可溯。")}
      >
        <span className="date-label">
          <span className="tiny-dot" />
          {t(
            new Intl.DateTimeFormat(getIntlLocale(), {
              timeZone: "Asia/Shanghai",
              year: "numeric",
              month: "long",
              day: "numeric",
              weekday: "long",
            }).format(new Date()),
          )}
        </span>
        <button className="button primary" onClick={onCreate}>
          <Plus size={17} />
          {t("新建 Story ")}
        </button>
      </PageHeading>
      <div className="welcome-banner">
        <div className="welcome-content">
          <span className="banner-kicker">
            <span />
            {t("连接供应链，建立信任 ")}
          </span>
          <h2>
            {t("从源头到交付， ")}
            <br />
            {t("看见完整的故事。 ")}
          </h2>
          <p>
            {t("汇聚供应链关系、溯源证据与团队协作， ")}
            <br className="desktop-break" />
            {t("让复杂的追溯过程井然有序。 ")}
          </p>
          <a href="#/network">
            {t("探索供应链地图 ")}
            <ArrowUpRight size={16} />
          </a>
        </div>
        <div className="banner-art" aria-hidden="true">
          <div className="art-orbit orbit-one" />
          <div className="art-orbit orbit-two" />
          <div className="art-line line-one" />
          <div className="art-line line-two" />
          <div className="art-line line-three" />
          <div className="art-node node-one">
            <Building2 />
            <span>{t("原材料")}</span>
          </div>
          <div className="art-node node-two">
            <GitBranch />
            <span>{t("加工制造")}</span>
          </div>
          <div className="art-node node-three">
            <CheckCheck />
            <span>{t("可信交付")}</span>
          </div>
          <div className="art-center">
            <Network size={35} />
          </div>
          <span className="art-caption">{t("EVERY CONNECTION COUNTS")}</span>
        </div>
      </div>
      <div className="metrics">
        <Metric
          label={t("全部溯源报告")}
          value={db.stories.length}
          caption={t("覆盖所有项目的溯源任务")}
          icon={<FileText size={19} />}
        />
        <Metric
          label={t("正在追溯")}
          value={active}
          caption={t(
            `${db.cases.filter((c) => c.status !== "archived").length} 个 Case 正在推进`,
          )}
          icon={<GitBranch size={19} />}
          accent
        />
        <Metric
          label={t("待处理任务")}
          value={pending.length + reviewing.length}
          caption={t(`${pending.length} 个 Story 待创建 Case`)}
          icon={<Clock3 size={19} />}
        />
        <Metric
          label={t("已完成报告")}
          value={done}
          caption={t(
            `报告完成率 ${Math.round((done / db.stories.length) * 100) || 0}%`,
          )}
          icon={<CheckCheck size={19} />}
        />
      </div>
      <div className="dashboard-columns">
        <div className="panel recent-panel">
          <div className="panel-heading">
            <h3>
              {t("近期溯源报告 ")}
              <span className="count">{t(db.stories.length)}</span>
            </h3>
            <SectionLink to="stories">{t("查看全部")}</SectionLink>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>{t("项目 / Story 编号")}</th>
                  <th>{t("Story Status")}</th>
                  <th>{t("计划离港")}</th>
                  <th>{t("负责人")}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {[...db.stories]
                  .sort((a, b) => b.etd.localeCompare(a.etd))
                  .slice(0, 5)
                  .map((s) => (
                    <tr key={s.id}>
                      <td>
                        <a className="project-link" href={`#/stories/${s.id}`}>
                          {t(s.project)}
                        </a>
                        <div className="cell-sub">
                          {t(
                            s.storyNo ||
                              (s.id.startsWith("TS") ? s.id : "Draft"),
                          )}
                          <span>{t("·")}</span>
                          {t(s.po)}
                        </div>
                      </td>
                      <td>
                        <Status status={s.status} />
                      </td>
                      <td className="date-cell">{t(s.etd)}</td>
                      <td>
                        <span className="person">
                          <Avatar name={t(s.owner)} small />
                          {t(s.owner)}
                        </span>
                      </td>
                      <td>
                        <a
                          className="row-arrow"
                          aria-label={t(`查看 ${s.id}`)}
                          href={`#/stories/${s.id}`}
                        >
                          <ArrowUpRight size={17} />
                        </a>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="panel todo-panel">
          <div className="panel-heading">
            <h3>
              {t("需要关注 ")}
              <span className="attention-dot" />
            </h3>
            <span className="subtle">
              {t(pending.length + reviewing.length)}
              {t(" 项待办 ")}
            </span>
          </div>
          <div className="todo-body">
            {pending.slice(0, 2).map((s) => (
              <a className="todo-item" href={`#/stories/${s.id}`} key={s.id}>
                <span className="todo-icon amber">
                  <GitBranch size={17} />
                </span>
                <div>
                  <strong>{t("创建溯源 Case")}</strong>
                  <p>{t(s.project)}</p>
                  <small>
                    {t(s.storyNo || (s.id.startsWith("TS") ? s.id : "Draft"))}
                    {t(" · 已提交")}
                  </small>
                </div>
                <ArrowRight size={15} />
              </a>
            ))}
            {reviewing.slice(0, 1).map((c) => (
              <a className="todo-item" href={`#/cases/${c.id}`} key={c.id}>
                <span className="todo-icon blue">
                  <FileText size={17} />
                </span>
                <div>
                  <strong>{t("审核供应商资料")}</strong>
                  <p>
                    {t(
                      db.companies.find((s) => s.id === c.companyId)
                        ?.chineseAbbreviation,
                    )}
                  </p>
                  <small>
                    {t(c.id)}
                    {t(" · 待审核")}
                  </small>
                </div>
                <ArrowRight size={15} />
              </a>
            ))}
            {t(
              !pending.length && !reviewing.length && (
                <p className="muted">{t("所有待办已处理。")}</p>
              ),
            )}
          </div>
          <div className="todo-footer">
            <span className="tiny-dot" />
            {t("清晰分工，让溯源持续向前 ")}
          </div>
        </div>
      </div>
      <div className="dashboard-columns bottom-grid">
        <div className="panel">
          <div className="panel-heading">
            <h3>{t("最近动态")}</h3>
            <SectionLink to="activity">{t("全部动态")}</SectionLink>
          </div>
          <div className="padded activity-compact">
            <ActivityList items={db.activities.slice(0, 3)} />
          </div>
        </div>
        <div className="panel coverage-panel">
          <div className="panel-heading">
            <h3>{t("供应链网络")}</h3>
            <Network size={17} className="muted" />
          </div>
          <div className="coverage-numbers">
            <div>
              <strong>{t(db.companies.length)}</strong>
              <span>{t("供应链企业")}</span>
            </div>
            <div>
              <strong>
                {t(new Set(db.companies.map((c) => c.country)).size)}
              </strong>
              <span>{t("覆盖国家 / 地区")}</span>
            </div>
          </div>
          <div className="country-bars">
            {["中国", "智利", "澳大利亚"].map((c, i) => (
              <div key={c}>
                <span>{t(c)}</span>
                <div>
                  <i
                    style={{
                      width: `${(db.companies.filter((x) => x.country === c).length / db.companies.length) * 100}%`,
                      opacity: 1 - i * 0.2,
                    }}
                  />
                </div>
                <b>{t(db.companies.filter((x) => x.country === c).length)}</b>
              </div>
            ))}
          </div>
          <a className="network-link" href="#/companies">
            {t("管理供应商网络 ")}
            <ArrowUpRight size={16} />
          </a>
        </div>
      </div>
    </>
  );
}
