import Footer from "./components/Footer.jsx";
import LoadError from "./components/LoadError.jsx";
import Name from "./components/Name.jsx";
import Sheet from "./components/Sheet.jsx";
import { usePortfolio } from "./hooks/usePortfolio.js";

export default function App() {
  const { status, resume, retry } = usePortfolio();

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
