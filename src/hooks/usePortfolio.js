import { useCallback, useEffect, useState } from "react";
import { buildResume } from "../lib/buildResume.js";
import { fetchPortfolio } from "../services/portfolioApi.js";

const LOADING = { status: "loading", resume: null };

// Loads the content once. status: "loading" | "ready" | "error"
export function usePortfolio() {
  const [state, setState] = useState(LOADING);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    fetchPortfolio()
      .then((payload) => {
        const resume = buildResume(payload);
        if (active) setState({ status: "ready", resume });
      })
      .catch((error) => {
        console.error(error);
        if (active) setState({ status: "error", resume: null });
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setState(LOADING);
    setAttempt((count) => count + 1);
  }, []);

  return { ...state, retry };
}
