import EmailLink from "../components/EmailLink.jsx";
import OutLink from "../components/OutLink.jsx";
import ProfileLinks from "../components/ProfileLinks.jsx";

export default function Contact({ resume }) {
  const { photo, resumeUrl, email, profiles } = resume;
  return (
    <section className="contact" aria-label="Contact" data-photo={photo ? "" : undefined}>
      {photo && <img className="portrait" src={photo} alt="Prem Raichura" decoding="async" />}
      <ProfileLinks profiles={profiles} className="contact-profiles" />
      {resumeUrl && (
        <OutLink className="button button-dark" href={resumeUrl} event="resume-download">
          Resume
        </OutLink>
      )}
      {email && <EmailLink email={email} />}
    </section>
  );
}
