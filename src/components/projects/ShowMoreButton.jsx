import { motion } from "framer-motion";

export default function ShowMoreButton({ onClick }) {
  return (
    <motion.button
      onClick={onClick}
      initial="rest"
      whileHover="hover"
      whileTap={{ scale: 0.96 }}
      className="relative px-8 py-3 font-semibold rounded-xl overflow-hidden border border-highlight text-highlight transition-colors duration-300"
    >
      <div className="relative z-10 flex items-center justify-center">
        {/* Default */}
        <motion.span
          variants={{
            rest: { y: 0, opacity: 1 },
            hover: { y: -24, opacity: 0 },
          }}
          transition={{ duration: 0.3 }}
        >
          Show More
        </motion.span>

        {/* Hover */}
        <motion.span
          variants={{
            rest: { y: 24, opacity: 0 },
            hover: { y: 0, opacity: 1 },
          }}
          transition={{ duration: 0.3 }}
          className="absolute left-0 right-0 text-white"
        >
          Show More
        </motion.span>
      </div>

      {/* Fill */}
      <motion.div
        variants={{
          rest: { y: "100%" },
          hover: { y: "0%" },
        }}
        transition={{ duration: 0.35 }}
        className="absolute inset-0 z-0 bg-gradient-to-r from-highlight to-accent"
      />

      {/* Glow */}
      <motion.div
        variants={{
          rest: { opacity: 0 },
          hover: { opacity: 1 },
        }}
        transition={{ duration: 0.4 }}
        className="absolute inset-0 z-0 rounded-xl bg-white/10 blur-[3px]"
      />
    </motion.button>
  );
}
