import { Select, DateInput } from "../../components/controls";
import { t, searchText } from "../../i18n";
import { useState } from "react";
import { MessageSquare, ArrowRightLeft, Plus } from "lucide-react";
import { useStore } from "../../app/store";
import {
  Avatar,
  Empty,
  Field,
  formatDate,
  PageHeading,
  SearchBox,
} from "../../components/ui";
import type { Activity } from "../../domain/types";
export function ActivityList({ items }: { items: Activity[] }) {
  return items.length ? (
    <div className="activity-list">
      {items.map((a) => (
        <div className="activity-item" key={a.id}>
          <span className={`activity-symbol ${a.type}`}>
            {t(
              a.type === "status" ? (
                <ArrowRightLeft size={14} />
              ) : a.type === "comment" ? (
                <MessageSquare size={14} />
              ) : (
                <Plus size={14} />
              ),
            )}
          </span>
          <div>
            <p>
              <strong>{t(a.actor)}</strong> <span>{t(a.action)}</span>
            </p>
            <div className="activity-meta">
              <a
                href={`#/${a.objectType === "story" ? "stories" : a.objectType === "case" ? "cases" : "companies"}/${a.objectId}`}
              >
                {t(a.objectId)}
              </a>
              <span>{t("·")}</span>
              <time>{t(formatDate(a.timestamp))}</time>
            </div>
          </div>
        </div>
      ))}
    </div>
  ) : (
    <Empty title={t("暂无动态")} description={t("业务变化会记录在这里。")} />
  );
}
export function ActivityPage() {
  const { db } = useStore();
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [event, setEvent] = useState("all");
  const [date, setDate] = useState("");
  const items = db.activities.filter(
    (a) =>
      (type === "all" || a.objectType === type) &&
      (event === "all" || a.type === event) &&
      (!date ||
        new Date(a.timestamp).toLocaleDateString("sv-SE", {
          timeZone: "Asia/Shanghai",
        }) === date) &&
      [a.objectId, a.actor, a.action]
        .map(searchText)
        .join(" ")
        .includes(query.toLowerCase()),
  );
  return (
    <>
      <PageHeading
        eyebrow={t("ACTIVITY")}
        title={t("协作动态")}
        description={t("追踪每一次关键变化，让协作有迹可循。")}
      />
      <div className="panel">
        <div className="toolbar">
          <SearchBox
            value={query}
            onChange={setQuery}
            placeholder={t("搜索操作人、对象编号、变更内容…")}
          />
          <Select
            aria-label={t("对象类型")}
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <option value="all">{t("全部对象")}</option>
            <option value="story">{t("Story")}</option>
            <option value="case">{t("Case")}</option>
            <option value="company">{t("供应商")}</option>
          </Select>
          <Select
            aria-label={t("事件类型")}
            value={event}
            onChange={(e) => setEvent(e.target.value)}
          >
            <option value="all">{t("全部事件")}</option>
            <option value="created">{t("创建")}</option>
            <option value="status">{t("状态变更")}</option>
          </Select>
          <DateInput
            aria-label={t("动态日期")}

            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <div className="padded">
          <ActivityList items={items} />
        </div>
      </div>
    </>
  );
}
export function Comments({
  objectType,
  id,
  readonly = false,
}: {
  objectType: "story" | "case";
  id: string;
  readonly?: boolean;
}) {
  const { db, dispatch } = useStore();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const items = db.comments.filter(
    (c) => c.objectType === objectType && c.objectId === id,
  );
  return (
    <div className="comments">
      <h3>
        {t("评论与备注 ")}
        <span className="count">{t(items.length)}</span>
      </h3>
      {t(
        !readonly && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              try {
                dispatch({ type: "comment", objectType, id, text });
                setText("");
                setError("");
              } catch (e) {
                setError((e as Error).message);
              }
            }}
          >
            <Field label={t("添加备注")}>
              <textarea
                placeholder={t("记录进展，与团队共享上下文…")}
                value={text}
                maxLength={2000}
                onChange={(e) => setText(e.target.value)}
              />
            </Field>
            <div className="comment-submit">
              <small>
                {t(text.length)}
                {t(" / 2000")}
              </small>
              <button
                className="button primary small-button"
                disabled={!text.trim()}
              >
                {t("发布评论 ")}
              </button>
            </div>
            {t(
              error && (
                <p role="alert" className="form-error">
                  {t(error)}
                </p>
              ),
            )}
          </form>
        ),
      )}
      {items.map((c) => (
        <div className="comment" key={c.id}>
          <Avatar name={t(c.author)} small />
          <div>
            <strong>{t(c.author)}</strong>
            <time>{t(formatDate(c.timestamp))}</time>
            <p>{c.text}</p>
          </div>
        </div>
      ))}
      {t(!items.length && <p className="muted">{t("还没有评论。")}</p>)}
    </div>
  );
}
