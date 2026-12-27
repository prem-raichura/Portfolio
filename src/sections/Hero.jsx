import { Suspense } from "react";
import { OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { motion } from "framer-motion";
import { ArrowUpRight, Github } from "lucide-react";
import RotatingShape from "../components/canvas/RotatingShape.jsx";
import { usePortfolio } from "../hooks/usePortfolio.js";
import { track } from "../services/portfolioApi.js";

export default function Hero() {
  const { profile } = usePortfolio();

  return (
    <section
      id="home"
      className="h-screen w-full relative overflow-hidden"
      aria-label="Hero section"
    >
      <div className="container mx-auto max-w-6xl h-full flex flex-col md:flex-row 
                      items-center justify-center md:justify-between px-4 md:px-8">

        {/* LEFT CONTENT */}
        <div className="relative z-10 w-full md:w-3/5 text-center md:text-left">
          <motion.h1
            className="text-4xl md:text-7xl font-black text-white font-handwritten"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5 }}
          >
            {profile.name}
          </motion.h1>

          <motion.p
            className="max-w-xl text-lg md:text-2xl text-pink-400 mt-6 font-handwritten"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.7 }}
          >
            {profile.headline}
          </motion.p>

          {/* BUTTONS */}
          <motion.div
            className="mt-8 flex flex-col sm:flex-row gap-4 w-full justify-center md:justify-start"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.9 }}
          >
            {/* Resume Button */}
            {profile.resumeUrl && (
              <a
                href={profile.resumeUrl}
                download
                onClick={() => track("resume-download")}
                aria-label="Download resume"
                className="flex items-center justify-center w-full sm:w-auto gap-2 px-6 py-3 bg-white
                           text-black font-medium rounded-lg shadow-lg hover:bg-gray-100
                           transition-all duration-300"
              >
                <ArrowUpRight size={18} />
                Resume
              </a>
            )}

            {/* GitHub Button */}
            {profile.githubUrl && (
              <a
                href={profile.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => track("github-click")}
                aria-label="Open GitHub profile"
                className="flex items-center justify-center w-full sm:w-auto gap-2 px-6 py-3 border
                           border-white text-white font-medium rounded-lg hover:bg-white hover:text-black
                           transition-all duration-300"
              >
                <Github size={18} />
                GitHub
              </a>
            )}
          </motion.div>
        </div>

        {/* RIGHT COLUMN - Canvas */}
        <div className="relative w-full md:w-2/5 h-1/2 md:h-full">
          <Canvas
            gl={{ alpha: true }}
            style={{ background: "transparent" }}
            className="absolute inset-0 z-0"
            camera={{ position: [0, 0, 5] }}
          >
            <Suspense fallback={null}>
              <ambientLight intensity={0.2} />
              <pointLight position={[10, 10, 10]} intensity={1.0} />
              <RotatingShape />
              <OrbitControls
                enableZoom={false}
                enablePan={false}
                autoRotate
                autoRotateSpeed={0.4}
              />
            </Suspense>
          </Canvas>
        </div>
      </div>
    </section>
  );
}
