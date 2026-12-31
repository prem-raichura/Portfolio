import { useCallback, useEffect, useState } from "react";
import { showContent } from "../lib/arrival.js";
import { buildResume } from "../lib/buildResume.js";
import { fetchPortfolio } from "../services/portfolioApi.js";

const LOADING = { status: "loading", resume: null };

// Loads the content once. status: "loading" | "ready" | "error"
// known: a resume to show from the start, until the new one has loaded
export function usePortfolio(known) {
  const [state, setState] = useState(known ? { status: "ready", resume: known } : LOADING);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    fetchPortfolio()
      .then((payload) => {
        const resume = buildResume(payload);
        showContent(payload);
        if (active) setState({ status: "ready", resume });
      })
      .catch((error) => {
        console.error(error);
        if (active && !known) setState({ status: "error", resume: null });
      });
    return () => {
      active = false;
    };
  }, [attempt, known]);

  const retry = useCallback(() => {
    setState(LOADING);
    setAttempt((count) => count + 1);
  }, []);

  return { ...state, retry };
}
