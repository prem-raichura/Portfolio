import { useCallback, useEffect, useMemo, useState } from "react";
import { mapPortfolio } from "../lib/mapPortfolio.js";
import { fetchPortfolio } from "../services/portfolioApi.js";
import { PortfolioContext } from "./PortfolioContext.js";

const LOADING = { status: "loading", portfolio: null };

export default function PortfolioProvider({ children }) {
  const [state, setState] = useState(LOADING); // status: "loading" | "ready" | "error"
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    fetchPortfolio()
      .then((data) => {
        const portfolio = mapPortfolio(data);
        if (active) setState({ status: "ready", portfolio });
      })
      .catch((error) => {
        console.error(error);
        if (active) setState({ status: "error", portfolio: null });
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setState(LOADING);
    setAttempt((count) => count + 1);
  }, []);

  const value = useMemo(() => ({ ...state, retry }), [state, retry]);

  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>;
}
