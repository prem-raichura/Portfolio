import EmailLink from "../components/EmailLink.jsx";
import OutLink from "../components/OutLink.jsx";
import ProfileLinks from "../components/ProfileLinks.jsx";

export default function Contact({ resume }) {
  const { photo, resumeUrl, email, profiles } = resume;
  return (
    <section className="contact" aria-label="Contact">
      {photo && <img className="portrait" src={photo} alt="Prem Raichura" decoding="async" />}
      {resumeUrl && (
        <OutLink className="button button-dark" href={resumeUrl} event="resume-download">
          Resume
        </OutLink>
      )}
      {email && <EmailLink email={email} />}
      <ProfileLinks profiles={profiles} className="contact-profiles" />
    </section>
  );
}
