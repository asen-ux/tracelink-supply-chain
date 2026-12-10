import { storyZh } from "./story";
import { useSyncExternalStore } from "react";
import { en, demoDisplayNames } from "./en";
export type Locale = "en" | "zh";
const storageKey = "tracelink.locale";
function readLocale(): Locale {
  try {
    return localStorage.getItem(storageKey) === "zh" ? "zh" : "en";
  } catch {
    return "en";
  }
}
let locale: Locale = readLocale();
const listeners = new Set<() => void>();
export const getLocale = () => locale;
export const getIntlLocale = () => (locale === "en" ? "en-US" : "zh-CN");
function syncDocument() {
  if (typeof document !== "undefined") {
    document.documentElement.lang = locale === "en" ? "en" : "zh-CN";
    document.title =
      locale === "en"
        ? "TraceLink · Supply Chain Traceability"
        : "TraceLink · 供应链溯源平台";
  }
}
export function setLocale(value: Locale) {
  locale = value;
  try {
    localStorage.setItem(storageKey, value);
  } catch {
    /* Switching still works when storage is unavailable. */
  }
  syncDocument();
  listeners.forEach((fn) => fn());
}
export function useLocale() {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    getLocale,
    () => "en" as Locale,
  );
}
if (typeof window !== "undefined") {
  syncDocument();
  window.addEventListener("storage", (event) => {
    if (event.key === storageKey) {
      locale = readLocale();
      syncDocument();
      listeners.forEach((fn) => fn());
    }
  });
}
const zh: Record<string, string> = {
  ...storyZh,
  Overview: "工作台",
  Stories: "溯源报告",
  Cases: "溯源 Case",
  Companies: "供应商管理",
  Updates: "协作动态",
  "Enterprise workspace": "企业工作空间",
  "Traceability Team": "溯源团队",
  "Story Status": "Story 状态",
  "Internal Audit": "内审",
  "WORKSPACE OVERVIEW": "工作空间总览",
  "TRACEABILITY STORIES": "溯源报告",
  "TRACEABILITY CASES": "溯源 Case",
  "SUPPLY CHAIN MAP": "供应链地图",
  "SUPPLY COMPANIES": "供应商管理",
  ACTIVITY: "协作动态",
  "SYSTEM & INTEGRATIONS": "系统与集成",
  "TRACE THE ORIGIN": "追溯源头",
  "EVERY CONNECTION COUNTS": "每一环都值得信赖",
  "Company Full Legal Name": "公司英文全称",
  "Company Abbreviation": "公司英文简称",
  "Finished Product": "成品",
  "Raw Material": "原材料",
  Copper: "铜",
  Aluminum: "铝",
  Polymer: "聚合物",
  "PO Voltage": "PO# Voltage",
  "Packing List": "箱单",
};
/** Translate UI messages at render time. Stored business values remain stable. */
export function translate(value: string, language: Locale = locale): string {
  const key = value.replace(/\s+/g, " ").trim();
  if (language === "zh") return zh[key] ?? value;
  const exact = en[key] ?? demoDisplayNames[key];
  if (exact !== undefined) return exact;
  const patterns: [RegExp, (m: RegExpMatchArray) => string][] = [
    [/^查看 (.+)$/, (m) => `View ${m[1]}`],
    [/^选择(.+)$/, (m) => `Select ${translate(m[1], "en")}`],
    [
      /^删除 (.+) Tier (\d+)$/,
      (m) => `Delete ${translate(m[1], "en")} Tier ${m[2]}`,
    ],
    [
      /^(.+) Tier (\d+) 供应商$/,
      (m) => `${translate(m[1], "en")} Tier ${m[2]} Supply Company`,
    ],
    [/^(\d+) 个 Case 正在推进$/, (m) => `${m[1]} Cases in progress`],
    [
      /^(\d+) 个 Story 待创建 Case$/,
      (m) => `${m[1]} Stories pending Case creation`,
    ],
    [/^报告完成率 (.+)%$/, (m) => `${m[1]}% of Stories complete`],
    [/^关联 Case \((\d+)\)$/, (m) => `Cases (${m[1]})`],
    [/^(\d+) 个节点$/, (m) => `${m[1]} nodes`],
    [/^(\d+) 个 Case$/, (m) => `${m[1]} Cases`],
    [/^请填写(.+)$/, (m) => `Please enter ${translate(m[1], "en")}.`],
    [
      /^将 (Story|Case) 从「(.+)」更新为「(.+)」$/,
      (m) =>
        `Changed ${m[1]} Status from ${translate(m[2], "en")} to ${translate(m[3], "en")}`,
    ],
    [
      /^新增供应商「(.+)」$/,
      (m) => `Added Supply Company “${translate(m[1], "en")}”`,
    ],
  ];
  for (const [pattern, format] of patterns) {
    const match = key.match(pattern);
    if (match) return format(match);
  }
  if (key.includes("、"))
    return key
      .split("、")
      .map((x) => translate(x, "en"))
      .join(", ");
  return value;
}
/** Non-string children pass through; only explicitly rendered text is localized. */
export function t(value: string): string;
export function t<T>(value: T): T;
export function t<T>(value: T): T | string {
  return typeof value === "string" ? translate(value) : value;
}
export function searchText(value: string) {
  return `${value} ${translate(value, "en")} ${translate(value, "zh")}`.toLowerCase();
}
