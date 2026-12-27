import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { fetchPortfolio } from "../api/portos.js";
import { mapPortfolio } from "../lib/mappers.jsx";

const PortfolioCtx = createContext(null);

export function PortfolioProvider({ children }) {
  // null → mapPortfolio returns empty; the site fills in once the API responds.
  const [root, setRoot] = useState(null);

  useEffect(() => {
    let alive = true;
    fetchPortfolio()
      .then((data) => {
        if (alive && data) setRoot(data); // populate from the API
      })
      .catch(() => {
        /* API unreachable → stays empty, no crash */
      });
    return () => {
      alive = false;
    };
  }, []);

  const value = useMemo(() => mapPortfolio(root), [root]);

  return <PortfolioCtx.Provider value={value}>{children}</PortfolioCtx.Provider>;
}

export function usePortfolio() {
  const ctx = useContext(PortfolioCtx);
  if (!ctx) throw new Error("usePortfolio must be used within <PortfolioProvider>");
  return ctx;
}
