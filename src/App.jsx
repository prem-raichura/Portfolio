import { useCallback, useState } from "react";
import { AnimatePresence } from "framer-motion";
import PlexusBackground from "./components/canvas/PlexusBackground.jsx";
import Footer from "./components/layout/Footer.jsx";
import LoadError from "./components/layout/LoadError.jsx";
import Loader from "./components/layout/Loader.jsx";
import Navbar from "./components/layout/Navbar.jsx";
import { usePortfolioStatus } from "./hooks/usePortfolio.js";
import About from "./sections/About.jsx";
import Achievements from "./sections/Achievements.jsx";
import Contact from "./sections/Contact.jsx";
import Experience from "./sections/Experience.jsx";
import Hero from "./sections/Hero.jsx";
import Projects from "./sections/Projects.jsx";
import Skills from "./sections/Skills.jsx";

export default function App() {
  const { status, retry } = usePortfolioStatus();
  const [introDone, setIntroDone] = useState(false);
  const finishIntro = useCallback(() => setIntroDone(true), []);

  // The loader stays until the data is here, so no section ever renders empty.
  const showLoader = !introDone || status === "loading";

  return (
    <>
      <AnimatePresence>{showLoader && <Loader key="loader" onDone={finishIntro} />}</AnimatePresence>

      {!showLoader && status === "error" && <LoadError onRetry={retry} />}

      {!showLoader && status === "ready" && (
        <>
          <PlexusBackground />
          <Navbar />
          <main className="pt-20 md:pt-0">
            <Hero />
            <About />
            <Skills />
            <Projects />
            <Experience />
            <Achievements />
            <Contact />
          </main>
          <Footer />
        </>
      )}
    </>
  );
}
