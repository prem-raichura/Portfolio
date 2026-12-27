import { motion } from "framer-motion";
import { Briefcase } from "lucide-react";
import { usePortfolio } from "../hooks/usePortfolio.js";

const formatMonth = (date) =>
  date ? new Date(date).toLocaleDateString(undefined, { month: "short", year: "numeric" }) : "";

export default function Experience() {
  const { experience } = usePortfolio();
  if (experience.length === 0) return null;

  return (
    <section id="experience" className="py-20 md:py-32">
      <div className="container mx-auto max-w-6xl px-4 md:px-6">
        <motion.h2
          className="text-5xl font-bold text-center mb-16 flex items-center justify-center gap-3 font-handwritten"
          initial={{ opacity: 0, y: -50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.5 }}
        >
          Experience 💼
        </motion.h2>

        <div className="space-y-8">
          {experience.map((job, i) => (
            <motion.div
              key={job.id}
              className="p-6 bg-secondary/60 backdrop-blur-xl border border-white/10 rounded-xl shadow-lg"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.5, delay: i * 0.08 }}
            >
              <div className="flex items-start gap-3">
                <Briefcase className="text-highlight mt-1 flex-shrink-0" size={22} />
                <div>
                  <h3 className="text-2xl font-bold text-text">
                    {job.role}
                    {job.company ? ` · ${job.company}` : ""}
                  </h3>
                  <p className="text-sm text-accent font-mono mt-1">
                    {formatMonth(job.startDate)} — {job.isCurrent ? "Present" : formatMonth(job.endDate)}
                  </p>
                  {job.description && (
                    <p className="text-accent mt-3 font-mono leading-relaxed whitespace-pre-line">
                      {job.description}
                    </p>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
