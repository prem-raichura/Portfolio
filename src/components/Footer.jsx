import { useRef } from "react";
import { CLOSING, NAME, ROLE } from "../content/resume.js";
import { useArrived } from "../hooks/useArrived.js";
import { prefersReducedMotion } from "../lib/motion.js";
import OutLink from "./OutLink.jsx";
import ProfileLinks from "./ProfileLinks.jsx";

function backToTop(event) {
  event.preventDefault();
  window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
}

export default function Footer({ resume }) {
  const edgeRef = useRef(null);
  const arrived = useArrived(edgeRef); // the card drops out when the sheet's lower edge shows
  const { email, githubUrl, profiles } = resume;

  return (
    <>
      <i ref={edgeRef} aria-hidden="true" />
      <footer className="footer" data-arrived={arrived ? "" : undefined}>
        <div className="footer-main">
          <div className="card">
            <h2>{NAME}</h2>
            <p>{ROLE}</p>
            {email && <a href={`mailto:${email}`}>{email}</a>}
            <ProfileLinks profiles={profiles} className="card-profiles" />
          </div>
          <div className="closing">
            <h2>{CLOSING.title}</h2>
            <p>{CLOSING.text}</p>
            {CLOSING.fullPortfolioUrl ? (
              <a className="button" href={CLOSING.fullPortfolioUrl}>
                Explore My Full Portfolio →
              </a>
            ) : (
              githubUrl && (
                <OutLink className="button" href={githubUrl} event="github-click">
                  See my work on GitHub →
                </OutLink>
              )
            )}
          </div>
        </div>
        <div className="footer-end">
          <p>
            © {new Date().getFullYear()} {NAME}
          </p>
          <a href="#top" onClick={backToTop}>
            Back to top
          </a>
        </div>
      </footer>
    </>
  );
}
