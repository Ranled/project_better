import React, { useId, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { BETTER_COLORS } from '../theme';

interface GlossyNavyCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  variant?: 'navy' | 'cobalt' | 'header';
  borderRadius?: number;
}

/**
 * High-contrast glossy hero surface inspired by the UI reference's dark cards,
 * rendered in the BETTER logo's Deep Midnight Navy, Royal Cobalt, and subtle Electric Yellow sheen.
 */
export function GlossyNavyCard({
  children,
  style,
  variant = 'navy',
  borderRadius = 24,
}: GlossyNavyCardProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const bgId = `bg_${uid}`;
  const sheenId = `sheen_${uid}`;
  const accentId = `accent_${uid}`;

  const handleLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (Math.abs(width - size.w) > 1 || Math.abs(height - size.h) > 1) {
      setSize({ w: width, h: height });
    }
  };

  const stop0 =
    variant === 'cobalt' ? '#02226B' : variant === 'header' ? '#010B24' : BETTER_COLORS.navyDeep;
  const stop1 =
    variant === 'cobalt' ? '#003AA8' : variant === 'header' ? '#021B54' : '#021747';
  const stop2 =
    variant === 'cobalt' ? '#0A4ED4' : variant === 'header' ? '#011036' : '#010F30';

  return (
    <View style={[styles.container, { borderRadius }, style]} onLayout={handleLayout}>
      <Svg
        width={size.w > 0 ? size.w : '100%'}
        height={size.h > 0 ? size.h : '100%'}
        viewBox="0 0 360 180"
        preserveAspectRatio="none"
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        <Defs>
          <LinearGradient id={bgId} x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={stop0} />
            <Stop offset="55%" stopColor={stop1} />
            <Stop offset="100%" stopColor={stop2} />
          </LinearGradient>
          <LinearGradient id={sheenId} x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.18" />
            <Stop offset="50%" stopColor="#1E6BFF" stopOpacity="0.22" />
            <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </LinearGradient>
          <LinearGradient id={accentId} x1="0%" y1="100%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor="#FDD51E" stopOpacity="0" />
            <Stop offset="55%" stopColor="#FDD51E" stopOpacity="0.28" />
            <Stop offset="100%" stopColor="#FDD51E" stopOpacity="0" />
          </LinearGradient>
        </Defs>

        <Rect x="0" y="0" width="360" height="180" fill={`url(#${bgId})`} />

        {/* Glossy curved light sweeps inspired by reference dark cards */}
        <Path
          d="M 165 -20 C 215 45, 255 110, 380 145 L 380 -20 Z"
          fill={`url(#${sheenId})`}
        />
        <Ellipse
          cx="290"
          cy="14"
          rx="120"
          ry="72"
          fill="#0C56E0"
          opacity={variant === 'cobalt' ? '0.28' : '0.20'}
        />
        <Path
          d="M 195 -10 C 235 65, 275 115, 365 142"
          stroke="#FFFFFF"
          strokeOpacity="0.14"
          strokeWidth="1.5"
          fill="none"
        />
        {/* Subtle upward momentum gleam echoing the BETTER yellow arrow */}
        <Path
          d="M 150 190 C 220 135, 285 88, 365 25"
          stroke={`url(#${accentId})`}
          strokeWidth="3"
          fill="none"
        />
      </Svg>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    backgroundColor: BETTER_COLORS.navyDeep,
  },
});
