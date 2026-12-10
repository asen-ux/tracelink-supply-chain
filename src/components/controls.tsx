import {
  Children,
  isValidElement,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type SelectHTMLAttributes,
  type InputHTMLAttributes,
} from "react";
import { createPortal } from "react-dom";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Search,
} from "lucide-react";
import { t, getIntlLocale } from "../i18n";
import { Modal } from "./ui";

function optionText(node: ReactNode): string {
  return Children.toArray(node)
    .map((child) =>
      isValidElement(child)
        ? optionText((child.props as { children?: ReactNode }).children)
        : String(child),
    )
    .join("");
}
type Option = { value: string; label: ReactNode; disabled?: boolean };
export function Select({
  children,
  options,
  value,
  onChange,
  disabled,
  placeholder = "Select",
  ...props
}: Omit<SelectHTMLAttributes<HTMLSelectElement>, "children"> & {
  children?: ReactNode;
  options?: Option[];
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false),
    [query, setQuery] = useState(""),
    [active, setActive] = useState(0);
  const trigger = useRef<HTMLButtonElement>(null),
    popup = useRef<HTMLDivElement>(null),
    search = useRef<HTMLInputElement>(null);
  const id = useId();
  const items =
    options ||
    Children.toArray(children)
      .filter(isValidElement)
      .map((child) => {
        const p = child.props as {
          value?: string;
          children: ReactNode;
          disabled?: boolean;
        };
        return {
          value: String(p.value ?? p.children),
          label: p.children,
          disabled: p.disabled,
        };
      });
  const filtered = items.filter((x) =>
    optionText(x.label).toLowerCase().includes(query.toLowerCase()),
  );
  const selected = items.find((x) => x.value === String(value ?? ""));
  useEffect(() => {
    if (!open) return;
    search.current?.focus();
    const dismiss = (e: Event) => {
      if (
        !popup.current?.contains(e.target as Node) &&
        !trigger.current?.contains(e.target as Node)
      )
        setOpen(false);
    };
    const scroll = (e: Event) => {
      if (!popup.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    window.addEventListener("resize", dismiss);
    document.addEventListener("scroll", scroll, true);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      window.removeEventListener("resize", dismiss);
      document.removeEventListener("scroll", scroll, true);
    };
  }, [open]);
  const pick = (item: Option) => {
    if (item.disabled) return;
    onChange?.({
      target: { value: item.value },
    } as React.ChangeEvent<HTMLSelectElement>);
    setOpen(false);
    setQuery("");
    trigger.current?.focus();
  };
  const rect = trigger.current?.getBoundingClientRect();
  return (
    <>
      <button
        type="button"
        ref={trigger}
        className={`custom-select ${props.className || ""}`}
        disabled={disabled}
        id={props.id}
        aria-label={props["aria-label"]}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => {
          setOpen(!open);
          setQuery("");
          setActive(0);
        }}
        onKeyDown={(e) => {
          if (["ArrowDown", "ArrowUp"].includes(e.key)) {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        <span>{selected?.label ?? t(placeholder)}</span>
        <ChevronDown size={15} />
      </button>
      {open &&
        rect &&
        createPortal(
          <div
            ref={popup}
            className="select-popover"
            style={{
              position: "fixed",
              left: Math.min(rect.left, window.innerWidth - 240),
              width: Math.max(rect.width, 240),
              ...(window.innerHeight - rect.bottom > 280
                ? { top: rect.bottom + 6 }
                : { bottom: window.innerHeight - rect.top + 6 }),
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.stopPropagation();
                setOpen(false);
                trigger.current?.focus();
              }
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                setActive(
                  Math.max(
                    0,
                    Math.min(
                      filtered.length - 1,
                      active + (e.key === "ArrowDown" ? 1 : -1),
                    ),
                  ),
                );
              }
              if (e.key === "Enter") {
                e.preventDefault();
                if (filtered[active]) pick(filtered[active]);
              }
              if (e.key === "Tab") setOpen(false);
            }}
          >
            <div className="select-search">
              <Search size={15} />
              <input
                ref={search}
                aria-label={t("Search options")}
                placeholder={t("Search…")}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
              />
            </div>
            <div role="listbox" id={id}>
              {filtered.map((item, i) => (
                <button
                  type="button"
                  role="option"
                  aria-selected={item.value === String(value)}
                  className={i === active ? "focused" : ""}
                  disabled={item.disabled}
                  key={item.value}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => pick(item)}
                >
                  {item.label}
                  {item.value === String(value) && <Check size={15} />}
                </button>
              ))}
              {!filtered.length && (
                <p className="muted">{t("No matching options")}</p>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
export function DateInput({
  value,
  onChange,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(
    () =>
      new Date(
        String(value || new Date().toISOString().slice(0, 10)) + "T12:00:00",
      ),
  );
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const dismiss = (e: Event) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);
  const pick = (v: string) => {
    onChange?.({ target: { value: v } } as React.ChangeEvent<HTMLInputElement>);
    setOpen(false);
  };
  const y = month.getFullYear(),
    m = month.getMonth(),
    offset = new Date(y, m, 1).getDay(),
    days = new Date(y, m + 1, 0).getDate();
  return (
    <div
      className="date-control"
      ref={ref}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          setOpen(false);
        }
      }}
    >
      <button
        type="button"
        className="custom-select"
        disabled={props.disabled}
        aria-label={props["aria-label"] || "Choose date"}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span>{String(value || "YYYY-MM-DD")}</span>
        <CalendarDays size={16} />
      </button>
      {open && (
        <div className="calendar-popover">
          <header>
            <button
              type="button"
              className="icon-button"
              aria-label="Previous month"
              onClick={() => setMonth(new Date(y, m - 1, 1))}
            >
              <ChevronLeft size={16} />
            </button>
            <strong>
              {month.toLocaleDateString(getIntlLocale(), {
                month: "long",
                year: "numeric",
              })}
            </strong>
            <button
              type="button"
              className="icon-button"
              aria-label="Next month"
              onClick={() => setMonth(new Date(y, m + 1, 1))}
            >
              <ChevronRight size={16} />
            </button>
          </header>
          <div className="calendar-grid">
            {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
              <span key={d}>{d}</span>
            ))}
            {Array.from({ length: offset }, (_, i) => (
              <span key={"blank" + i} />
            ))}
            {Array.from({ length: days }, (_, i) => {
              const date = `${y}-${String(m + 1).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`;
              return (
                <button
                  type="button"
                  key={date}
                  className={date === value ? "selected" : ""}
                  aria-label={date}
                  disabled={
                    !!(props.min && date < String(props.min)) ||
                    !!(props.max && date > String(props.max))
                  }
                  onClick={() => pick(date)}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
          <footer>
            <button type="button" onClick={() => pick("")}>
              {t("Clear")}
            </button>
            <button
              type="button"
              onClick={() =>
                pick(
                  new Date().toLocaleDateString("en-CA", {
                    timeZone: "Asia/Shanghai",
                  }),
                )
              }
            >
              {t("Today")}
            </button>
          </footer>
        </div>
      )}
    </div>
  );
}
export function ConfirmDialog({
  title,
  children,
  onCancel,
  onConfirm,
  confirmLabel = "Submit",
  danger = false,
}: {
  title: string;
  children: ReactNode;
  onCancel: () => void;
  onConfirm: () => void;
  confirmLabel?: string;
  danger?: boolean;
}) {
  return (
    <Modal title={t(title)} onClose={onCancel}>
      <div className="modal-body confirm-copy">{children}</div>
      <footer className="modal-footer">
        <button className="button" onClick={onCancel}>
          {t("Cancel")}
        </button>
        <button
          className={`button ${danger ? "danger" : "primary"}`}
          onClick={onConfirm}
        >
          {t(confirmLabel)}
        </button>
      </footer>
    </Modal>
  );
}
