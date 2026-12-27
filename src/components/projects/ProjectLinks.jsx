import { ExternalLink, Github } from "lucide-react";
import { track } from "../../services/portfolioApi.js";

export default function ProjectLinks({ project, iconClassName }) {
  return (
    <>
      {project.githubUrl && (
        <a
          href={project.githubUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${project.title} on GitHub`}
          onClick={() => track("github-click", project)}
        >
          <Github size={20} className={iconClassName} />
        </a>
      )}
      {project.liveUrl && (
        <a
          href={project.liveUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${project.title}`}
          onClick={() => track("live-demo-click", project)}
        >
          <ExternalLink size={20} className={iconClassName} />
        </a>
      )}
    </>
  );
}
