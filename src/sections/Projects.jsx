import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import ProjectsModal from "../components/projects/ProjectsModal.jsx";
import ProjectTimelineItem from "../components/projects/ProjectTimelineItem.jsx";
import ShowMoreButton from "../components/projects/ShowMoreButton.jsx";
import { usePortfolio } from "../hooks/usePortfolio.js";

export default function Projects() {
  const { projects } = usePortfolio();
  const [showModal, setShowModal] = useState(false);
  const [filter, setFilter] = useState("all");

  // The timeline shows only projects marked "featured" in the PortOS admin.
  const featuredProjects = projects.filter((project) => project.featured);

  return (
    <section id="projects" className="py-20 md:py-32">
      <div className="container mx-auto max-w-6xl px-4 md:px-6">
        <motion.h2
          className="text-5xl font-bold text-center mb-16 flex items-center justify-center gap-3 font-handwritten"
          initial={{ opacity: 0, y: -50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.5 }}
        >
          Projects & Research 🚀
        </motion.h2>

        <div className="relative">
          {/* Left Line */}
          <motion.div
            className="absolute top-0 left-0 h-full w-1.5 bg-secondary rounded-full origin-top hidden md:block"
            initial={{ scaleY: 0 }}
            whileInView={{ scaleY: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1, ease: "easeOut", delay: 0.5 }}
          />
          {/* Right Line */}
          <motion.div
            className="absolute top-0 right-0 h-full w-1.5 bg-secondary rounded-full origin-top hidden md:block"
            initial={{ scaleY: 0 }}
            whileInView={{ scaleY: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1, ease: "easeOut", delay: 0.5 }}
          />

          <div className="relative">
            {featuredProjects.map((project, i) => (
              <ProjectTimelineItem key={project.id} project={project} index={i} />
            ))}
          </div>
        </div>

        <div className="flex justify-center mt-10">
          <ShowMoreButton onClick={() => setShowModal(true)} />
        </div>
      </div>

      <AnimatePresence>
        {showModal && (
          <ProjectsModal
            projects={projects}
            filter={filter}
            onFilterChange={setFilter}
            onClose={() => setShowModal(false)}
          />
        )}
      </AnimatePresence>
    </section>
  );
}
