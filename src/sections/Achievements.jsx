import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import AchievementCard from "../components/achievements/AchievementCard.jsx";
import AchievementModal from "../components/achievements/AchievementModal.jsx";
import { usePortfolio } from "../hooks/usePortfolio.js";

const GRID_COLUMNS = {
  1: "grid-cols-1",
  2: "grid-cols-1 sm:grid-cols-2",
  default: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
};

export default function Achievements() {
  const { achievements } = usePortfolio();
  const [selected, setSelected] = useState(null);

  return (
    <>
      <section id="achievements" className="py-20 md:py-28">
        <div className="container mx-auto max-w-7xl px-4 md:px-6">
          <motion.h2
            className="text-5xl font-bold text-center mb-14 flex items-center justify-center gap-3 font-handwritten z-[9999]"
            initial={{ opacity: 0, y: -40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ duration: 0.5 }}
          >
            Achievements 🏆
          </motion.h2>

          <div
            className={`grid gap-5 justify-center ${GRID_COLUMNS[achievements.length] ?? GRID_COLUMNS.default}`}
          >
            {achievements.map((achievement, i) => (
              <motion.div
                key={achievement.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
                viewport={{ once: true }}
                className="flex justify-center"
              >
                <div className="w-full max-w-[420px] md:max-w-[480px] lg:max-w-[440px]">
                  <AchievementCard achievement={achievement} index={i} onOpen={setSelected} />
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <AnimatePresence>
        {selected && (
          <AchievementModal
            achievements={achievements}
            initialId={selected.id}
            onClose={() => setSelected(null)}
          />
        )}
      </AnimatePresence>
    </>
  );
}
