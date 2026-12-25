# react-native-root-siblings-next

[![npm](https://img.shields.io/npm/v/react-native-root-siblings-next.svg)](https://www.npmjs.com/package/react-native-root-siblings-next)
[![license](https://img.shields.io/npm/l/react-native-root-siblings-next.svg)](LICENSE)
![platforms](https://img.shields.io/badge/platforms-iOS%20%7C%20Android-blue)
![javascript only](https://img.shields.io/badge/native%20code-none-brightgreen)

Show modals, toasts, popovers and other overlays above your whole React Native app, **from anywhere**: a component, a hook or a plain function. No `isVisible` state needed.

<p align="center">
  <img src="https://raw.githubusercontent.com/Rohit687/react-native-root-siblings-next/main/docs/demo.gif" width="300" alt="Example app adding, updating and removing overlays, then showing a toast, a modal and a portal" />
</p>

This is a TypeScript rewrite of [`react-native-root-siblings`](https://github.com/magicismight/react-native-root-siblings) with the same API. What changes compared with 5.0.1:

| | `react-native-root-siblings` | **`react-native-root-siblings-next`** |
|---|---|---|
| React `StrictMode` (development) | Siblings can go missing | **Works** |
| Sibling created before a `RootSiblingParent` mounts | Never shown | **Shown once a parent is active** |
| Portal updates | Rendered in a later task | **Rendered together with the component** |
| `destroy(callback)` after the parent unmounted | Callback never runs | **Callback runs** |
| Sibling content | A single element | Anything React can render |

## Requirements

- React 18 or newer
- No native code, so there is no `pod install` and no rebuild. Works in Expo Go.

## Installation

```sh
npm install react-native-root-siblings-next
# or
yarn add react-native-root-siblings-next
```

Wrap your app in `RootSiblingParent`, inside your providers:

```tsx
import { RootSiblingParent } from 'react-native-root-siblings-next';

export default function App() {
  return (
    <SomeProviders>
      <RootSiblingParent>
        <Navigation />
      </RootSiblingParent>
    </SomeProviders>
  );
}
```

Siblings are rendered after your app's content, so they appear on top of it.

## Usage

### From code

```tsx
import { StyleSheet, View } from 'react-native';
import RootSiblings from 'react-native-root-siblings-next';

// Show
const sibling = new RootSiblings(
  <View style={[StyleSheet.absoluteFill, { backgroundColor: 'red' }]} />
);

// Replace
sibling.update(
  <View style={[StyleSheet.absoluteFill, { backgroundColor: 'blue' }]} />
);

// Remove
sibling.destroy();
```

### Your own `showModal`

```tsx
import type { ReactNode } from 'react';
import RootSiblings from 'react-native-root-siblings-next';

export function showModal(render: (close: () => void) => ReactNode) {
  const close = () => sibling.destroy();
  const sibling = new RootSiblings(render(close));
  return close;
}

// Anywhere in your app:
showModal((close) => <WelcomeModal onClose={close} />);
```

### As a component

`RootSiblingPortal` shows its children above the app for as long as it is mounted:

```tsx
import { RootSiblingPortal } from 'react-native-root-siblings-next';

function Screen() {
  return (
    <View>
      <RootSiblingPortal>
        <View style={[StyleSheet.absoluteFill, styles.backdrop]} />
      </RootSiblingPortal>
    </View>
  );
}
```

## API

### `new RootSiblings(element, callback?)`

The default export, also available as a named export.

| Method | Description |
|---|---|
| `update(element, callback?)` | Replaces the element and keeps its position in the stack. Shows it again if it was destroyed |
| `destroy(callback?)` | Removes the element. Safe to call more than once |

Changes are rendered in the next task, not synchronously. Each `callback` runs once its change has been rendered.

### `<RootSiblingParent>`

| Prop | Type | Description |
|---|---|---|
| `children` | `ReactNode` | Your app |
| `inactive` | `boolean` | While `true`, new siblings skip this parent. Default `false` |

You can mount more than one. New siblings go to the **last mounted parent that isn't `inactive`**, and stay there. This is useful for screens that cover the root view, such as a native modal: give the screen its own `RootSiblingParent`.

If a parent unmounts, its siblings go with it.

### `<RootSiblingPortal>`

Renders its `children` in the parent that is active when the portal mounts.

### `setSiblingWrapper(wrapper)`

Siblings are rendered by `RootSiblingParent`, so they only see context from providers **above** it. That also applies to `RootSiblingPortal`. To give every sibling extra context, wrap them once at startup:

```tsx
import { setSiblingWrapper } from 'react-native-root-siblings-next';

setSiblingWrapper((sibling) => (
  <StoreProvider store={store}>{sibling}</StoreProvider>
));
```

## Migrating from `react-native-root-siblings`

Coming from 5.x, change the import:

```diff
- import RootSiblings, { RootSiblingParent } from 'react-native-root-siblings';
+ import RootSiblings, { RootSiblingParent } from 'react-native-root-siblings-next';
```

Use one package or the other for a given overlay: the two don't share a `RootSiblingParent`. Libraries that depend on `react-native-root-siblings` themselves, such as `react-native-root-toast`, still need the original parent, unless you alias the package:

```json
{
  "overrides": {
    "react-native-root-siblings": "npm:react-native-root-siblings-next@^1.0.0"
  }
}
```

With Yarn, use `resolutions` instead of `overrides`.

## Troubleshooting

- **Nothing appears:** check that a `RootSiblingParent` is mounted and not `inactive`.
- **The sibling is behind a native `<Modal>`:** native modals are drawn above the root view. Put a `RootSiblingParent` inside the modal.
- **The sibling pushes the layout around:** give it `position: 'absolute'`, for example with `StyleSheet.absoluteFill`.
- **Touches don't reach the app:** a full-screen sibling catches them. Set `pointerEvents="box-none"` on its container.
- **`useContext` returns the default value in a sibling:** see [`setSiblingWrapper`](#setsiblingwrapperwrapper).
- **Jest reports `Unexpected token 'export'`:** the package ships as ES modules. Allow it in `transformIgnorePatterns`, as you do for `react-native`.

## Example app

```sh
git clone https://github.com/Rohit687/react-native-root-siblings-next.git
cd react-native-root-siblings-next
yarn

# iOS only
(cd example && bundle install && cd ios && bundle exec pod install)

yarn example ios   # or: yarn example android
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Run `yarn test`, `yarn typecheck` and `yarn lint` before opening a PR.

## License

MIT © Rohit Modi. Based on [`react-native-root-siblings`](https://github.com/magicismight/react-native-root-siblings), MIT © Horcrux.
