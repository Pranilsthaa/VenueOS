import { useState, useEffect, useRef, useCallback } from "react";
import { request } from "./api";
import type { State } from "./models";

export function useLiveState() {
  const [data, set] = useState<State>();
  const [error, warn] = useState("");

  const sequence = useRef(0);
  const load = useCallback(async () => {
    const current = ++sequence.current;
    try {
      const state = await request("state");
      if (current === sequence.current) {
        set(state);
        warn("");
      }
    } catch (e) {
      if (current === sequence.current) {
        const message = (e as Error).message;
        if (message === "Sign in") set(undefined);
        warn(message);
      }
    }
  }, []);
  useEffect(() => {
    load();
    let disposed = false;
    let socket: import("socket.io-client").Socket | undefined;
    void import("socket.io-client")
      .then(({ io }) => {
        if (disposed) return;
        socket = io({
          path: "/api/live",
          addTrailingSlash: false,
          transports: ["polling", "websocket"],
        });
        socket.on("refresh", load);
      })
      .catch(() => {
        /* Polling remains available if the socket chunk cannot load. */
      });
    const timer = setInterval(load, 15000);
    return () => {
      disposed = true;
      sequence.current++;
      socket?.disconnect();
      clearInterval(timer);
    };
  }, [load]);
  return { data, error, load };
}
