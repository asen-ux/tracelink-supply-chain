import { Select, DateInput } from "../../components/controls";
import { t, searchText } from "../../i18n";
import { useState } from "react";
import { Plus, ArrowUpRight, ArrowLeft, Check, GitBranch } from "lucide-react";
import { useStore } from "../../app/store";
import {
  PageHeading,
  SearchBox,
  Status,
  Empty,
  Modal,
  Field,
} from "../../components/ui";
import { ActivityList, Comments } from "../activity/Activity";
import { currentActor, caseStatuses } from "../../domain/types";
export function CaseForm({
  storyId,
  onClose,
  onSaved,
}: {
  storyId?: string;
  onClose: () => void;
  onSaved: (id: string) => void;
}) {
  const { db, dispatch } = useStore();
  const [selected, setSelected] = useState(storyId || "");
  const [nodeId, setNodeId] = useState("");
  const [batch, setBatch] = useState("");
  const [due, setDue] = useState("");
  const [error, setError] = useState("");
  const story = db.stories.find((s) => s.id === selected);
  return (
    <Modal
      title={t("创建溯源 Case")}
      subtitle={t("针对供应链节点，收集指定物料批次的溯源资料。")}
      onClose={onClose}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          try {
            const node = story?.nodes.find((n) => n.id === nodeId);
            if (!node) throw new Error("请选择供应链节点");
            const id = `TC26${String(Math.max(0, ...db.cases.map((c) => Number(c.id.slice(4)) || 0)) + 1).padStart(4, "0")}`;
            dispatch({
              type: "createCase",
              case: {
                id,
                storyId: selected,
                nodeId,
                companyId: node.companyId,
                material: node.material,
                batch: batch.trim(),
                dueDate: due,
                status: "collecting",
                owner: currentActor.name,
              },
            });
            onSaved(id);
          } catch (e) {
            setError((e as Error).message);
          }
        }}
      >
        <div className="modal-body">
          <Field label={t("关联 Story")} required>
            <Select
              required
              value={selected}
              onChange={(e) => {
                setSelected(e.target.value);
                setNodeId("");
              }}
            >
              <option value="">{t("请选择已提交的 Story")}</option>
              {db.stories
                .filter((s) => ["pending", "ongoing"].includes(s.status))
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {t(s.storyNo || (s.id.startsWith("TS") ? s.id : "Draft"))}
                    {t(" · ")}
                    {t(s.project)}
                  </option>
                ))}
            </Select>
          </Field>
          <Field label={t("供应链节点")} required>
            <Select
              required
              value={nodeId}
              onChange={(e) => setNodeId(e.target.value)}
            >
              <option value="">{t("选择供应商节点")}</option>
              {t(
                story?.nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {t("Tier ")}
                    {t(n.tier)}
                    {t(" ·")}
                    {t(" ")}
                    {t(db.companies.find((c) => c.id === n.companyId)?.name)}
                    {t(" ·")}
                    {t(" ")}
                    {t(n.material)}
                  </option>
                )),
              )}
            </Select>
          </Field>
          <div className="form-grid">
            <Field label={t("物料批次")} required>
              <input
                required
                placeholder={t("例如：BATCH-26-0608")}
                value={batch}
                onChange={(e) => setBatch(e.target.value)}
              />
            </Field>
            <Field label={t("资料截止日期")} required>
              <DateInput
                required

                value={due}
                onChange={(e) => setDue(e.target.value)}
              />
            </Field>
          </div>
          <div className="info-note">
            {t(
              "Case 创建后，对应的 Story 将进入“进行中”。同一供应链节点和批次不可重复创建。 ",
            )}
          </div>
          {t(
            error && (
              <p role="alert" className="form-error">
                {t(error)}
              </p>
            ),
          )}
        </div>
        <footer className="modal-footer">
          <button type="button" className="button" onClick={onClose}>
            {t("取消 ")}
          </button>
          <button className="button primary">
            <Plus size={16} />
            {t("创建 Case ")}
          </button>
        </footer>
      </form>
    </Modal>
  );
}
export function CasesPage({ onCreate }: { onCreate: () => void }) {
  const { db } = useStore();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const items = db.cases.filter(
    (c) =>
      (status === "all" || status === c.status) &&
      [
        c.id,
        c.batch,
        db.companies.find((x) => x.id === c.companyId)?.name || "",
        c.storyId,
      ]
        .map(searchText)
        .join(" ")
        .includes(query.toLowerCase()),
  );
  return (
    <>
      <PageHeading
        eyebrow={t("TRACEABILITY CASES")}
        title={t("溯源 Case")}
        description={t("深入每个供应链节点，串联批次、资料与核验过程。")}
      >
        <button className="button primary" onClick={onCreate}>
          <Plus size={16} />
          {t("创建 Case ")}
        </button>
      </PageHeading>
      <div className="case-stats">
        {Object.entries(caseStatuses).map(([k, v]) => (
          <button
            className={status === k ? "selected" : ""}
            key={k}
            onClick={() => setStatus(status === k ? "all" : k)}
          >
            <span className={`todo-icon ${v.tone}`}>
              <GitBranch size={19} />
            </span>
            <div>
              <strong>
                {t(db.cases.filter((c) => c.status === k).length)}
              </strong>
              <span>{t(v.label)}</span>
            </div>
            <ArrowUpRight size={19} />
          </button>
        ))}
      </div>
      <div className="panel">
        <div className="toolbar">
          <SearchBox
            value={query}
            onChange={setQuery}
            placeholder={t("搜索 Case、批次或供应商…")}
          />
          <Select
            aria-label={t("Case 状态")}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="all">{t("全部状态")}</option>
            {Object.entries(caseStatuses).map(([k, v]) => (
              <option key={k} value={k}>
                {t(v.label)}
              </option>
            ))}
          </Select>
        </div>
        {t(
          items.length ? (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>{t("Case / 关联 Story")}</th>
                    <th>{t("供应商")}</th>
                    <th>{t("物料 / 批次")}</th>
                    <th>{t("Case 状态")}</th>
                    <th>{t("截止日期")}</th>
                    <th>{t("负责人")}</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {items.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <a
                          className="project-link mono"
                          href={`#/cases/${c.id}`}
                        >
                          {t(c.id)}
                        </a>
                        <a className="cell-sub" href={`#/stories/${c.storyId}`}>
                          {t(
                            db.stories.find((s) => s.id === c.storyId)
                              ?.storyNo ||
                              (c.storyId.startsWith("TS")
                                ? c.storyId
                                : "Draft"),
                          )}
                        </a>
                      </td>
                      <td>
                        {t(
                          db.companies.find((x) => x.id === c.companyId)?.name,
                        )}
                      </td>
                      <td>
                        {t(c.material)}
                        <div className="cell-sub">{t(c.batch)}</div>
                      </td>
                      <td>
                        <Status status={c.status} />
                      </td>
                      <td>{t(c.dueDate)}</td>
                      <td>{t(c.owner)}</td>
                      <td>
                        <a
                          aria-label={t(`查看 ${c.id}`)}
                          className="row-arrow"
                          href={`#/cases/${c.id}`}
                        >
                          <ArrowUpRight size={17} />
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty />
          ),
        )}
        <div className="pagination">
          {t("共 ")}
          {t(items.length)}
          {t(" 个 Case")}
        </div>
      </div>
    </>
  );
}
export function CaseDetail({ id }: { id: string }) {
  const { db, dispatch } = useStore();
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState(false);
  const item = db.cases.find((c) => c.id === id);
  if (!item) return <Empty title={t("未找到该 Case")} />;
  const company = db.companies.find((c) => c.id === item.companyId);
  const story = db.stories.find((s) => s.id === item.storyId);
  const locked = story?.status === "complete";
  return (
    <>
      <a className="back-link" href="#/cases">
        <ArrowLeft size={15} />
        {t("返回溯源 Case ")}
      </a>
      <PageHeading
        eyebrow={t(id)}
        title={t(company?.name || "溯源 Case")}
        description={t(`${item.material}　/　${item.batch}`)}
      >
        <Status status={item.status} />
        {t(
          !locked && item.status !== "archived" && (
            <button className="button primary" onClick={() => setConfirm(true)}>
              <Check size={16} />
              {t(
                item.status === "collecting"
                  ? "提交审核（演示）"
                  : "归档 Case（演示）",
              )}
            </button>
          ),
        )}
      </PageHeading>
      <div className="info-note">
        {t(
          "此处演示 Case 的基础流转；证据上传、文件核验、Trace Chart 和 Sync to Story 尚未接入，不代表真实合规审核已完成。 ",
        )}
      </div>
      {t(
        error && (
          <p role="alert" className="form-error">
            {t(error)}
          </p>
        ),
      )}
      <div className="panel padded">
        <h3>{t("Case 基础信息")}</h3>
        <dl className="detail-grid">
          {[
            ["关联 Story", item.storyId],
            ["项目", story?.project || "—"],
            ["供应商", company?.name || "—"],
            ["物料", item.material],
            ["批次", item.batch],
            ["截止日期", item.dueDate],
          ].map(([label, value]) => (
            <div key={label}>
              <dt>{t(label)}</dt>
              <dd>
                {t(
                  label === "关联 Story" ? (
                    <a className="text-link" href={`#/stories/${value}`}>
                      {t(value)}
                    </a>
                  ) : (
                    value
                  ),
                )}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="panel padded detail-columns spaced">
        <div>
          <h3>{t("Case 动态")}</h3>
          <ActivityList
            items={db.activities.filter(
              (a) => a.objectType === "case" && a.objectId === id,
            )}
          />
        </div>
        <Comments objectType="case" id={id} readonly={locked} />
      </div>
      {t(
        confirm && (
          <Modal
            title={t(
              item.status === "collecting"
                ? "将 Case 提交审核？"
                : "将 Case 归档？",
            )}
            onClose={() => setConfirm(false)}
          >
            <div className="modal-body">
              <p>{t("本操作将更新本地演示状态并记录动态。")}</p>
              <p className="muted">
                {t("正式系统需先接入文件证据与审核规则。")}
              </p>
            </div>
            <footer className="modal-footer">
              <button className="button" onClick={() => setConfirm(false)}>
                {t("取消 ")}
              </button>
              <button
                className="button primary"
                onClick={() => {
                  try {
                    dispatch({ type: "advanceCase", id });
                    setError("");
                  } catch (e) {
                    setError((e as Error).message);
                  }
                  setConfirm(false);
                }}
              >
                {t("确认更新 ")}
              </button>
            </footer>
          </Modal>
        ),
      )}
    </>
  );
}
