import { motion } from "framer-motion";
import { BrainCircuit, Cloud, Code, Database, Server } from "lucide-react";
import SkillCard from "../components/skills/SkillCard.jsx";
import { usePortfolio } from "../hooks/usePortfolio.js";

// PortOS has no icon for a skill group, so these repeat in order.
const ICONS = [Code, Server, BrainCircuit, Database, Cloud];

export default function Skills() {
  const { skills } = usePortfolio();

  return (
    <section id="skills" className="py-20 md:py-32">
      <motion.div
        className="container mx-auto max-w-6xl px-4 md:px-8"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.1 }}
        transition={{ staggerChildren: 0.1 }}
      >
        <motion.h2
          className="text-5xl font-bold text-center mb-16"
          variants={{
            hidden: { opacity: 0, y: -50 },
            visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
          }}
        >
          My Technical Toolkit ⚙️
        </motion.h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {skills.map((category, i) => (
            <SkillCard key={category.title} category={category} icon={ICONS[i % ICONS.length]} />
          ))}
        </div>
      </motion.div>
    </section>
  );
}
