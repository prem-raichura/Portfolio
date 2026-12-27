import { AnimatePresence, motion } from "framer-motion";
import { Award, ExternalLink, Linkedin } from "lucide-react";
import { useSlideshow } from "../../hooks/useSlideshow.js";
import { toWebp } from "../../lib/toWebp.js";

const SLIDE_MS = 4000;

export default function AchievementCard({ achievement, index, onOpen }) {
  const { images } = achievement;
  // Each card waits a little longer than the last, so they don't all change at once.
  const slide = useSlideshow(images.length, SLIDE_MS + Math.min(800, index * 120));
  const image = images[slide];
  const hasImages = images.length > 0;

  const open = () => onOpen(achievement);

  return (
    <motion.div
      className={`bg-transparent backdrop-blur-xl rounded-xl overflow-hidden border border-white/10 ring-1 ring-inset ring-white/10 ${hasImages ? "h-full" : ""} flex flex-col cursor-pointer hover:shadow-xl hover:shadow-black/40 transition-all`}
      initial={{ opacity: 0, y: 50 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.5 }}
      transition={{ duration: 0.5, delay: index * 0.08 }}
      whileHover={{ y: -5 }}
      onClick={open}
      role="button"
      aria-label={`Open achievement ${achievement.title}`}
      tabIndex={0}
      onKeyDown={(e) => {
        // Ignore keys pressed on the links inside the card
        if (e.target !== e.currentTarget) return;
        if (e.key === "Enter" || e.key === " ") open();
      }}
    >
      {hasImages && (
        <div className="relative w-full h-72 md:h-80 lg:h-80 bg-transparent flex items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.picture
              key={image}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.8, ease: "easeInOut" }}
              className="flex items-center justify-center w-full h-full"
            >
              <source srcSet={toWebp(image)} type="image/webp" />
              <img
                src={image}
                alt={achievement.title}
                loading="lazy"
                className="object-contain w-full h-full blur-sm transition-all duration-500"
                onLoad={(e) => e.currentTarget.classList.remove("blur-sm")}
                draggable={false}
              />
            </motion.picture>
          </AnimatePresence>
        </div>
      )}

      <div className="p-6 flex flex-col flex-grow bg-secondary/60">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-3">
            <Award size={24} className="shrink-0" />
            <h3 className="text-2xl font-bold text-text mb-1">{achievement.title}</h3>
          </div>

          {/* Keep clicks on the links from also opening the modal */}
          <div
            className="flex items-center gap-3 shrink-0 ml-3 empty:hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {achievement.credentialUrl && (
              <a
                href={achievement.credentialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-creamm hover:text-highlight transition-colors"
                aria-label={`${achievement.credentialLabel}: ${achievement.title}`}
                title={achievement.credentialLabel}
              >
                <ExternalLink size={20} />
              </a>
            )}
            {achievement.linkedinUrl && (
              <a
                href={achievement.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-creamm hover:text-highlight transition-colors"
                aria-label={`Open LinkedIn for ${achievement.title}`}
              >
                <Linkedin size={20} />
              </a>
            )}
          </div>
        </div>

        <p className="text-base text-accent flex-grow leading-relaxed font-mono">
          {achievement.description}
        </p>
      </div>
    </motion.div>
  );
}
