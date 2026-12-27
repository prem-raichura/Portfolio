import { BookOpen, Code2, Cpu, Globe, Layout, Server, Settings, Smartphone } from "lucide-react";

// Keys are the project types from the PortOS admin.
const ICONS = {
  research: [BookOpen, "text-blue-400"],
  webapp: [Globe, "text-indigo-500"],
  website: [Layout, "text-cyan-500"],
  models: [Cpu, "text-yellow-400"],
  project: [Code2, "text-green-400"],
  setup: [Settings, "text-orange-400"],
  app: [Smartphone, "text-emerald-500"],
  api: [Server, "text-purple-500"],
};

export default function ProjectIcon({ type }) {
  const [Icon, color] = ICONS[type] ?? ICONS.project;
  return <Icon size={20} className={color} />;
}
