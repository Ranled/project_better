import React from 'react';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { useAppTheme } from '../context/ThemeContext';

interface BrandEmblemProps {
  size?: number;
}

export function BrandEmblem({ size = 72 }: BrandEmblemProps) {
  const { colors } = useAppTheme();

  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {/* Open growth arc (leaves an opening at upper-right for the 1% spark) */}
      <Path
        d="M 80.5 32.5 A 35 35 0 1 1 55.0 15.4"
        fill="none"
        stroke={colors.accent}
        strokeWidth={6.5}
        strokeLinecap="round"
      />
      {/* Three ascending 1% editorial steps */}
      <Line
        x1={37}
        y1={64}
        x2={37}
        y2={54}
        stroke={colors.text}
        strokeWidth={6.5}
        strokeLinecap="round"
      />
      <Line
        x1={50}
        y1={64}
        x2={50}
        y2={45}
        stroke={colors.text}
        strokeWidth={6.5}
        strokeLinecap="round"
      />
      <Line
        x1={63}
        y1={64}
        x2={63}
        y2={35}
        stroke={colors.text}
        strokeWidth={6.5}
        strokeLinecap="round"
      />
      {/* Warm Amber +1% spark */}
      <Circle cx={63} cy={24.5} r={4.6} fill={colors.amber} />
    </Svg>
  );
}
