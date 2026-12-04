import { Animated, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path, Polygon, Text as SvgText } from 'react-native-svg';

import { segmentAngle, segmentColors } from '@/lib/hobbies';
import { colors, SLICE_COLORS } from './theme';

interface Props {
  hobbies: readonly string[];
  size: number;
  /** Clockwise rotation in degrees. */
  rotation: Animated.Value;
  highlight?: number | null;
}

const LABEL_FONT = Platform.select({ web: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', default: undefined });

function truncate(s: string, max: number) {
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

/** Point on a circle, with angles measured clockwise from 12 o'clock. */
function polar(c: number, r: number, deg: number) {
  const rad = ((deg - 90) * Math.PI) / 180;
  return { x: c + r * Math.cos(rad), y: c + r * Math.sin(rad) };
}

export function Wheel({ hobbies, size, rotation, highlight = null }: Props) {
  const n = hobbies.length;
  const c = size / 2;
  const r = c - 6;
  const s = n > 0 ? segmentAngle(n) : 360;
  const fills = segmentColors(n, SLICE_COLORS);
  const fontSize = n <= 6 ? 15 : n <= 10 ? 13 : 11;
  const maxChars = n <= 6 ? 16 : n <= 10 ? 14 : 12;
  const spin = rotation.interpolate({ inputRange: [0, 360], outputRange: ['0deg', '360deg'], extrapolate: 'extend' });

  return (
    <View style={{ width: size, height: size + 18 }} accessibilityRole="image" accessibilityLabel={`Wheel with ${n} hobbies`}>
      <Animated.View style={{ position: 'absolute', top: 18, width: size, height: size, transform: [{ rotate: spin }] }}>
        <Svg width={size} height={size}>
          <Circle cx={c} cy={c} r={r + 4} fill={colors.ink} />
          {n === 1 && <Circle cx={c} cy={c} r={r} fill={fills[0]} />}
          {n > 1 &&
            hobbies.map((h, i) => {
              const a = polar(c, r, i * s);
              const b = polar(c, r, (i + 1) * s);
              const large = s > 180 ? 1 : 0;
              const mid = i * s + s / 2;
              const dim = highlight !== null && highlight !== i;
              const slice = `M${c},${c} L${a.x},${a.y} A${r},${r} 0 ${large} 1 ${b.x},${b.y} Z`;
              // Left-half labels are flipped 180° so they read upright.
              const flip = mid > 180;
              return (
                <G key={`${i}-${h}`}>
                  <Path d={slice} fill={fills[i]} stroke={colors.ink} strokeWidth={2} strokeLinejoin="round" />
                  <G transform={`rotate(${flip ? mid + 90 : mid - 90} ${c} ${c})`}>
                    <SvgText
                      x={flip ? c - r * 0.58 : c + r * 0.58}
                      y={c + fontSize / 3}
                      fill={colors.ink}
                      fontFamily={LABEL_FONT}
                      fontSize={fontSize}
                      fontWeight="700"
                      textAnchor="middle">
                      {truncate(h, maxChars)}
                    </SvgText>
                  </G>
                  {dim && <Path d={slice} fill={colors.card} opacity={0.6} />}
                </G>
              );
            })}
          {n === 1 && (
            <SvgText x={c} y={c - r * 0.45} fill={colors.ink} fontFamily={LABEL_FONT} fontSize={16} fontWeight="700" textAnchor="middle">
              {truncate(hobbies[0], 18)}
            </SvgText>
          )}
          <Circle cx={c} cy={c} r={r * 0.13} fill={colors.card} stroke={colors.ink} strokeWidth={3} />
          <Circle cx={c} cy={c} r={r * 0.05} fill={colors.coral} />
        </Svg>
      </Animated.View>

      {/* Fixed pointer at 12 o'clock */}
      <View style={styles.pointer} pointerEvents="none">
        <Svg width={36} height={40}>
          <Polygon points="4,4 32,4 18,36" fill={colors.coral} stroke={colors.ink} strokeWidth={3} strokeLinejoin="round" />
        </Svg>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pointer: { position: 'absolute', top: 0, left: '50%', marginLeft: -18 },
});
