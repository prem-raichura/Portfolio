import { useContext } from "react";
import { PortfolioContext } from "../context/PortfolioContext.js";

export function usePortfolioStatus() {
  const context = useContext(PortfolioContext);
  if (!context) throw new Error("usePortfolio must be used inside <PortfolioProvider>");
  return context;
}

// For the sections. App only renders them once the data has loaded.
export function usePortfolio() {
  return usePortfolioStatus().portfolio;
}
