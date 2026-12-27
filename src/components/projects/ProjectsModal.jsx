import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import ProjectCard from "./ProjectCard.jsx";

// Every project, with a filter button for each project type in use.
export default function ProjectsModal({ projects, filter, onFilterChange, onClose }) {
  const filters = ["all", ...new Set(projects.map((project) => project.type))];
  const visibleProjects =
    filter === "all" ? projects : projects.filter((project) => project.type === filter);

  return (
    <motion.div
      className="fixed inset-0 backdrop-blur-sm flex justify-center items-center z-50 p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
    >
      <motion.div
        layout
        transition={{ type: "spring", stiffness: 250, damping: 30 }}
        initial={{ opacity: 0, scale: 0.92, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 30 }}
        className="bg-gradient-to-b from-secondary/80 to-primary/80 rounded-3xl p-8 max-w-6xl w-full max-h-[90vh] overflow-y-auto relative border border-white/10 shadow-2xl backdrop-blur-xl scrollbar-custom"
      >
        {/* Close Button */}
        <motion.button
          whileHover={{ scale: 1.15, rotate: 90 }}
          whileTap={{ scale: 0.95 }}
          onClick={onClose}
          className="absolute top-4 right-4 text-accent hover:text-highlight transition z-20"
          aria-label="Close modal"
        >
          <X size={26} />
        </motion.button>

        {/* Filter Buttons */}
        <div className="relative flex flex-wrap justify-center gap-3 mb-10 mt-4 p-3 bg-white/5 backdrop-blur-md rounded-2xl border border-white/10 shadow-inner">
          {filters.map((cat) => (
            <motion.button
              key={cat}
              onClick={() => onFilterChange(cat)}
              layout
              transition={{ type: "spring", stiffness: 300, damping: 26 }}
              className={`relative px-5 py-2.5 text-lg rounded-full font-semibold transition-all duration-300 
                ${filter === cat ? "text-white" : "text-accent hover:text-highlight"} 
                after:content-[''] after:absolute after:left-1/2 after:bottom-[8px] after:h-[2px] after:w-[65%] 
                after:-translate-x-1/2 after:bg-current after:rounded-full 
                after:scale-x-0 after:origin-left after:transition-transform after:duration-300 after:ease-out 
                hover:after:scale-x-100 ${filter === cat ? "after:scale-x-100" : ""}`}
            >
              {filter === cat && (
                <motion.div
                  layoutId="bubble"
                  transition={{ type: "spring", stiffness: 300, damping: 26 }}
                  className="absolute inset-0 rounded-2xl bg-highlight/90 shadow-md"
                />
              )}
              <span className="relative z-10">
                {cat.charAt(0).toUpperCase() + cat.slice(1)}
              </span>
            </motion.button>
          ))}
        </div>

        {/* Filtered Projects */}
        <motion.div
          layout
          transition={{ duration: 0.5 }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-6 pb-4"
        >
          <AnimatePresence mode="popLayout">
            {visibleProjects.map((project) => (
              <motion.div
                key={project.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.4 }}
              >
                <ProjectCard project={project} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
