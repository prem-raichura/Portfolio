import { motion } from "framer-motion";
import ProjectIcon from "./ProjectIcon.jsx";
import ProjectLinks from "./ProjectLinks.jsx";
import ProjectTags from "./ProjectTags.jsx";

// A project in the "Show More" pop-up.
export default function ProjectCard({ project }) {
  return (
    <motion.div
      whileHover={{ scale: 1.03 }}
      transition={{ duration: 0.3 }}
      className="bg-secondary/70 border border-white/10 backdrop-blur-xl rounded-xl p-6 shadow-md hover:border-highlight/30 transition-all"
    >
      <div className="flex justify-between items-start mb-3">
        <h3 className="text-xl font-bold text-text flex items-center gap-2">
          <ProjectIcon type={project.type} /> {project.title}
        </h3>

        <div className="flex gap-3">
          <ProjectLinks project={project} iconClassName="text-accent hover:text-highlight" />
        </div>
      </div>

      <p className="text-accent mb-6 font-mono whitespace-pre-line">{project.description}</p>

      <ProjectTags tags={project.tags} />
    </motion.div>
  );
}
