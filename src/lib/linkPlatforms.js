import {
  BookOpen,
  Github,
  Globe,
  GraduationCap,
  Instagram,
  Link as LinkIcon,
  Linkedin,
  Mail,
  Twitter,
} from "lucide-react";

// Icon, colour and label for each link name used in the PortOS profile.
const PLATFORMS = {
  github: { icon: Github, color: "text-text", label: "GitHub" },
  linkedin: { icon: Linkedin, color: "text-blue-400", label: "LinkedIn" },
  twitter: { icon: Twitter, color: "text-sky-400", label: "Twitter" },
  x: { icon: Twitter, color: "text-sky-400", label: "X" },
  website: { icon: Globe, color: "text-highlight", label: "Website" },
  email: { icon: Mail, color: "text-highlight", label: "Email" },
  mail: { icon: Mail, color: "text-highlight", label: "Email" },
  orcid: { icon: BookOpen, color: "text-green-500", label: "ORCID" },
  scholar: { icon: GraduationCap, color: "text-yellow-500", label: "Google Scholar" },
  googlescholar: { icon: GraduationCap, color: "text-yellow-500", label: "Google Scholar" },
  instagram: { icon: Instagram, color: "text-pink-400", label: "Instagram" },
};

export function getPlatform(name) {
  return (
    PLATFORMS[name.toLowerCase()] ?? {
      icon: LinkIcon,
      color: "text-highlight",
      label: name.charAt(0).toUpperCase() + name.slice(1),
    }
  );
}
