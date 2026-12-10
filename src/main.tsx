import { t } from "./i18n";
import { Component, StrictMode, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/App";
import { StoreProvider } from "./app/store";
import "./styles.css";
class ErrorBoundary extends Component<
  { children: ReactNode },
  { error: string }
> {
  state = { error: "" };
  static getDerivedStateFromError(error: Error) {
    return { error: error.message };
  }
  render() {
    return this.state.error ? (
      <div className="startup-error">
        <h1>{t("工作区暂时无法打开")}</h1>
        <p>{t(this.state.error)}</p>
        <p>
          {t("请保留当前浏览器中的数据并联系维护者，避免清除未备份的内容。")}
        </p>
        <button className="button" onClick={() => location.reload()}>
          {t("重新加载 ")}
        </button>
      </div>
    ) : (
      this.props.children
    );
  }
}
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      <StoreProvider>
        <App />
      </StoreProvider>
    </ErrorBoundary>
  </StrictMode>,
);
