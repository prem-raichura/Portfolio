import { useRef } from "react";
import { motion, useMotionTemplate, useMotionValue } from "framer-motion";

export default function SkillCard({ category, icon: Icon }) {
  const cardRef = useRef(null);

  // A soft light follows the mouse across the card
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const background = useMotionTemplate`
    radial-gradient(
      300px at ${mouseX}px ${mouseY}px,
      rgba(0, 229, 255, 0.1),
      transparent 80%
    )
  `;

  const handleMouseMove = (e) => {
    const rect = cardRef.current.getBoundingClientRect();
    mouseX.set(e.clientX - rect.left);
    mouseY.set(e.clientY - rect.top);
  };

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      className="group relative bg-secondary/60 backdrop-blur-xl rounded-xl p-8 
                 border border-white/10 ring-1 ring-inset ring-white/10 
                 transition-all duration-300 hover:shadow-2xl hover:shadow-highlight/20 
                 overflow-hidden"
      variants={{
        hidden: { opacity: 0, y: 50 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { type: "spring", stiffness: 100 },
        },
      }}
      whileHover={{ y: -8 }}
    >
      <motion.div
        className="pointer-events-none absolute -inset-px rounded-xl opacity-0 
                   transition duration-300 group-hover:opacity-100"
        style={{ background }}
      />

      <div className="flex items-center gap-4 mb-6">
        <div className="transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6">
          <Icon size={32} className="text-highlight" />
        </div>
        <h3 className="text-2xl font-bold text-text relative">
          {category.title}
          <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-highlight 
                           transition-all duration-300 group-hover:w-full" />
        </h3>
      </div>

      <div className="flex flex-wrap gap-2">
        {category.items.map((skill) => (
          <span
            key={skill}
            className="bg-primary/70 text-creamm px-3 py-1 rounded-full text-lg"
          >
            {skill}
          </span>
        ))}
      </div>
    </motion.div>
  );
}
