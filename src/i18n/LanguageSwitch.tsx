import { Languages } from "lucide-react";
import { setLocale, useLocale } from "./index";
export function LanguageSwitch() {
  const locale = useLocale();
  return (
    <div className="language-switch" role="group" aria-label="Language / 语言">
      <Languages size={15} aria-hidden="true" />
      <button
        type="button"
        lang="en"
        aria-label="Switch to English"
        aria-pressed={locale === "en"}
        className={locale === "en" ? "selected" : ""}
        onClick={() => setLocale("en")}
      >
        EN
      </button>
      <span aria-hidden="true">/</span>
      <button
        type="button"
        lang="zh-CN"
        aria-label="切换为中文"
        aria-pressed={locale === "zh"}
        className={locale === "zh" ? "selected" : ""}
        onClick={() => setLocale("zh")}
      >
        中文
      </button>
    </div>
  );
}
