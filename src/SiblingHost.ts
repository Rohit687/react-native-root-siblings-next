import type { ReactNode } from 'react';

export type Callback = () => void;

export interface SiblingEntry {
  readonly id: string;
  readonly element: ReactNode;
}

export interface Snapshot {
  readonly version: number;
  readonly entries: readonly SiblingEntry[];
}

/**
 * Holds the siblings of one mounted `RootSiblingParent`.
 *
 * Changes are recorded immediately. Rendering them is deferred to the next
 * task by default, which makes it safe to call from anywhere (including while
 * another component renders) and batches changes made together.
 */
export class SiblingHost {
  private snapshot: Snapshot = { version: 0, entries: [] };
  private listener: ((snapshot: Snapshot) => void) | null = null;
  private callbacks: Array<{ version: number; callback: Callback }> = [];
  private timer: ReturnType<typeof setTimeout> | null = null;

  getSnapshot(): Snapshot {
    return this.snapshot;
  }

  /** Starts rendering into a mounted parent. Returns the matching detach. */
  attach(listener: (snapshot: Snapshot) => void): Callback {
    this.listener = listener;
    // Changes may have been recorded while detached.
    listener(this.snapshot);
    return () => {
      this.listener = null;
    };
  }

  /** Inserts the sibling on top, or replaces its element in place. */
  put(id: string, element: ReactNode, callback?: Callback, sync = false) {
    const { entries } = this.snapshot;
    const entry = { id, element };
    const exists = entries.some((item) => item.id === id);
    this.commit(
      exists
        ? entries.map((item) => (item.id === id ? entry : item))
        : [...entries, entry],
      callback,
      sync
    );
  }

  remove(id: string, callback?: Callback, sync = false) {
    const { entries } = this.snapshot;
    if (!entries.some((item) => item.id === id)) {
      callback?.();
      return;
    }
    this.commit(
      entries.filter((item) => item.id !== id),
      callback,
      sync
    );
  }

  /** Runs the callbacks of every change up to the version now on screen. */
  settle(version: number) {
    const done = this.callbacks.filter((item) => item.version <= version);
    if (done.length === 0) {
      return;
    }
    this.callbacks = this.callbacks.filter((item) => item.version > version);
    done.forEach((item) => item.callback());
  }

  private commit(
    entries: readonly SiblingEntry[],
    callback: Callback | undefined,
    sync: boolean
  ) {
    const version = this.snapshot.version + 1;
    this.snapshot = { version, entries };
    if (callback) {
      this.callbacks.push({ version, callback });
    }
    if (sync) {
      this.flush();
    } else if (this.timer === null) {
      this.timer = setTimeout(() => {
        this.timer = null;
        this.flush();
      }, 0);
    }
  }

  private flush() {
    if (this.listener) {
      this.listener(this.snapshot);
    } else {
      // The parent is gone, so nothing will render. Don't leave callers hanging.
      this.settle(this.snapshot.version);
    }
  }
}
