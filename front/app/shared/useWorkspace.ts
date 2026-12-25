import { useState, useEffect, useRef, useCallback } from "react";
import type { State, Results } from "./models";
import { request } from "./api";
import { io } from "socket.io-client";

export function useWorkspace() {
  const [data, set] = useState<State>();
  const [error, warn] = useState("");
  const [pending, lock] = useState(false);
  const [notice, say] = useState("");
  const sequence = useRef(0);
  const load = useCallback(async () => {
    const current = ++sequence.current;
    try {
      const state = await request("state");
      if (current === sequence.current) set(state);
    } catch (e) {
      if (current === sequence.current) warn((e as Error).message);
    }
  }, []);
  useEffect(() => {
    load();
    const socket = io({
      path: "/api/live",
      addTrailingSlash: false,
      transports: ["polling", "websocket"],
    });
    socket.on("refresh", load);
    const timer = setInterval(load, 15000);
    return () => {
      sequence.current++;
      socket.disconnect();
      clearInterval(timer);
    };
  }, [load]);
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
      done(result);
    } catch (e) {
      warn((e as Error).message);
    } finally {
      await load();
      lock(false);
    }
  }
  return { data, error, warn, notice, say, act, pending, load };
}
