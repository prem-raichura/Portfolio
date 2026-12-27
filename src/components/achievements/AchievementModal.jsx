import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Award, ChevronLeft, ChevronRight, ExternalLink, Linkedin, X } from "lucide-react";
import { useSlideshow } from "../../hooks/useSlideshow.js";
import { toWebp } from "../../lib/toWebp.js";

const SLIDE_MS = 4000;

const NAV_BUTTON_CLASSES =
  "bg-primary/40 hover:bg-primary/60 backdrop-blur-md text-highlight p-3 rounded-full border border-white/20 shadow-lg transition z-[60]";

// direction: 1 when moving to the next achievement, -1 when moving back
const slideVariants = {
  initial: (direction) => ({
    x: direction > 0 ? 150 : -150,
    opacity: 0,
    scale: 0.96,
  }),
  animate: {
    x: 0,
    opacity: 1,
    scale: 1,
    transition: { duration: 0.45, ease: "easeOut" },
  },
  exit: (direction) => ({
    x: direction > 0 ? -150 : 150,
    opacity: 0,
    scale: 0.96,
    transition: { duration: 0.35, ease: "easeIn" },
  }),
};

function Photos({ images, alt }) {
  const image = images[useSlideshow(images.length, SLIDE_MS)];

  return (
    <div className="relative w-full h-72 md:h-[22rem] rounded-xl mb-4 overflow-hidden border border-white/10 bg-transparent flex items-center justify-center shadow-inner">
      <AnimatePresence mode="wait">
        <motion.picture
          key={image}
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.97 }}
          transition={{ duration: 0.6, ease: "easeInOut" }}
          className="flex items-center justify-center w-full h-full"
        >
          <source srcSet={toWebp(image)} type="image/webp" />
          <img
            src={image}
            alt={alt}
            loading="lazy"
            className="max-w-full max-h-full object-contain blur-md transition-all duration-500"
            onLoad={(e) => e.currentTarget.classList.remove("blur-md")}
          />
        </motion.picture>
      </AnimatePresence>
    </div>
  );
}

export default function AchievementModal({ achievements, initialId, onClose }) {
  const [index, setIndex] = useState(() => achievements.findIndex(({ id }) => id === initialId));
  const [direction, setDirection] = useState(0);
  const current = achievements[index];

  // Without photos the box is short, so on small screens the arrows sit below it.
  const navPosition = current.images.length
    ? "top-1/2 -translate-y-1/2"
    : "bottom-6 lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2";

  const move = useCallback(
    (step) => {
      if (!achievements[index + step]) return;
      setDirection(step);
      setIndex(index + step);
    },
    [achievements, index]
  );

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") move(1);
      if (e.key === "ArrowLeft") move(-1);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [move, onClose]);

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 backdrop-blur-md flex justify-center items-center z-50 p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: { duration: 0.4 } }}
        role="dialog"
        aria-modal="true"
        aria-label={`${current.title} details`}
      >
        <motion.div
          key={current.id}
          custom={direction}
          variants={slideVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          className="bg-gradient-to-b from-secondary/80 to-primary/80 rounded-2xl p-6 max-w-3xl w-full max-h-[85vh] overflow-y-auto scrollbar-custom relative border border-white/10 shadow-[0_0_30px_rgba(0,0,0,0.5)] backdrop-blur-xl"
        >
          <motion.button
            whileHover={{ scale: 1.15, rotate: 90 }}
            whileTap={{ scale: 0.95 }}
            onClick={onClose}
            className="absolute top-4 right-4 text-accent hover:text-highlight transition z-20"
            aria-label="Close modal"
          >
            <X size={26} />
          </motion.button>

          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3 mb-2">
              <Award size={28} />
              <h2 className="text-2xl md:text-3xl font-bold text-text drop-shadow-sm">
                {current.title}
              </h2>
            </div>

            {current.images.length > 0 && <Photos images={current.images} alt={current.title} />}

            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex-1 rounded-xl p-4 bg-gradient-to-r from-primary/30 via-secondary/40 to-primary/30 border border-white/10 shadow-inner overflow-hidden">
                <p className="text-accent font-mono leading-relaxed text-base">{current.description}</p>
              </div>

              {current.credentialUrl && (
                <a
                  href={current.credentialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg text-highlight border border-highlight/30 hover:bg-highlight/10 transition-all duration-300 shrink-0"
                >
                  <ExternalLink size={18} strokeWidth={2} />
                  {current.credentialLabel}
                </a>
              )}

              {current.linkedinUrl && (
                <a
                  href={current.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg text-highlight border border-highlight/30 hover:bg-highlight/10 transition-all duration-300 shrink-0"
                  aria-label="Open LinkedIn"
                >
                  <Linkedin size={18} strokeWidth={2} />
                  View on LinkedIn
                </a>
              )}
            </div>
          </div>
        </motion.div>

        {/* Outside the box, so they don't move when it changes size */}
        {index > 0 && (
          <button
            onClick={() => move(-1)}
            className={`absolute left-4 ${navPosition} ${NAV_BUTTON_CLASSES}`}
            aria-label="Previous achievement"
          >
            <ChevronLeft size={28} />
          </button>
        )}
        {index < achievements.length - 1 && (
          <button
            onClick={() => move(1)}
            className={`absolute right-4 ${navPosition} ${NAV_BUTTON_CLASSES}`}
            aria-label="Next achievement"
          >
            <ChevronRight size={28} />
          </button>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
