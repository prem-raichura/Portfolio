import { useEffect } from "react";
import Footer from "./components/Footer.jsx";
import LoadError from "./components/LoadError.jsx";
import Name from "./components/Name.jsx";
import Sheet from "./components/Sheet.jsx";
import { usePortfolio } from "./hooks/usePortfolio.js";
import { isInFrame } from "./lib/arrival.js";
import { track } from "./services/portfolioApi.js";

// known: the resume, if it is there from the start
export default function App({ known }) {
  const { status, resume, retry } = usePortfolio(known);
  useEffect(() => {
    if (!isInFrame()) track("visit");
  }, []);

  return (
    <div className="desk" id="top">
      <header>
        <Name />
      </header>
      {status === "loading" && (
        <p role="status" className="loading">
          Loading the resume
        </p>
      )}
      {status === "error" && <LoadError onRetry={retry} />}
      {status === "ready" && (
        <>
          <Sheet resume={resume} />
          <Footer resume={resume} />
        </>
      )}
    </div>
  );
}
