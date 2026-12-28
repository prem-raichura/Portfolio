import { track } from "../services/portfolioApi.js";

// A link to another site. With an event name, the click is counted in the PortOS analytics.
// With a record, it also counts as a click on that project or paper.
// label is for screen readers, when the visible text is not clear on its own.
export default function OutLink({ href, event, record, className, label, children }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      aria-label={label}
      onClick={() => {
        if (event) track(event, record);
        if (record) track("project-click", record);
      }}
    >
      {children}
    </a>
  );
}
