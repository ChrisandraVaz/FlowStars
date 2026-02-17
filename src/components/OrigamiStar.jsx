import React from 'react';
import { motion } from 'framer-motion';
import { colors } from '../styles/theme';

const PALETTES = {
  warm: { primary: '#FBA23B', mid: '#FFE56B', shade: '#EEB041', edge: '#B57B1E', glow: '#FFD867' },
  cool: { primary: '#79DBFF', mid: '#C8EFFF', shade: '#67BDE3', edge: '#3C8CAE', glow: '#8EE5FF' },
  pink: { primary: '#FFA9E8', mid: '#FFD3F5', shade: '#E37BC8', edge: '#B85D9D', glow: '#FFBDF0' },
  emotional: { primary: '#B49CFF', mid: '#DFD2FF', shade: '#8F77E8', edge: '#6952C5', glow: '#CAB9FF' },
};

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

const buildStarPoints = (cx, cy, outerR, innerR) => {
  const pts = [];
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
};

const pointsToString = (pts) => pts.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');

const OrigamiStar = ({ starData, isUnfolded = false, onUnfold, floatingMode = false }) => {
  const palette = PALETTES[starData?.colorPalette] || PALETTES.pink;
  const scale = clamp(starData?.size ?? 1, 0.8, 1.25);
  const glowIntensity = clamp(starData?.glowIntensity ?? 0.6, 0.25, 1);
  const hasShimmer = starData?.rarityEffect === 'shimmer';
  const sharpness = starData?.edgeType === 'sharp' ? 1 : 0;

  const outerR = 72 + sharpness * 6;
  const innerR = 44 - sharpness * 4;
  const points = buildStarPoints(110, 110, outerR, innerR);

  const floatVariants = {
    float: {
      y: [0, -8, 0],
      rotate: [0, 1.2, -1.2, 0],
      transition: { duration: 4, ease: 'easeInOut', repeat: Infinity, repeatType: 'loop' },
    },
    still: { y: 0, rotate: 0 },
  };

  const shimmerVariants = {
    shimmer: {
      filter: [
        `drop-shadow(0 0 10px ${palette.glow}77)`,
        `drop-shadow(0 0 20px ${palette.glow}cc)`,
        `drop-shadow(0 0 10px ${palette.glow}77)`,
      ],
      transition: { duration: 2.2, ease: 'easeInOut', repeat: Infinity },
    },
    steady: { filter: `drop-shadow(0 0 13px ${palette.glow}88)` },
  };

  return (
    <div
      onClick={onUnfold}
      style={{
        cursor: floatingMode && !isUnfolded ? 'pointer' : 'default',
        width: 220,
        height: 220,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
      }}
    >
      <div
        style={{
          position: 'absolute',
          width: 150,
          height: 150,
          borderRadius: '50%',
          background: palette.glow,
          opacity: isUnfolded ? 0.14 : glowIntensity * 0.4,
          filter: 'blur(34px)',
          pointerEvents: 'none',
        }}
      />

      <motion.div variants={floatVariants} animate={floatingMode && !isUnfolded ? 'float' : 'still'}>
        <motion.div variants={shimmerVariants} animate={hasShimmer && !isUnfolded ? 'shimmer' : 'steady'}>
          <motion.svg
            width="220"
            height="220"
            viewBox="0 0 220 220"
            initial={false}
            animate={{
              scale: isUnfolded ? scale * 1.06 : scale,
              rotate: isUnfolded ? 6 : 0,
            }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <defs>
              <linearGradient id="starFill" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={palette.mid} />
                <stop offset="48%" stopColor={palette.primary} />
                <stop offset="100%" stopColor={palette.shade} />
              </linearGradient>
              <linearGradient id="foldBand" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={palette.shade} stopOpacity="0.9" />
                <stop offset="50%" stopColor={palette.primary} stopOpacity="0.75" />
                <stop offset="100%" stopColor={palette.shade} stopOpacity="0.9" />
              </linearGradient>
            </defs>

            <polygon
              points={pointsToString(points)}
              fill="url(#starFill)"
              stroke={palette.edge}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />

            <path
              d="M42 126 Q110 110 178 126 L166 138 Q110 124 54 138 Z"
              fill="url(#foldBand)"
              opacity={isUnfolded ? 0.45 : 0.72}
            />

            <path
              d="M108 134 L130 164 L100 174 L88 142 Z"
              fill={palette.shade}
              opacity={isUnfolded ? 0.4 : 0.62}
            />

            <path
              d="M60 88 Q110 68 160 88"
              stroke="rgba(255,255,255,0.25)"
              strokeWidth="2"
              fill="none"
            />

            <circle cx="110" cy="106" r="28" fill="rgba(255,255,255,0.08)" />
          </motion.svg>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default OrigamiStar;
