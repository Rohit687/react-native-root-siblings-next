import {
  createContext,
  StrictMode,
  useContext,
  useEffect,
  useLayoutEffect,
  type ReactNode,
} from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import RootSiblings, {
  RootSiblingParent,
  RootSiblingPortal,
  setSiblingWrapper,
} from '../index';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const mounted: ReactTestRenderer[] = [];

function run(action: () => void) {
  act(action);
  // Siblings are rendered in a later task.
  act(() => {
    jest.runAllTimers();
  });
}

const show = (element: ReactNode) => new RootSiblings(element);

function mount(element: ReactNode): ReactTestRenderer {
  let renderer!: ReactTestRenderer;
  run(() => {
    renderer = create(<>{element}</>);
  });
  mounted.push(renderer);
  return renderer;
}

/** The rendered output, flattened to its text. */
function text(renderer: ReactTestRenderer): string {
  const json = renderer.toJSON();
  return json === null ? '' : [json].flat().join('|');
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(console, 'error').mockImplementation((...args) => {
    if (!String(args[0]).includes('react-test-renderer is deprecated')) {
      throw new Error(args.join(' '));
    }
  });
});

afterEach(() => {
  run(() => mounted.splice(0).forEach((renderer) => renderer.unmount()));
  setSiblingWrapper((sibling) => sibling);
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe.each([
  ['normal', false],
  ['StrictMode', true],
])('%s rendering', (_name, strict) => {
  const wrap = (node: ReactNode) =>
    strict ? <StrictMode>{node}</StrictMode> : node;

  it('inserts, updates and destroys a sibling', () => {
    const app = mount(wrap(<RootSiblingParent>app</RootSiblingParent>));
    let a!: RootSiblings;
    run(() => {
      a = new RootSiblings('a');
    });
    run(() => {
      show('b');
    });
    expect(text(app)).toBe('app|a|b');
    run(() => a.update('A'));
    expect(text(app)).toBe('app|A|b');
    run(() => a.destroy());
    expect(text(app)).toBe('app|b');
  });

  it('shows a portal and follows its lifecycle', () => {
    const view = (content: ReactNode) =>
      wrap(
        <RootSiblingParent>
          app
          {content && <RootSiblingPortal>{content}</RootSiblingPortal>}
        </RootSiblingParent>
      );
    const app = mount(view('one'));
    expect(text(app)).toBe('app|one');
    run(() => app.update(<>{view('two')}</>));
    expect(text(app)).toBe('app|two');
    run(() => app.update(<>{view(null)}</>));
    expect(text(app)).toBe('app');
  });

  it('uses the last mounted parent, then falls back when it unmounts', () => {
    const outer = mount(wrap(<RootSiblingParent>outer</RootSiblingParent>));
    const inner = mount(wrap(<RootSiblingParent>inner</RootSiblingParent>));
    run(() => {
      show('a');
    });
    expect(text(outer)).toBe('outer');
    expect(text(inner)).toBe('inner|a');
    run(() => inner.unmount());
    run(() => {
      show('b');
    });
    expect(text(outer)).toBe('outer|b');
  });

  it('is ready for siblings created in effects on first mount', () => {
    function App() {
      useLayoutEffect(() => {
        const sibling = new RootSiblings('layout');
        return () => sibling.destroy();
      }, []);
      useEffect(() => {
        const sibling = new RootSiblings('effect');
        return () => sibling.destroy();
      }, []);
      return null;
    }
    const app = mount(
      wrap(
        <RootSiblingParent>
          <App />
        </RootSiblingParent>
      )
    );
    expect(text(app)).toBe('layout|effect');
  });
});

it('skips inactive parents and honours toggling', () => {
  const view = (inactive: boolean) => (
    <RootSiblingParent inactive={inactive}>second</RootSiblingParent>
  );
  const first = mount(<RootSiblingParent>first</RootSiblingParent>);
  const second = mount(view(true));
  run(() => {
    show('a');
  });
  expect(text(first)).toBe('first|a');
  run(() => second.update(view(false)));
  run(() => {
    show('b');
  });
  expect(text(second)).toBe('second|b');
  run(() => second.update(view(true)));
  run(() => {
    show('c');
  });
  expect(text(first)).toBe('first|a|c');
  expect(text(second)).toBe('second|b');
});

it('keeps siblings created before a parent mounts', () => {
  const callback = jest.fn();
  const early = new RootSiblings('early', callback);
  const cancelled = new RootSiblings('cancelled');
  early.update('early 2');
  cancelled.destroy();
  jest.runAllTimers();
  expect(callback).not.toHaveBeenCalled();
  const app = mount(<RootSiblingParent>app</RootSiblingParent>);
  expect(text(app)).toBe('app|early 2');
  expect(callback).toHaveBeenCalledTimes(1);
  run(() => early.destroy());
  expect(text(app)).toBe('app');
});

it('calls back after each change is on screen', () => {
  const app = mount(<RootSiblingParent>app</RootSiblingParent>);
  const seen: string[] = [];
  const log = () => seen.push(text(app));
  let a!: RootSiblings;
  run(() => {
    a = new RootSiblings('a', log);
    expect(seen).toEqual([]);
  });
  run(() => a.update('b', log));
  run(() => a.destroy(log));
  run(() => a.destroy(log));
  expect(seen).toEqual(['app|a', 'app|b', 'app', 'app']);
});

it('still calls back when the parent has unmounted', () => {
  const app = mount(<RootSiblingParent>app</RootSiblingParent>);
  let a!: RootSiblings;
  run(() => {
    a = new RootSiblings('a');
  });
  run(() => app.unmount());
  const callback = jest.fn();
  run(() => a.destroy(callback));
  expect(callback).toHaveBeenCalledTimes(1);
});

it('can be used while another component renders', () => {
  let shown: RootSiblings | null = null;
  function App() {
    shown ??= new RootSiblings('from render');
    return 'app';
  }
  const view = (child: ReactNode) => (
    <RootSiblingParent>{child}</RootSiblingParent>
  );
  const app = mount(view(null));
  run(() => app.update(view(<App />)));
  expect(text(app)).toBe('app|from render');
});

it('only re-renders what changed', () => {
  const renders = { app: 0, a: 0 };
  function Count({ name }: { name: 'app' | 'a' }) {
    renders[name]++;
    return name;
  }
  mount(
    <RootSiblingParent>
      <Count name="app" />
    </RootSiblingParent>
  );
  run(() => {
    show(<Count name="a" />);
  });
  run(() => {
    show('b');
  });
  expect(renders).toEqual({ app: 1, a: 1 });
});

it('wraps siblings with setSiblingWrapper', () => {
  const Theme = createContext('none');
  function Themed() {
    return useContext(Theme);
  }
  setSiblingWrapper((sibling) => (
    <Theme.Provider value="dark">{sibling}</Theme.Provider>
  ));
  const app = mount(<RootSiblingParent>app</RootSiblingParent>);
  run(() => {
    show(<Themed />);
  });
  expect(text(app)).toBe('app|dark');
});

it('supports portals inside siblings', () => {
  const app = mount(<RootSiblingParent>app</RootSiblingParent>);
  let a!: RootSiblings;
  run(() => {
    a = new RootSiblings(
      <>
        a<RootSiblingPortal>nested</RootSiblingPortal>
      </>
    );
  });
  expect(text(app)).toBe('app|a|nested');
  run(() => a.destroy());
  expect(text(app)).toBe('app');
});
