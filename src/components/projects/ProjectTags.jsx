export default function ProjectTags({ tags }) {
  return (
    <div className="flex flex-wrap gap-2">
      {tags.map((tag) => (
        <span key={tag} className="bg-primary/70 text-creamm px-3 py-1 rounded-full text-sm">
          {tag}
        </span>
      ))}
    </div>
  );
}
