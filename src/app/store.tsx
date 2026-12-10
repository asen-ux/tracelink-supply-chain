import { t } from "../i18n";
import { createContext, useContext, useState, type ReactNode } from "react";
import { LocalRepository } from "../data/repository";
import { executeCommand, type Command } from "../data/service";
import type { Database } from "../domain/types";
const repository = new LocalRepository();
const Context = createContext<{
  db: Database;
  dispatch: (command: Command) => void;
} | null>(null);
export function StoreProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState(() => repository.load());
  const dispatch = (command: Command) => {
    const next = executeCommand(db, command);
    repository.save(next);
    setDb(next);
  };
  return (
    <Context.Provider value={{ db, dispatch }}>{t(children)}</Context.Provider>
  );
}
export function useStore() {
  const context = useContext(Context);
  if (!context) throw new Error("StoreProvider missing");
  return context;
}
