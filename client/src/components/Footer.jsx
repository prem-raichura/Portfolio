import React from "react";
import { motion } from "framer-motion";
import { usePortfolio } from "../context/PortfolioContext.jsx";

const Footer = () => {
  const { profile, socials } = usePortfolio();
  const currentYear = new Date().getFullYear();
  const links = socials;

  return (
    <footer className="py-10 bg-primary/80 border-t border-secondary/50 relative z-50">
      <div className="container mx-auto max-w-6xl px-4 md:px-6">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
          {/* LEFT TEXT */}
          <p className="text-accent text-sm text-center sm:text-left">
            &copy; {currentYear} {profile.name}. Crafted with passion and code.
          </p>

          {/* Hidden visitor counter (kept but optimized) */}
          <div className="hidden">
            <img
              src="https://hits.sh/premraichura.me.svg?style=flat&label=Visitors&color=111827&labelColor=111827"
              alt="Visitor Count"
              className="h-5"
              loading="lazy"
            />
          </div>

          {/* SOCIAL ICONS */}
          <nav
            className="flex space-x-6"
            aria-label="Social Media Links"
          >
            {links.map((link) => (
              <motion.a
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={link.label}
                className="text-accent hover:text-highlight transition-colors"
                whileHover={{ scale: 1.1, rotate: [0, 5, -5, 0] }}
                transition={{ duration: 0.3 }}
              >
                <link.icon size={20} />
              </motion.a>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
