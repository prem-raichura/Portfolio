import { useEffect, useState } from "react";

// Becomes true once the element has come on screen, also when the visitor jumped past it.
export function useArrived(ref) {
  const [arrived, setArrived] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([change]) => {
        if (!change.isIntersecting && change.boundingClientRect.top >= window.innerHeight * 0.88) return;
        setArrived(true);
        observer.disconnect();
      },
      { rootMargin: "0px 0px -12% 0px" }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref]);

  return arrived;
}
