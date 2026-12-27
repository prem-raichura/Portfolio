import OutLink from "./OutLink.jsx";

// One line of the resume. With details, the title is a button that opens them in place.
export default function Entry({ entry, isOpen, onToggle }) {
  const { id, title, meta, when, details, href, link, track } = entry;
  const detailsId = `details-${id}`;

  return (
    <li className="entry" data-reveal="" data-open={isOpen ? "" : undefined}>
      <h3>
        {details ? (
          <button type="button" aria-expanded={isOpen} aria-controls={detailsId} onClick={() => onToggle(id)}>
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
            {link && (
              <p>
                <OutLink href={link.href} event="live-demo-click" record={track}>
                  {link.label}
                </OutLink>
              </p>
            )}
          </div>
        </div>
      )}
    </li>
  );
}
