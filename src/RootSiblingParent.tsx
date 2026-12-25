import { memo, useLayoutEffect, useState, type ReactNode } from 'react';
import { registerHost, setHostInactive } from './registry';
import { SiblingHost, type SiblingEntry, type Snapshot } from './SiblingHost';

export type SiblingWrapper = (sibling: ReactNode) => ReactNode;

export interface RootSiblingParentProps {
  children?: ReactNode;
  /**
   * While `true`, new siblings skip this parent and go to the previous active
   * one. Siblings it already shows stay. Defaults to `false`.
   */
  inactive?: boolean;
}

let wrapSibling: SiblingWrapper = (sibling) => sibling;

/**
 * Wraps every sibling, e.g. in the context providers it needs. Call it once,
 * at startup: siblings already on screen are not re-wrapped until they update.
 */
export function setSiblingWrapper(wrapper: SiblingWrapper): void {
  wrapSibling = wrapper;
}

/** Memoized, so a sibling only re-renders when its own element changes. */
const Sibling = memo(({ entry }: { entry: SiblingEntry }) => {
  return wrapSibling(entry.element);
});
Sibling.displayName = 'RootSibling';

/**
 * Must be rendered before the app: layout effects run in tree order, so the
 * parent is registered by the time any effect inside the app creates a sibling.
 */
function Registrar({
  host,
  inactive,
  onChange,
}: {
  host: SiblingHost;
  inactive: boolean;
  onChange: (snapshot: Snapshot) => void;
}) {
  useLayoutEffect(() => {
    const detach = host.attach(onChange);
    const unregister = registerHost(host);
    return () => {
      unregister();
      detach();
    };
  }, [host, onChange]);

  useLayoutEffect(() => {
    setHostInactive(host, inactive);
  }, [host, inactive]);

  return null;
}

/**
 * The place siblings are rendered. Wrap your app in it, inside your providers.
 *
 * Can be mounted more than once (e.g. inside a native modal): new siblings go
 * to the last mounted parent that is not `inactive`.
 */
export function RootSiblingParent({
  children,
  inactive = false,
}: RootSiblingParentProps) {
  const [host] = useState(() => new SiblingHost());
  const [snapshot, setSnapshot] = useState(() => host.getSnapshot());

  useLayoutEffect(() => {
    host.settle(snapshot.version);
  }, [host, snapshot]);

  return (
    <>
      <Registrar host={host} inactive={inactive} onChange={setSnapshot} />
      {children}
      {snapshot.entries.map((entry) => (
        <Sibling key={entry.id} entry={entry} />
      ))}
    </>
  );
}
