export default function LoadError({ onRetry }) {
  return (
    <main className="sheet" role="alert">
      <div className="intro">
        <p className="headline">The resume couldn't load.</p>
        <p className="quiet">Check your connection, then try again.</p>
        <button type="button" className="button button-dark mt-6" onClick={onRetry}>
          Try again
        </button>
      </div>
    </main>
  );
}
