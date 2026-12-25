import type { SiblingHost } from './SiblingHost';

type Waiter = (host: SiblingHost) => void;

/** Mounted parents, in mount order. The last active one gets new siblings. */
const parents: Array<{ host: SiblingHost; inactive: boolean }> = [];

/** Siblings created while there was no active parent. */
const waiters = new Set<Waiter>();

export function getActiveHost(): SiblingHost | null {
  for (let i = parents.length - 1; i >= 0; i--) {
    const parent = parents[i];
    if (parent && !parent.inactive) {
      return parent.host;
    }
  }
  return null;
}

function releaseWaiters() {
  const host = getActiveHost();
  if (!host) {
    return;
  }
  const ready = Array.from(waiters);
  waiters.clear();
  ready.forEach((waiter) => waiter(host));
}

/** Registers a parent as inactive; call `setHostInactive` to activate it. */
export function registerHost(host: SiblingHost): () => void {
  const parent = { host, inactive: true };
  parents.push(parent);
  return () => {
    parents.splice(parents.indexOf(parent), 1);
  };
}

export function setHostInactive(host: SiblingHost, inactive: boolean) {
  const parent = parents.find((item) => item.host === host);
  if (parent) {
    parent.inactive = inactive;
    releaseWaiters();
  }
}

export function waitForHost(waiter: Waiter) {
  waiters.add(waiter);
}

export function stopWaiting(waiter: Waiter) {
  waiters.delete(waiter);
}
