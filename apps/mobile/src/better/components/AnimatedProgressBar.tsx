import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { BETTER_COLORS } from '../theme';

interface AnimatedProgressBarProps {
  /** 0..100 */
  percent: number;
  height?: number;
}

/**
 * Thick sleek pill progress bar matching Reference Screen 1 ("Remaining Balance 54%"),
 * rendered in Deep Midnight Navy -> Royal Cobalt with an Electric Yellow leading cap.
 */
export function AnimatedProgressBar({
  percent,
  height = 11,
}: AnimatedProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, percent));
  const [trackWidth, setTrackWidth] = useState(0);
  const progress = useRef(new Animated.Value(clamped / 100)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: clamped / 100,
      duration: 280,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [clamped, progress]);

  const fillWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, Math.max(0, trackWidth)],
  });

  const isComplete = clamped >= 100;

  return (
    <View
      style={[styles.track, { height, borderRadius: height / 2 }]}
      onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
    >
      <Animated.View
        style={[
          styles.fillWrap,
          {
            width: fillWidth,
            height,
            borderRadius: height / 2,
          },
        ]}
      >
        {trackWidth > 0 && (
          <Svg
            width={trackWidth}
            height={height}
            style={styles.svgFill}
            preserveAspectRatio="none"
          >
            <Defs>
              <LinearGradient id="progressGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <Stop offset="0%" stopColor={BETTER_COLORS.navyDeep} />
                <Stop offset="68%" stopColor={BETTER_COLORS.cobalt} />
                <Stop
                  offset="100%"
                  stopColor={isComplete ? BETTER_COLORS.yellow : '#1E6BFF'}
                />
              </LinearGradient>
            </Defs>
            <Rect
              x="0"
              y="0"
              width={trackWidth}
              height={height}
              rx={height / 2}
              fill="url(#progressGrad)"
            />
          </Svg>
        )}
        {clamped > 6 && (
          <View
            style={[
              styles.tipDot,
              {
                width: Math.max(5, height - 4),
                height: Math.max(5, height - 4),
                borderRadius: height / 2,
              },
            ]}
          />
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    backgroundColor: BETTER_COLORS.border,
    overflow: 'hidden',
  },
  fillWrap: {
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingRight: 2.5,
    backgroundColor: BETTER_COLORS.cobalt,
  },
  svgFill: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  tipDot: {
    backgroundColor: BETTER_COLORS.yellow,
  },
});
