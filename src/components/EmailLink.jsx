import { track } from "../services/portfolioApi.js";

// Opens the visitor's mail app. PortOS counts the click as a contact.
export default function EmailLink({ email }) {
  return (
    <a href={`mailto:${email}`} onClick={() => track("email-click")}>
      {email}
    </a>
  );
}
