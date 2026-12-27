import { track } from "../services/portfolioApi.js";

// A link to another site. With an event name, the click is counted in the PortOS analytics.
export default function OutLink({ href, event, record, className, children }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      onClick={event ? () => track(event, record) : undefined}
    >
      {children}
    </a>
  );
}
