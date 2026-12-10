import { seed } from "./seed";
import type { Database } from "../domain/types";
/** Replace this adapter with an HTTP implementation when the API is available. */
export interface Repository {
  load(): Database;
  save(data: Database): void;
}
export class LocalRepository implements Repository {
  private key = "tracelink.demo.v1";
  load(): Database {
    const raw = localStorage.getItem(this.key);
    if (!raw) return structuredClone(seed);
    const data = JSON.parse(raw) as Database;
    if (
      data.version !== 1 ||
      !["stories", "cases", "companies", "activities", "comments"].every((k) =>
        Array.isArray(data[k as keyof Database]),
      )
    )
      throw new Error("本地数据版本不兼容，请备份浏览器数据后再处理");
    return data;
  }
  save(data: Database) {
    localStorage.setItem(this.key, JSON.stringify(data));
  }
}
