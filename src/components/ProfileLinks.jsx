import OutLink from "./OutLink.jsx";

// LinkedIn, GitHub, Google Scholar and the other profiles from the admin.
export default function ProfileLinks({ profiles, className }) {
  return (
    <div className={className}>
      {profiles.map(({ name, label, href }) => (
        <OutLink key={name} href={href} event={name === "github" ? "github-click" : undefined}>
          {label}
        </OutLink>
      ))}
    </div>
  );
}
