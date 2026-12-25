import type { ReactNode } from 'react';
import { getActiveHost, stopWaiting, waitForHost } from './registry';
import type { Callback, SiblingHost } from './SiblingHost';

let nextId = 1;

/** A sibling, either placed in a parent or waiting for one to mount. */
export class SiblingHandle {
  private readonly id = `root-sibling-${nextId++}`;
  private host: SiblingHost | null = null;
  private element: ReactNode = null;
  private callbacks: Callback[] = [];

  set(element: ReactNode, callback?: Callback, sync = false) {
    this.host ??= getActiveHost();
    if (this.host) {
      this.host.put(this.id, element, callback, sync);
      return;
    }
    this.element = element;
    if (callback) {
      this.callbacks.push(callback);
    }
    waitForHost(this.place);
  }

  destroy(callback?: Callback, sync = false) {
    if (this.host) {
      this.host.remove(this.id, callback, sync);
      return;
    }
    // Never shown: cancel it and report the pending changes as done.
    stopWaiting(this.place);
    const callbacks = this.callbacks;
    this.element = null;
    this.callbacks = [];
    callbacks.forEach((item) => item());
    callback?.();
  }

  private readonly place = (host: SiblingHost) => {
    const { element, callbacks } = this;
    this.host = host;
    this.element = null;
    this.callbacks = [];
    host.put(
      this.id,
      element,
      callbacks.length > 0
        ? () => callbacks.forEach((item) => item())
        : undefined
    );
  };
}

/**
 * An element rendered above your app, inside the active `RootSiblingParent`.
 *
 * Can be created anywhere: in an event handler, an effect, or plain
 * JavaScript. If no parent is active yet, it appears as soon as one is.
 *
 * ```tsx
 * const sibling = new RootSiblings(<Toast text="Saved" />);
 * sibling.update(<Toast text="Synced" />);
 * sibling.destroy();
 * ```
 */
export default class RootSiblings {
  private readonly handle = new SiblingHandle();

  /** @param callback Called once the element has been rendered. */
  constructor(element: ReactNode, callback?: () => void) {
    this.handle.set(element, callback);
  }

  /**
   * Replaces the element, keeping its position in the stack.
   * Shows it again if it was destroyed.
   */
  update(element: ReactNode, callback?: () => void): void {
    this.handle.set(element, callback);
  }

  /** Removes the element. Safe to call more than once. */
  destroy(callback?: () => void): void {
    this.handle.destroy(callback);
  }
}
