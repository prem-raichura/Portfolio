import { motion } from "framer-motion";
import { useInView } from "react-intersection-observer";
import ProjectIcon from "./ProjectIcon.jsx";
import ProjectLinks from "./ProjectLinks.jsx";
import ProjectTags from "./ProjectTags.jsx";

// A featured project on the timeline. Items alternate between left and right.
export default function ProjectTimelineItem({ project, index }) {
  const { ref, inView } = useInView({ triggerOnce: true, threshold: 0.5 });
  const isLeft = index % 2 === 0;

  const cardVariants = {
    hidden: { opacity: 0, x: isLeft ? -50 : 50 },
    visible: { opacity: 1, x: 0, transition: { duration: 0.6, ease: "easeOut" } },
  };

  return (
    <div ref={ref} className={`flex items-center w-full my-16 ${isLeft ? "justify-start" : "justify-end"}`}>
      <div className={`w-full md:w-10/12 ${isLeft ? "pr-8" : "pl-8"}`}>
        <motion.div
          className="p-6 mx-6 my-1 bg-secondary/60 backdrop-blur-xl border border-white/10 rounded-xl shadow-lg"
          variants={cardVariants}
          initial="hidden"
          animate={inView ? "visible" : "hidden"}
        >
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-2xl font-bold text-text flex items-center gap-2">
              <ProjectIcon type={project.type} /> {project.title}
            </h3>

            <div className="flex items-center gap-4 text-accent flex-shrink-0 ml-4">
              <ProjectLinks project={project} iconClassName="hover:text-highlight transition-colors" />
            </div>
          </div>

          <p className="text-accent mb-6 font-mono whitespace-pre-line">{project.description}</p>

          <ProjectTags tags={project.tags} />
        </motion.div>
      </div>
    </div>
  );
}
