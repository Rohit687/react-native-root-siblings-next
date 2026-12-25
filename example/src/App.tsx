import { StrictMode, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import RootSiblings, {
  RootSiblingParent,
  RootSiblingPortal,
} from 'react-native-root-siblings-next';

const COLORS = ['#2563eb', '#db2777', '#059669', '#d97706'];

function showToast(message: string) {
  const sibling = new RootSiblings(
    <View style={styles.toast} pointerEvents="none">
      <Text style={styles.light}>{message}</Text>
    </View>
  );
  setTimeout(() => sibling.destroy(), 2000);
}

function Button({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Pressable style={styles.button} onPress={onPress}>
      <Text style={styles.light}>{title}</Text>
    </Pressable>
  );
}

function Badge({ index, label }: { index: number; label: string }) {
  const backgroundColor = COLORS[index % COLORS.length];
  return (
    <View
      style={[styles.badge, { top: 60 + index * 34, backgroundColor }]}
      pointerEvents="none"
    >
      <Text style={styles.light}>{label}</Text>
    </View>
  );
}

function Modal({ onClose }: { onClose: () => void }) {
  return (
    <View style={styles.backdrop}>
      <View style={styles.card}>
        <Text style={styles.title}>Modal</Text>
        <Button title="Close" onPress={onClose} />
      </View>
    </View>
  );
}

function showModal() {
  const sibling = new RootSiblings(<Modal onClose={() => sibling.destroy()} />);
}

function Home() {
  const badges = useRef<RootSiblings[]>([]);
  const [portal, setPortal] = useState(false);
  const [count, setCount] = useState(0);

  const add = () => {
    const index = badges.current.length;
    badges.current.push(
      new RootSiblings(<Badge index={index} label={`No. ${index + 1}`} />)
    );
  };

  const update = () => {
    const index = badges.current.length - 1;
    const label = `Updated ${new Date().toLocaleTimeString()}`;
    badges.current[index]?.update(<Badge index={index} label={label} />);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Root Siblings Next</Text>
      <Button title="Add sibling" onPress={add} />
      <Button title="Update last" onPress={update} />
      <Button
        title="Destroy last"
        onPress={() => badges.current.pop()?.destroy()}
      />
      <Button title="Show toast" onPress={() => showToast('Hello!')} />
      <Button title="Show modal" onPress={showModal} />
      <Button title="Toggle portal" onPress={() => setPortal(!portal)} />
      {portal && (
        <RootSiblingPortal>
          <View style={styles.bar}>
            <Button
              title={`Portal, pressed ${count}`}
              onPress={() => setCount(count + 1)}
            />
          </View>
        </RootSiblingPortal>
      )}
    </View>
  );
}

export default function App() {
  return (
    <StrictMode>
      <RootSiblingParent>
        <Home />
      </RootSiblingParent>
    </StrictMode>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    gap: 12,
    backgroundColor: '#f8fafc',
  },
  title: {
    fontSize: 22,
    fontWeight: '600',
    textAlign: 'center',
    color: '#0f172a',
  },
  button: {
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    backgroundColor: '#1e293b',
  },
  light: { color: '#fff' },
  badge: {
    position: 'absolute',
    left: 0,
    paddingVertical: 6,
    paddingHorizontal: 12,
    opacity: 0.9,
  },
  toast: {
    position: 'absolute',
    bottom: 120,
    alignSelf: 'center',
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 20,
    backgroundColor: '#0f172a',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    padding: 32,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  card: { padding: 24, gap: 16, borderRadius: 16, backgroundColor: '#fff' },
  bar: { position: 'absolute', left: 24, right: 24, bottom: 40 },
});

// Created before any component mounts: it is shown once the app is ready.
showToast('Created before the app mounted');
