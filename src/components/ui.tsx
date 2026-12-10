import { t, getIntlLocale } from "../i18n";
import { useEffect, useRef, type ReactNode } from "react";
import { X, Search, Inbox, ChevronRight, ArrowUpRight } from "lucide-react";
import {
  storyStatuses,
  caseStatuses,
  type StoryStatus,
  type CaseStatus,
} from "../domain/types";
export function Status({ status }: { status: StoryStatus | CaseStatus }) {
  const item =
    status in storyStatuses
      ? storyStatuses[status as StoryStatus]
      : caseStatuses[status as CaseStatus];
  return (
    <span className={`badge ${item.tone}`}>
      <i />
      {t(item.label)}
    </span>
  );
}
export function PageHeading({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">{t(eyebrow)}</div>
        <h1>{t(title)}</h1>
        <p>{t(description)}</p>
      </div>
      <div className="heading-actions">{t(children)}</div>
    </div>
  );
}
export function SearchBox({
  value,
  onChange,
  placeholder = "搜索项目名称、PO 编号…",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="search-box">
      <Search size={16} />
      <input
        aria-label={t(placeholder)}
        placeholder={t(placeholder)}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {t(
        value && (
          <button
            className="icon-button"
            aria-label={t("清空搜索")}
            onClick={() => onChange("")}
          >
            <X size={14} />
          </button>
        ),
      )}
    </div>
  );
}
export function Empty({
  title = "暂无匹配结果",
  description = "试试调整搜索内容或筛选条件。",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className="empty">
      <Inbox size={32} />
      <strong>{t(title)}</strong>
      <p>{t(description)}</p>
    </div>
  );
}
export function Modal({
  title,
  subtitle,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (
        document
          .querySelectorAll("[aria-modal=true]")
          .item(document.querySelectorAll("[aria-modal=true]").length - 1) !==
          ref.current ||
        e.defaultPrevented
      )
        return;
      if (e.key === "Escape") {
        e.stopPropagation();
        closeRef.current();
      }
      if (e.key === "Tab") {
        const nodes = ref.current?.querySelectorAll<HTMLElement>(
          'button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href],[tabindex="0"]',
        );
        if (!nodes?.length) return;
        const first = nodes[0],
          last = nodes[nodes.length - 1];
        if (
          e.shiftKey &&
          (document.activeElement === first ||
            document.activeElement === ref.current)
        ) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = old;
      document.removeEventListener("keydown", key);
      previous?.focus();
    };
  }, []);
  return (
    <div className="modal-backdrop">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t(title)}
        tabIndex={-1}
        ref={ref}
        className={`modal ${wide ? "wide" : ""}`}
      >
        <header>
          <div>
            <h2>{t(title)}</h2>
            {t(subtitle && <p>{t(subtitle)}</p>)}
          </div>
          <button
            className="icon-button"
            onClick={onClose}
            aria-label={t("关闭弹窗")}
          >
            <X size={20} />
          </button>
        </header>
        {t(children)}
      </div>
    </div>
  );
}
export function Field({
  label,
  children,
  required = false,
}: {
  label: string;
  children: ReactNode;
  required?: boolean;
}) {
  return (
    <label className="field">
      <span>
        {t(label)}
        {t(required && <b>{t(" *")}</b>)}
      </span>
      {t(children)}
    </label>
  );
}
export function Avatar({
  name,
  small = false,
}: {
  name: string;
  small?: boolean;
}) {
  return (
    <span className={`avatar ${small ? "small" : ""}`}>
      {/[a-z]/i.test(name)
        ? name
            .split(/\s+/)
            .map((part) => part[0])
            .slice(0, 2)
            .join("")
            .toUpperCase()
        : name.slice(-1)}
    </span>
  );
}
export function SectionLink({
  children,
  to,
}: {
  children: ReactNode;
  to: string;
}) {
  return (
    <a className="text-link" href={`#/${to}`}>
      {t(children)}
      <ChevronRight size={15} />
    </a>
  );
}
export function Metric({
  label,
  value,
  caption,
  icon,
  accent = false,
}: {
  label: string;
  value: number;
  caption: string;
  icon: ReactNode;
  accent?: boolean;
}) {
  return (
    <div className={`metric ${accent ? "accent" : ""}`}>
      <div className="metric-label">
        {t(label)}
        <span className="metric-icon">{t(icon)}</span>
      </div>
      <div className="metric-value">
        {t(value)}
        <span>{t("项")}</span>
      </div>
      <div className="metric-caption">
        {t(accent ? <ArrowUpRight size={13} /> : <span className="tiny-dot" />)}
        {t(caption)}
      </div>
    </div>
  );
}
export const formatDate = (date: string) =>
  new Date(date).toLocaleString(getIntlLocale(), {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
export function downloadCsv(name: string, rows: string[][]) {
  const blob = new Blob(
    [
      "\uFEFF" +
        rows
          .map((row) => row.map((cell) => t(cell)))
          .map((row) =>
            row
              .map(
                (cell) =>
                  '"' +
                  (/^[=+@\-\t\r]/.test(cell) ? "'" : "") +
                  cell.replaceAll('"', '""') +
                  '"',
              )
              .join(","),
          )
          .join("\r\n"),
    ],
    { type: "text/csv;charset=utf-8" },
  );
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = t(name);
  a.click();
  URL.revokeObjectURL(url);
}
