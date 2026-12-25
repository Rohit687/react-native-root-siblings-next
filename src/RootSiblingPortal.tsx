import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { SiblingHandle } from './RootSiblings';

export interface RootSiblingPortalProps {
  children?: ReactNode;
}

/**
 * Renders its children in the active `RootSiblingParent` instead of in place,
 * for as long as it is mounted.
 */
export function RootSiblingPortal({ children }: RootSiblingPortalProps): null {
  const handleRef = useRef<SiblingHandle | null>(null);

  // Declared first so the handle exists when the effect below runs.
  useLayoutEffect(() => {
    const handle = new SiblingHandle();
    handleRef.current = handle;
    return () => {
      handleRef.current = null;
      handle.destroy(undefined, true);
    };
  }, []);

  useLayoutEffect(() => {
    // Synchronous, so the content is painted together with this component.
    handleRef.current?.set(children, undefined, true);
  }, [children]);

  return null;
}
