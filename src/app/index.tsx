import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { addHobby, MAX_HOBBIES, MAX_NAME, pickIndex, removeHobby, SUGGESTIONS, targetRotation } from '@/lib/hobbies';
import { EMPTY_STATE, loadState, saveState, type SavedState } from '@/lib/storage';
import { colors } from '@/ui/theme';
import { Wheel } from '@/ui/Wheel';

const SPIN_MS = 4200;
const native = Platform.OS !== 'web';

function buzz(kind: 'tap' | 'done') {
  if (!native) return;
  if (kind === 'done') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  else void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const wheelSize = Math.min(width - 48, 340);

  const [state, setState] = useState<SavedState>(EMPTY_STATE);
  const [loaded, setLoaded] = useState(false);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<number | null>(null);
  const [cheer, setCheer] = useState(false);

  const [rotation] = useState(() => new Animated.Value(0));
  const angle = useRef(0);

  useEffect(() => {
    let alive = true;
    void loadState().then((s) => {
      if (!alive) return;
      setState(s);
      setLoaded(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  const update = (next: SavedState) => {
    setState(next);
    saveState(next).catch((e) => console.warn('Could not save', e));
  };

  const { hobbies } = state;
  const canSpin = hobbies.length >= 2 && !spinning;

  const add = (name: string) => {
    const res = addHobby(hobbies, name);
    if (!res.ok) {
      setError(res.reason);
      return;
    }
    setError(null);
    setDraft('');
    setResult(null);
    setCheer(false);
    update({ ...state, hobbies: res.hobbies, lastPick: null });
  };

  const remove = (i: number) => {
    setResult(null);
    setCheer(false);
    update({ ...state, hobbies: removeHobby(hobbies, i), lastPick: null });
  };

  const spin = () => {
    if (!canSpin) return;
    const index = pickIndex(hobbies.length, state.lastPick);
    const target = targetRotation(angle.current, index, hobbies.length, 5, Math.random() * 2 - 1);
    setSpinning(true);
    setResult(null);
    setCheer(false);
    buzz('tap');
    Animated.timing(rotation, {
      toValue: target,
      duration: SPIN_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: native,
    }).start(() => {
      angle.current = target;
      setSpinning(false);
      setResult(index);
      update({ ...state, lastPick: index });
      buzz('done');
    });
  };

  const commit = () => {
    update({ ...state, swaps: state.swaps + 1 });
    setResult(null);
    setCheer(true);
    buzz('done');
  };

  if (!loaded) {
    return (
      <View style={[styles.root, styles.center]}>
        <ActivityIndicator color={colors.coral} />
      </View>
    );
  }

  const ideas = SUGGESTIONS.filter((s) => !hobbies.some((h) => h.toLowerCase() === s.toLowerCase())).slice(0, 6);

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 40 }]}>
        <View style={styles.header}>
          <Text style={styles.title}>Hobby Wheel</Text>
          <Text style={styles.subtitle}>Put the scroll down. Spin for something better.</Text>
          {state.swaps > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                🌿 {state.swaps} {state.swaps === 1 ? 'time' : 'times'} you chose a hobby over scrolling
              </Text>
            </View>
          )}
        </View>

        <View style={styles.wheelWrap}>
          {hobbies.length >= 2 ? (
            <Wheel hobbies={hobbies} size={wheelSize} rotation={rotation} highlight={result} />
          ) : (
            <View style={[styles.emptyWheel, { width: wheelSize, height: wheelSize }]}>
              <Text style={styles.emptyWheelText}>
                {hobbies.length === 0 ? 'Add a few hobbies below\nto fill your wheel' : 'Add one more hobby\nto start spinning'}
              </Text>
            </View>
          )}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !canSpin }}
          disabled={!canSpin}
          onPress={spin}
          style={({ pressed }) => [styles.spinBtn, !canSpin && styles.disabled, pressed && styles.pressed]}>
          <Text style={styles.spinText}>{spinning ? 'Spinning…' : result !== null ? 'Spin again' : 'Spin'}</Text>
        </Pressable>

        {result !== null && hobbies[result] && (
          <View style={styles.resultCard} accessibilityLiveRegion="polite">
            <Text style={styles.resultLabel}>Instead of scrolling, try</Text>
            <Text style={styles.resultText}>{hobbies[result]}</Text>
            <Pressable accessibilityRole="button" onPress={commit} style={({ pressed }) => [styles.doBtn, pressed && styles.pressed]}>
              <Text style={styles.doText}>I’m doing it!</Text>
            </Pressable>
          </View>
        )}

        {cheer && (
          <View style={[styles.resultCard, { backgroundColor: '#E3F7EF' }]} accessibilityLiveRegion="polite">
            <Text style={styles.resultText}>Nice choice. Enjoy it! 🎉</Text>
            <Text style={styles.resultLabel}>Your phone will be here when you get back.</Text>
          </View>
        )}

        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>Your hobbies</Text>
            <Text style={styles.count}>
              {hobbies.length} / {MAX_HOBBIES}
            </Text>
          </View>

          <View style={styles.inputRow}>
            <TextInput
              value={draft}
              onChangeText={(t) => {
                setDraft(t);
                if (error) setError(null);
              }}
              onSubmitEditing={() => add(draft)}
              placeholder="e.g. Paint a postcard"
              placeholderTextColor={colors.inkFaint}
              maxLength={MAX_NAME}
              returnKeyType="done"
              editable={!spinning}
              style={styles.input}
              accessibilityLabel="New hobby"
            />
            <Pressable
              accessibilityRole="button"
              disabled={spinning}
              onPress={() => add(draft)}
              style={({ pressed }) => [styles.addBtn, spinning && styles.disabled, pressed && styles.pressed]}>
              <Text style={styles.addText}>Add</Text>
            </Pressable>
          </View>
          {error && <Text style={styles.error}>{error}</Text>}

          {hobbies.map((h, i) => (
            <View key={`${i}-${h}`} style={[styles.row, result === i && styles.rowActive]}>
              <Text style={styles.rowText} numberOfLines={1}>
                {h}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Remove ${h}`}
                disabled={spinning}
                onPress={() => remove(i)}
                hitSlop={10}
                style={[styles.removeBtn, spinning && styles.disabled]}>
                <Text style={styles.removeText}>✕</Text>
              </Pressable>
            </View>
          ))}

          {ideas.length > 0 && hobbies.length < MAX_HOBBIES && (
            <View style={{ gap: 8, marginTop: 8 }}>
              <Text style={styles.ideasLabel}>Need ideas? Tap to add</Text>
              <View style={styles.chips}>
                {ideas.map((s) => (
                  <Pressable
                    key={s}
                    accessibilityRole="button"
                    accessibilityLabel={`Add ${s}`}
                    disabled={spinning}
                    onPress={() => add(s)}
                    style={({ pressed }) => [styles.chip, pressed && styles.pressed]}>
                    <Text style={styles.chipText}>+ {s}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const border = { borderWidth: 2, borderColor: colors.ink } as const;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  center: { alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 20, gap: 20, maxWidth: 520, width: '100%', alignSelf: 'center' },
  header: { gap: 6 },
  title: { fontSize: 34, fontWeight: '900', color: colors.ink, letterSpacing: -0.5 },
  subtitle: { fontSize: 16, color: colors.inkSoft, lineHeight: 22 },
  badge: { alignSelf: 'flex-start', backgroundColor: '#E3F7EF', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, marginTop: 4 },
  badgeText: { color: '#1F6F5C', fontWeight: '700', fontSize: 13 },
  wheelWrap: { alignItems: 'center' },
  emptyWheel: {
    marginTop: 18,
    borderRadius: 999,
    borderWidth: 3,
    borderStyle: 'dashed',
    borderColor: colors.inkFaint,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
  },
  emptyWheelText: { textAlign: 'center', color: colors.inkSoft, fontSize: 16, lineHeight: 24, fontWeight: '600' },
  spinBtn: { ...border, borderBottomWidth: 5, backgroundColor: colors.coral, borderRadius: 18, paddingVertical: 16, alignItems: 'center' },
  spinText: { color: colors.ink, fontSize: 20, fontWeight: '900', letterSpacing: 0.5 },
  disabled: { opacity: 0.4 },
  pressed: { transform: [{ translateY: 2 }] },
  resultCard: { ...border, backgroundColor: '#FFF0C9', borderRadius: 20, padding: 20, alignItems: 'center', gap: 8 },
  resultLabel: { color: colors.inkSoft, fontSize: 14, fontWeight: '600', textAlign: 'center' },
  resultText: { color: colors.ink, fontSize: 26, fontWeight: '900', textAlign: 'center' },
  doBtn: { ...border, backgroundColor: colors.teal, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 22, marginTop: 4 },
  doText: { color: colors.ink, fontWeight: '800', fontSize: 16 },
  section: { ...border, backgroundColor: colors.card, borderRadius: 20, padding: 16, gap: 10 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  sectionTitle: { fontSize: 20, fontWeight: '800', color: colors.ink },
  count: { color: colors.inkSoft, fontWeight: '600' },
  inputRow: { flexDirection: 'row', gap: 8 },
  input: {
    ...border,
    flex: 1,
    minWidth: 0,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: colors.bg,
  },
  addBtn: { ...border, borderRadius: 12, paddingHorizontal: 18, justifyContent: 'center', backgroundColor: colors.sunny },
  addText: { fontWeight: '800', color: colors.ink, fontSize: 16 },
  error: { color: colors.danger, fontWeight: '600' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    paddingVertical: 10,
    paddingHorizontal: 4,
    gap: 8,
  },
  rowActive: { backgroundColor: '#FFF0C9', borderRadius: 8 },
  rowText: { flex: 1, fontSize: 16, color: colors.ink, fontWeight: '600' },
  removeBtn: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
  removeText: { color: colors.inkSoft, fontWeight: '800' },
  ideasLabel: { color: colors.inkSoft, fontWeight: '600', fontSize: 13 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1.5, borderColor: colors.ink, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: colors.bg },
  chipText: { color: colors.ink, fontWeight: '600', fontSize: 14 },
});
