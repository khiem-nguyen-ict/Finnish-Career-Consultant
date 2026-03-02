import { useRef, useEffect } from "react";

/**
 * Returns a ref that, when attached to a DOM element, will keep it
 * scrolled into view whenever `deps` change.
 */
export function useScrollToBottom(deps: unknown[]) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.scrollIntoView({ behavior: "smooth" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return ref;
}
