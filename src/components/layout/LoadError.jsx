export default function LoadError({ onRetry }) {
  return (
    <main
      role="alert"
      className="min-h-screen flex flex-col items-center justify-center gap-6 px-4 text-center"
    >
      <h1 className="text-4xl font-bold text-text">The portfolio couldn't load</h1>
      <p className="text-lg text-accent">Check your connection, then try again.</p>
      <button
        type="button"
        onClick={onRetry}
        className="px-6 py-3 text-lg rounded-lg border border-highlight text-highlight hover:bg-highlight/10 transition-colors"
      >
        Try again
      </button>
    </main>
  );
}
