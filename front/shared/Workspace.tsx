"use client";
import {
  createContext,
  useContext,
  type ReactNode,
  useState,
  useRef,
  useEffect,
} from "react";
import { usePathname } from "next/navigation";
import { Shell } from "./Shell";
import { SignIn } from "@/features/auth/SignIn";
import type { Mutation, Message, State, Results } from "./models";
import { useLiveState } from "./useLiveState";
import { request } from "./api";

type Workspace = Mutation & { data: State; warn: Message; say: Message };
const Context = createContext<Workspace | null>(null);
export function useWorkspace() {
  const value = useContext(Context);
  if (!value) throw Error("Workspace provider is missing");
  return value;
}

export function WorkspaceLayout({ children }: { children: ReactNode }) {
  const { data, error, load } = useLiveState();
  const [notice, say] = useState("");
  const pathname = usePathname();
  if (!data)
    return <SignIn error={error} notice={notice} say={say} onSuccess={load} />;
  return (
    <Shell org={data.org} demo={data.demo}>
      <main>
        {error && <p role="alert">{error}</p>}
        <RouteActions key={pathname} data={data} load={load}>
          {children}
        </RouteActions>
      </main>
    </Shell>
  );
}

function RouteActions({
  data,
  load,
  children,
}: {
  data: State;
  load: () => Promise<void>;
  children: ReactNode;
}) {
  const [pending, lock] = useState(false);
  const [notice, say] = useState("");
  const [error, warn] = useState("");
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  async function act<K extends keyof Results>(
    action: K,
    body: unknown,
    done: (r: Results[K]) => void,
  ) {
    lock(true);
    warn("");
    say("");
    try {
      const result = await request(action, body);
      if (mounted.current) done(result);
    } catch (e) {
      warn((e as Error).message);
    } finally {
      await load();
      lock(false);
    }
  }
  return (
    <Context.Provider value={{ data, act, pending, warn, say }}>
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {children}
    </Context.Provider>
  );
}
