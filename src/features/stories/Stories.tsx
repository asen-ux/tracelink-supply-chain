import { t, searchText } from "../../i18n";
import { useState } from "react";
import {
  Plus,
  Download,
  ArrowUpRight,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  FileText,
  GitBranch,
  CheckCircle2,
  LockKeyhole,
} from "lucide-react";
import { useStore } from "../../app/store";
import {
  PageHeading,
  SearchBox,
  Status,
  Avatar,
  Empty,
  downloadCsv,
  Modal,
} from "../../components/ui";
import { storyStatuses, type StoryStatus } from "../../domain/types";
import { FilePanel, RawMaterialTable, SupplyChainEditor } from "./StoryParts";
import { ConfirmDialog } from "../../components/controls";
import type { StoryFile } from "../../domain/types";
import { ChainMap } from "../network/Network";
import { ActivityList, Comments } from "../activity/Activity";
export function StoriesPage({ onCreate }: { onCreate: () => void }) {
  const { db } = useStore();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const filtered = [...db.stories]
    .filter(
      (s) =>
        (status === "all" || s.status === status) &&
        [s.project, s.po, s.storyNo || s.id]
          .map(searchText)
          .join(" ")
          .includes(query.toLowerCase()),
    )
    .sort((a, b) => b.etd.localeCompare(a.etd));
  const pages = Math.max(1, Math.ceil(filtered.length / 10));
  const current = Math.min(page, pages);
  return (
    <>
      <PageHeading
        eyebrow={t("TRACEABILITY STORIES")}
        title={t("Stories")}
        description={t("从项目出发，管理每一次端到端的供应链追溯。")}
      >
        <button
          className="button"
          onClick={() =>
            downloadCsv("溯源报告.csv", [
              [
                "Story No.",
                "项目",
                "PO# Voltage",
                "Shipment",
                "Story Status",
                "计划离港",
                "负责人",
              ],
              ...filtered.map((s) => [
                s.storyNo || (s.id.startsWith("TS") ? s.id : "Draft"),
                s.project,
                s.po,
                s.shipment,
                storyStatuses[s.status].label,
                s.etd,
                s.owner,
              ]),
            ])
          }
        >
          <Download size={16} />
          {t("导出列表 ")}
        </button>
        <button className="button primary" onClick={onCreate}>
          <Plus size={17} />
          {t("新建 Story ")}
        </button>
      </PageHeading>
      <div className="panel">
        <div className="tabs">
          {[
            ["all", "全部报告"],
            ...Object.entries(storyStatuses).map(([k, v]) => [k, v.label]),
          ].map(([key, label]) => (
            <button
              key={key}
              className={status === key ? "selected" : ""}
              onClick={() => {
                setStatus(key);
                setPage(1);
              }}
            >
              {t(label)}
              <span>
                {t(
                  key === "all"
                    ? db.stories.length
                    : db.stories.filter((s) => s.status === key).length,
                )}
              </span>
            </button>
          ))}
        </div>
        <div className="toolbar">
          <SearchBox
            value={query}
            onChange={(v) => {
              setQuery(v);
              setPage(1);
            }}
          />
          <span className="muted toolbar-caption">
            {t("按计划离港日期倒序")}
          </span>
        </div>
        {t(
          filtered.length ? (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>{t("Story / 项目名称")}</th>
                    <th>{t("PO / Shipment")}</th>
                    <th>{t("Story Status")}</th>
                    <th>PL / Entry No.</th>
                    <th>ETD Port</th>
                    <th>ETA Port</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {filtered.slice((current - 1) * 10, current * 10).map((s) => (
                    <tr key={s.id}>
                      <td>
                        <a className="project-link" href={`#/stories/${s.id}`}>
                          {t(s.project || "Untitled Story")}
                        </a>
                        <div className="cell-sub mono">
                          {t(
                            s.storyNo ||
                              (s.id.startsWith("TS") ? s.id : "Draft"),
                          )}
                        </div>
                      </td>
                      <td>
                        <span className="mono">{t(s.po)}</span>
                        <div className="cell-sub">{t(s.shipment)}</div>
                      </td>
                      <td>
                        <Status status={s.status} />
                      </td>
                      <td>
                        <span className="mono">{s.pl || "—"}</span>
                        <div className="cell-sub">{s.entry || "—"}</div>
                      </td>
                      <td className="date-cell">{t(s.etd)}</td>
                      <td className="date-cell">{s.eta || "—"}</td>
                      <td>
                        <a
                          className="row-arrow"
                          aria-label={t(
                            `查看 ${s.storyNo || (s.id.startsWith("TS") ? s.id : "Draft")}`,
                          )}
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
          ) : (
            <Empty />
          ),
        )}
        <div className="pagination">
          <span>
            {t("共 ")}
            {t(filtered.length)}
            {t(" 条报告 · 每页 10 条")}
          </span>
          <div>
            <button
              aria-label={t("上一页")}
              className="icon-button"
              disabled={current === 1}
              onClick={() => setPage(current - 1)}
            >
              <ChevronLeft size={16} />
            </button>
            <span>
              {t(current)}
              {t(" / ")}
              {t(pages)}
            </span>
            <button
              aria-label={t("下一页")}
              className="icon-button"
              disabled={current === pages}
              onClick={() => setPage(current + 1)}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
export function StoryDetail({
  id,
  onCreateCase,
}: {
  id: string;
  onCreateCase: (id: string) => void;
}) {
  const { db, dispatch } = useStore();
  const [tab, setTab] = useState("overview"),
    [error, setError] = useState(""),
    [confirm, setConfirm] = useState<"complete" | "delete" | null>(null);
  const story = db.stories.find((s) => s.id === id);
  if (!story)
    return (
      <Empty
        title={t("Story not found")}
        description={t("Return to Stories to select a record.")}
      />
    );
  const cases = db.cases.filter((c) => c.storyId === id);
  const readonly = story.status === "complete";
  function transition(target: StoryStatus) {
    try {
      dispatch({ type: "transitionStory", id, target });
      setError("");
      setConfirm(null);
    } catch (e) {
      setError((e as Error).message);
      setConfirm(null);
    }
  }
  function files(files: StoryFile[]) {
    try {
      dispatch({ type: "storyFiles", id, files });
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <>
      <a className="back-link" href="#/stories">
        <ArrowLeft size={15} />
        {t("Back to Stories")}
      </a>
      <PageHeading
        eyebrow={
          story.storyNo || (story.id.startsWith("TS") ? story.id : "DRAFT")
        }
        title={t(story.project || "Untitled Story")}
        description={
          [story.po, story.shipment].filter(Boolean).join(" / ") ||
          t("Project information not entered yet")
        }
      >
        <Status status={story.status} />
        {!readonly && (
          <a className="button" href={`#/stories/${id}/edit`}>
            {t("Edit")}
          </a>
        )}
        {story.status === "draft" && (
          <>
            <button
              className="button danger-text"
              onClick={() => setConfirm("delete")}
            >
              {t("Delete Story")}
            </button>
            <button
              className="button primary"
              onClick={() => transition("pending")}
            >
              {t("Submit")}
              <ArrowUpRight size={16} />
            </button>
          </>
        )}
        {story.status === "pending" && (
          <button className="button primary" onClick={() => onCreateCase(id)}>
            <Plus size={16} />
            {t("Create Case")}
          </button>
        )}
        {story.status === "ongoing" && (
          <button
            className="button primary"
            onClick={() => setConfirm("complete")}
          >
            <CheckCircle2 size={16} />
            {t("Complete")}
          </button>
        )}
      </PageHeading>
      {error && (
        <div className="form-error" role="alert">
          {t(error)}
          {story.status === "draft" && (
            <a href={`#/stories/${id}/edit`} className="text-link">
              {t("Edit Story")}
            </a>
          )}
        </div>
      )}
      {readonly && (
        <div className="info-note">
          <LockKeyhole size={16} />
          {t("This Story is Complete. All related data is read-only.")}
        </div>
      )}
      <div className="story-progress">
        {(["draft", "pending", "ongoing", "complete"] as const).map(
          (state, i) => (
            <div
              key={state}
              className={
                ["draft", "pending", "ongoing", "complete"].indexOf(
                  story.status,
                ) >= i
                  ? "reached"
                  : ""
              }
            >
              <span>
                {["draft", "pending", "ongoing", "complete"].indexOf(
                  story.status,
                ) > i ? (
                  <CheckCircle2 size={16} />
                ) : (
                  i + 1
                )}
              </span>
              <strong>{t(storyStatuses[state].english)}</strong>
            </div>
          ),
        )}
      </div>
      <div className="panel">
        <div className="tabs">
          {[
            ["overview", "Project Info"],
            ["materials", "Raw Material List"],
            ["network", "Supply Chain Map"],
            ["exhibits", "Internal Exhibits"],
            ["cases", `Cases (${cases.length})`],
            ["activity", "Updates & Comments"],
          ].map(([key, label]) => (
            <button
              key={key}
              className={tab === key ? "selected" : ""}
              onClick={() => setTab(key)}
            >
              {t(label)}
            </button>
          ))}
        </div>
        {tab === "overview" && (
          <div className="padded">
            <div className="detail-summary">
              <span className="detail-icon">
                <FileText size={27} />
              </span>
              <div>
                <h3>{t("Project Info")}</h3>
                <p className="muted">
                  {t("Shipment and project information for this Story.")}
                </p>
              </div>
            </div>
            <dl className="detail-grid">
              {[
                ["Project Name", story.project],
                ["PO# Voltage", story.po],
                [
                  "Supply Company",
                  db.companies.find((c) => c.id === story.supplyCompanyId)
                    ?.englishName || "—",
                ],
                ["Shipment", story.shipment],
                ["PL", story.pl],
                ["Shipment B/L", story.bl],
                ["Entry No.", story.entry],
                ["Story Type", story.type],
                ["ETD Port", story.etd],
                ["ETA Port", story.eta || ""],
                ["Created By", story.owner],
                ["Created At", story.createdAt.slice(0, 10)],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt>{t(label)}</dt>
                  <dd>{t(value || "—")}</dd>
                </div>
              ))}
            </dl>
            <div className="detail-stat-strip">
              <div>
                <strong>
                  {story.rawMaterials?.filter((r) => r.selected).length ?? "—"}
                </strong>
                <span>{t("Selected Materials")}</span>
              </div>
              <div>
                <strong>{story.nodes.length}</strong>
                <span>{t("Supplier Nodes")}</span>
              </div>
              <div>
                <strong>{cases.length}</strong>
                <span>{t("Cases")}</span>
              </div>
              <div>
                <strong>
                  {cases.filter((c) => c.status === "archived").length}
                </strong>
                <span>{t("Archived Cases")}</span>
              </div>
            </div>
          </div>
        )}
        {tab === "materials" && (
          <div className="padded">
            <div className="section-heading">
              <div>
                <h3>{t("Source Files")}</h3>
                <p>
                  {t(
                    "Packing List and SAP Material Supplier File used by this Story.",
                  )}
                </p>
              </div>
            </div>
            <FilePanel story={story} />
            <div className="raw-section">
              <h3>{t("Raw Material List")}</h3>
              <RawMaterialTable
                rows={(story.rawMaterials || []).filter((r) => r.selected)}
              />
              {!story.rawMaterials && (
                <p className="muted">
                  {t(
                    "This earlier demo Story has no imported raw material records.",
                  )}
                </p>
              )}
            </div>
          </div>
        )}
        {tab === "network" && (
          <div className="padded">
            <SupplyChainEditor
              story={story}
              lockedIds={cases.map((c) => c.nodeId)}
            />
          </div>
        )}
        {tab === "exhibits" && (
          <div className="padded">
            <div className="section-heading">
              <div>
                <h3>{t("Internal Exhibits")}</h3>
                <p>{t("Supporting documents for the traceability review.")}</p>
              </div>
            </div>
            <FilePanel
              story={story}
              exhibits
              onReplace={
                story.status === "ongoing"
                  ? (file) =>
                      files([
                        ...(story.files || []).filter(
                          (f) => f.kind === "exhibit",
                        ),
                        file,
                      ])
                  : undefined
              }
              onDelete={
                story.status === "ongoing"
                  ? (fileId) =>
                      files(
                        (story.files || []).filter(
                          (f) => f.kind === "exhibit" && f.id !== fileId,
                        ),
                      )
                  : undefined
              }
            />
          </div>
        )}
        {tab === "cases" &&
          (cases.length ? (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    {[
                      "Case No.",
                      "Supply Company",
                      "Main Ingredient",
                      "Material Batch",
                      "Case Status",
                      "Due Date",
                    ].map((h) => (
                      <th key={h}>{t(h)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {cases.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <a
                          className="project-link mono"
                          href={`#/cases/${c.id}`}
                        >
                          {c.id}
                        </a>
                      </td>
                      <td>
                        {
                          db.companies.find((x) => x.id === c.companyId)
                            ?.englishName
                        }
                      </td>
                      <td>{t(c.material)}</td>
                      <td>{c.batch}</td>
                      <td>
                        <Status status={c.status} />
                      </td>
                      <td>{c.dueDate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty
              title={t("No Cases yet")}
              description={t(
                "Create Case is available after submitting this Story.",
              )}
            />
          ))}
        {tab === "activity" && (
          <div className="detail-columns padded">
            <div>
              <h3>{t("Updates")}</h3>
              <ActivityList
                items={db.activities.filter(
                  (a) => a.objectType === "story" && a.objectId === id,
                )}
              />
            </div>
            <Comments objectType="story" id={id} readonly={readonly} />
          </div>
        )}
      </div>
      {confirm === "complete" && (
        <ConfirmDialog
          title="Complete Story?"
          confirmLabel="Complete"
          onCancel={() => setConfirm(null)}
          onConfirm={() => transition("complete")}
        >
          <p>
            {t(
              "Completing this Story ends the workflow. You will no longer be able to edit or upload files.",
            )}
          </p>
          <p className="muted">
            {t(
              "All linked Cases must be archived. The final completion criteria still require business confirmation.",
            )}
          </p>
        </ConfirmDialog>
      )}
      {confirm === "delete" && (
        <ConfirmDialog
          title="Delete Story?"
          confirmLabel="Delete Story"
          danger
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            try {
              dispatch({ type: "deleteStory", id });
              location.hash = "/stories";
            } catch (e) {
              setError((e as Error).message);
              setConfirm(null);
            }
          }}
        >
          <p>{t("Delete this Draft Story?")}</p>
          <strong>{t(story.project || "Untitled Story")}</strong>
        </ConfirmDialog>
      )}
    </>
  );
}
