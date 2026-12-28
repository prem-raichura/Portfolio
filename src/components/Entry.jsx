import { track } from "../services/portfolioApi.js";
import OutLink from "./OutLink.jsx";

// One line of the resume. With details, the title is a button that opens them in place.
export default function Entry({ entry, isOpen, onToggle }) {
  const { id, title, meta, when, details, href, links = [], record } = entry;
  const detailsId = `details-${id}`;

  const toggle = () => {
    if (record && !isOpen) track("project-click", record);
    onToggle(id);
  };

  return (
    <li className="entry" data-reveal="" data-open={isOpen ? "" : undefined}>
      <h3>
        {details ? (
          <button type="button" aria-expanded={isOpen} aria-controls={detailsId} onClick={toggle}>
            {title}
          </button>
        ) : href ? (
          <OutLink href={href}>{title}</OutLink>
        ) : (
          title
        )}
      </h3>
      {meta && <p className="quiet">{meta}</p>}
      {when && <p className="when">{when}</p>}
      {details && (
        <div className="details" id={detailsId}>
          <div>
            <p>{details}</p>
          </div>
        </div>
      )}
      {links.length > 0 && (
        <p className="links">
          {links.map((link) => (
            <OutLink
              key={link.label}
              href={link.href}
              event={link.event}
              record={link.record}
              label={`${link.label}: ${title}`}
            >
              {link.label}
            </OutLink>
          ))}
        </p>
      )}
    </li>
  );
}
