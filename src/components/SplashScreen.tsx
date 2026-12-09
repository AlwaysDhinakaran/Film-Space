import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  TEAM_PERMISSION_SPECS,
  type TeamPermissionLevel,
} from '../utils/studioLogic';

export interface BrandLogoProps {
  /** Toggle between Dark Mode and Light Mode palettes */
  isDark?: boolean;
  /** Optional custom size classes for the Layer 3 icon box (defaults to w-24 h-24) */
  sizeClass?: string;
  /** Whether to wrap the SVG in the Outer Splash Halo Container */
  withSplashHalo?: boolean;
  /** Whether to render the Title Lockup ("Film Studio" + "FROM IDEA TO SCREEN") below */
  showTitleLockup?: boolean;
  /** Optional className for outer wrapper */
  className?: string;
}

/**
 * 1. Action Clapperboard - Animated Filmmaking Icon
 */
export const ActionClapperboardIcon: React.FC<{ className?: string }> = ({
  className = 'w-7 h-7',
}) => (
  <svg
    viewBox="0 0 96 96"
    className={className}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    {/* Slate Bottom Body */}
    <rect
      x="14"
      y="36"
      width="68"
      height="46"
      rx="6"
      fill="var(--icon-surface)"
      stroke="var(--icon-primary)"
      strokeWidth="4"
    />
    {/* Slate Info Lines */}
    <line
      x1="22"
      y1="50"
      x2="74"
      y2="50"
      stroke="var(--icon-secondary)"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <line
      x1="22"
      y1="62"
      x2="50"
      y2="62"
      stroke="var(--icon-secondary)"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <line
      x1="22"
      y1="72"
      x2="40"
      y2="72"
      stroke="var(--icon-accent)"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <rect
      x="58"
      y="58"
      width="16"
      height="14"
      rx="2"
      stroke="var(--icon-accent)"
      strokeWidth="2.5"
    />

    {/* Stationary Bottom Clapboard Bar */}
    <path d="M14 36H82V42H14V36Z" fill="var(--icon-primary)" />

    {/* Animated Top Clapper Stick */}
    <g className="clapper-top">
      <rect
        x="14"
        y="24"
        width="68"
        height="12"
        rx="3"
        fill="var(--icon-surface)"
        stroke="var(--icon-primary)"
        strokeWidth="4"
      />
      <path
        d="M26 24L34 36M46 24L54 36M66 24L74 36"
        stroke="var(--icon-accent)"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="19" cy="30" r="2.5" fill="var(--icon-primary)" />
    </g>

    {/* Impact Spark */}
    <g className="clapper-spark">
      <path
        d="M78 20L82 12M86 28L94 26M84 36L92 40"
        stroke="var(--icon-accent)"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </g>
  </svg>
);

/**
 * 2. Spinning Film Reel - Animated Filmmaking Icon
 */
export const SpinningFilmReelIcon: React.FC<{ className?: string }> = ({
  className = 'w-7 h-7',
}) => (
  <svg
    viewBox="0 0 96 96"
    className={className}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    {/* Unspooling Film Strip Wave */}
    <path
      d="M48 80C66 80 72 86 88 78"
      stroke="var(--icon-primary)"
      strokeWidth="6"
      strokeLinecap="round"
    />
    <path
      className="film-strip-wave"
      d="M48 80C66 80 72 86 88 78"
      stroke="var(--icon-accent)"
      strokeWidth="3"
      strokeLinecap="round"
    />

    {/* Rotating Reel Wheel */}
    <g className="main-reel">
      <circle
        cx="48"
        cy="48"
        r="32"
        fill="var(--icon-surface)"
        stroke="var(--icon-primary)"
        strokeWidth="4"
      />
      <circle
        cx="48"
        cy="48"
        r="8"
        fill="var(--icon-accent)"
        stroke="var(--icon-primary)"
        strokeWidth="3"
      />
      {/* Reel Cutout Holes */}
      <circle cx="48" cy="27" r="6" fill="var(--icon-primary)" />
      <circle cx="48" cy="69" r="6" fill="var(--icon-primary)" />
      <circle cx="27" cy="48" r="6" fill="var(--icon-primary)" />
      <circle cx="69" cy="48" r="6" fill="var(--icon-primary)" />
      <circle cx="33" cy="33" r="4" fill="var(--icon-secondary)" />
      <circle cx="63" cy="63" r="4" fill="var(--icon-secondary)" />
    </g>
  </svg>
);

/**
 * 3. Cinema 35mm Camera - Animated Filmmaking Icon
 */
export const CinemaCameraIcon: React.FC<{ className?: string }> = ({
  className = 'w-7 h-7',
}) => (
  <svg
    viewBox="0 0 96 96"
    className={className}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    {/* Light Projection Beam */}
    <polygon
      className="camera-beam"
      points="74,46 94,34 94,70 74,58"
      fill="var(--icon-accent)"
      opacity="0.28"
    />

    {/* Left Reel */}
    <g className="camera-reel-1">
      <circle
        cx="28"
        cy="24"
        r="12"
        fill="var(--icon-surface)"
        stroke="var(--icon-primary)"
        strokeWidth="3.5"
      />
      <circle cx="28" cy="24" r="3" fill="var(--icon-accent)" />
      <path
        d="M28 12V18M28 30V36M16 24H22M34 24H40"
        stroke="var(--icon-primary)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </g>

    {/* Right Reel */}
    <g className="camera-reel-2">
      <circle
        cx="54"
        cy="24"
        r="12"
        fill="var(--icon-surface)"
        stroke="var(--icon-primary)"
        strokeWidth="3.5"
      />
      <circle cx="54" cy="24" r="3" fill="var(--icon-accent)" />
      <path
        d="M54 12V18M54 30V36M42 24H48M60 24H66"
        stroke="var(--icon-primary)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </g>

    {/* Camera Body */}
    <rect
      x="16"
      y="36"
      width="46"
      height="34"
      rx="6"
      fill="var(--icon-surface)"
      stroke="var(--icon-primary)"
      strokeWidth="4"
    />

    {/* Matte Box / Lens */}
    <path
      d="M62 44L76 38V66L62 60V44Z"
      fill="var(--icon-surface)"
      stroke="var(--icon-primary)"
      strokeWidth="3.5"
      strokeLinejoin="round"
    />

    {/* Blinking REC Dot */}
    <circle className="camera-rec" cx="26" cy="46" r="4" fill="var(--icon-danger)" />
    <line
      x1="35"
      y1="46"
      x2="52"
      y2="46"
      stroke="var(--icon-secondary)"
      strokeWidth="3"
      strokeLinecap="round"
    />

    {/* Tripod Legs */}
    <path
      d="M39 70V86M39 74L24 86M39 74L54 86"
      stroke="var(--icon-primary)"
      strokeWidth="4"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * 4. Academy Award Star - Animated Filmmaking Icon
 */
export const AcademyAwardStarIcon: React.FC<{ className?: string }> = ({
  className = 'w-7 h-7',
}) => (
  <svg
    viewBox="0 0 96 96"
    className={className}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    {/* Twinkling Sparkles */}
    <path
      className="sparkle-1"
      d="M22 19L24 24L29 26L24 28L22 33L20 28L15 26L20 24L22 19Z"
      fill="var(--icon-accent)"
    />
    <path
      className="sparkle-2"
      d="M76 15L78 20L83 22L78 24L76 29L74 24L69 22L74 20L76 15Z"
      fill="var(--icon-accent)"
    />
    <circle className="sparkle-3" cx="72" cy="52" r="3" fill="var(--icon-accent)" />

    {/* Floating Trophy Group */}
    <g className="trophy-cup">
      {/* Star Emblem Top */}
      <polygon
        points="48,16 53,28 66,29 56,38 59,50 48,43 37,50 40,38 30,29 43,28"
        fill="var(--icon-accent)"
        stroke="var(--icon-primary)"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      {/* Pillar Stem */}
      <path
        d="M44 46L42 66H54L52 46"
        fill="var(--icon-surface)"
        stroke="var(--icon-primary)"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
    </g>

    {/* Pedestal Base */}
    <rect
      x="32"
      y="68"
      width="32"
      height="8"
      rx="3"
      fill="var(--icon-surface)"
      stroke="var(--icon-primary)"
      strokeWidth="3.5"
    />
    <rect x="26" y="76" width="44" height="8" rx="3" fill="var(--icon-primary)" />
  </svg>
);

/**
 * BrandLogo Component
 * Implements the exact 200x200 SVG specification, Outer Splash Halo Container
 * with 4 rolling animated filmmaking icons on the outer orbital ring,
 * and Title Lockup with Dark & Light mode support.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  isDark = true,
  sizeClass = 'w-24 h-24',
  withSplashHalo = true,
  showTitleLockup = true,
  className = '',
}) => {
  const uid = React.useId().replace(/:/g, '');

  const svgIconContent = (
    <svg
      viewBox="0 0 200 200"
      className="w-full h-full block select-none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Film Studio Logo"
    >
      <defs>
        {/* 2. SVG BASE SQUIRCLE GRADIENTS */}
        <radialGradient id={`${uid}-bg-dark`} cx="50%" cy="40%" r="70%">
          <stop offset="0%" stopColor="#131F37" />
          <stop offset="100%" stopColor="#070C14" />
        </radialGradient>

        <radialGradient id={`${uid}-bg-light`} cx="50%" cy="40%" r="70%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#EBF0F7" />
        </radialGradient>

        {/* 3. TOP 5-STAGE PIPELINE ARC & NODE GRADIENTS */}
        <linearGradient id={`${uid}-pipeline-arc`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#0065FF" />
          <stop offset="25%" stopColor="#00C7E6" />
          <stop offset="50%" stopColor="#8777D9" />
          <stop offset="75%" stopColor="#4C9AFF" />
          <stop offset="100%" stopColor="#FFAB00" />
        </linearGradient>

        {/* Node 1 (Idea): #0065FF -> #0052CC */}
        <linearGradient id={`${uid}-node1`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0065FF" />
          <stop offset="100%" stopColor="#0052CC" />
        </linearGradient>

        {/* Node 2 (Plan): #00C7E6 -> #008DA6 */}
        <linearGradient id={`${uid}-node2`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#00C7E6" />
          <stop offset="100%" stopColor="#008DA6" />
        </linearGradient>

        {/* Node 3 (Create): #8777D9 -> #5243AA */}
        <linearGradient id={`${uid}-node3`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#8777D9" />
          <stop offset="100%" stopColor="#5243AA" />
        </linearGradient>

        {/* Node 4 (Produce): #4C9AFF -> #0747A6 */}
        <linearGradient id={`${uid}-node4`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#4C9AFF" />
          <stop offset="100%" stopColor="#0747A6" />
        </linearGradient>

        {/* Node 5 (Screen): #FFAB00 -> #FF5630 */}
        <linearGradient id={`${uid}-node5`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFAB00" />
          <stop offset="100%" stopColor="#FF5630" />
        </linearGradient>

        {/* 5. 3D METALLIC FILM REEL GRADIENT (#9AA5B5 -> #D2D8E2 -> #505F79) */}
        <linearGradient id={`${uid}-metallic-reel`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#9AA5B5" />
          <stop offset="50%" stopColor="#D2D8E2" />
          <stop offset="100%" stopColor="#505F79" />
        </linearGradient>

        {/* 6. CENTRAL PLAY BUTTON DISC TRIANGLE GRADIENT & BLUE DROP-SHADOW */}
        <linearGradient id={`${uid}-play-triangle`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#2684FF" />
          <stop offset="100%" stopColor="#0052CC" />
        </linearGradient>

        <filter id={`${uid}-blue-drop-shadow`} x="-35%" y="-35%" width="170%" height="170%">
          <feDropShadow dx="0" dy="3" stdDeviation="5" floodColor="#2684FF" floodOpacity="0.45" />
          <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#070C14" floodOpacity="0.4" />
        </filter>

        <filter id={`${uid}-soft-shadow`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#070C14" floodOpacity="0.35" />
        </filter>

        {/* 7. WAVING FILMSTRIP RIBBON GRADIENT (#0052CC -> #2684FF -> #8777D9) */}
        <linearGradient id={`${uid}-ribbon-grad`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#0052CC" />
          <stop offset="50%" stopColor="#2684FF" />
          <stop offset="100%" stopColor="#8777D9" />
        </linearGradient>

        {/* ClipPath for Clapperboard Top Bar angled stripes */}
        <clipPath id={`${uid}-clapper-top-clip`}>
          <rect width="75" height="15" rx="4" />
        </clipPath>
      </defs>

      {/* 2. SVG BASE SQUIRCLE (200x200) */}
      <rect
        width="200"
        height="200"
        rx="42"
        fill={`url(#${uid}-${isDark ? 'bg-dark' : 'bg-light'})`}
        stroke={isDark ? 'rgba(38,132,255,0.2)' : 'rgba(9,30,66,0.08)'}
        strokeWidth="3"
      />

      {/* 3. TOP 5-STAGE PIPELINE ARC */}
      <g id="pipeline-arc-group">
        <path
          d="M 35 55 Q 100 20 165 55"
          fill="none"
          stroke={`url(#${uid}-pipeline-arc)`}
          strokeDasharray="4 4"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Node 1 (Idea) */}
        <g filter={`url(#${uid}-soft-shadow)`}>
          <circle cx="35" cy="55" r="12" fill={`url(#${uid}-node1)`} />
          <path
            d="M 35 48.5 C 32.2 48.5 30 50.7 30 53.4 C 30 55.2 31 56.7 32.5 57.5 L 32.5 59.2 C 32.5 59.7 32.9 60 33.4 60 L 36.6 60 C 37.1 60 37.5 59.7 37.5 59.2 L 37.5 57.5 C 39 56.7 40 55.2 40 53.4 C 40 50.7 37.8 48.5 35 48.5 Z M 33.5 61.2 L 36.5 61.2 L 36.5 62.3 L 33.5 62.3 Z"
            fill="#FFFFFF"
          />
        </g>

        {/* Node 2 (Plan) */}
        <g filter={`url(#${uid}-soft-shadow)`}>
          <circle cx="68" cy="38" r="12" fill={`url(#${uid}-node2)`} />
          <rect x="64" y="34" width="8" height="9" rx="1.2" fill="#FFFFFF" />
          <line x1="65.6" y1="36.5" x2="70.4" y2="36.5" stroke="#008DA6" strokeWidth="1" strokeLinecap="round" />
          <line x1="65.6" y1="38.5" x2="70.4" y2="38.5" stroke="#008DA6" strokeWidth="1" strokeLinecap="round" />
          <line x1="65.6" y1="40.5" x2="68.8" y2="40.5" stroke="#008DA6" strokeWidth="1" strokeLinecap="round" />
        </g>

        {/* Node 3 (Create) */}
        <g filter={`url(#${uid}-soft-shadow)`}>
          <circle cx="100" cy="32" r="13" fill={`url(#${uid}-node3)`} />
          <circle cx="100" cy="28.5" r="3.2" fill="#FFFFFF" />
          <path
            d="M 94 37.5 C 94 34.5 96.7 33 100 33 C 103.3 33 106 34.5 106 37.5 C 106 38.1 105.5 38.5 104.8 38.5 L 95.2 38.5 C 94.5 38.5 94 38.1 94 37.5 Z"
            fill="#FFFFFF"
          />
        </g>

        {/* Node 4 (Produce) */}
        <g filter={`url(#${uid}-soft-shadow)`}>
          <circle cx="132" cy="38" r="12" fill={`url(#${uid}-node4)`} />
          <rect x="127" y="34" width="10" height="8" rx="1.2" fill="#FFFFFF" />
          <polygon points="130.8,36.2 130.8,39.8 134.2,38" fill="#0747A6" />
        </g>

        {/* Node 5 (Screen) */}
        <g filter={`url(#${uid}-soft-shadow)`}>
          <circle cx="165" cy="55" r="12" fill={`url(#${uid}-node5)`} />
          <rect x="160" y="51" width="10" height="8" rx="1.2" fill="#FFFFFF" />
          <path d="M 163 60.5 L 167 60.5 M 165 59 L 165 60.5" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" />
        </g>
      </g>

      {/* 4. TILTED CLAPPERBOARD (Background Right) */}
      <g transform="translate(95, 60) rotate(-14)" filter={`url(#${uid}-soft-shadow)`}>
        <rect
          width="75"
          height="48"
          rx="6"
          fill="#172B4D"
          stroke="#091E42"
          strokeWidth="1.5"
        />
        <line x1="10" y1="24" x2="65" y2="24" stroke="#2684FF" strokeOpacity="0.25" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="10" y1="32" x2="46" y2="32" stroke="#2684FF" strokeOpacity="0.2" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="10" y="37" width="16" height="6" rx="1.5" fill="#091E42" opacity="0.7" />
        <rect x="30" y="37" width="16" height="6" rx="1.5" fill="#091E42" opacity="0.7" />
        <rect x="50" y="37" width="15" height="6" rx="1.5" fill="#091E42" opacity="0.7" />

        <g clipPath={`url(#${uid}-clapper-top-clip)`}>
          <rect width="75" height="15" rx="4" fill="#091E42" />
          <polygon points="10,0 20,0 12,15 2,15" fill="#FFFFFF" />
          <polygon points="28,0 38,0 30,15 20,15" fill="#FFFFFF" />
          <polygon points="46,0 56,0 48,15 38,15" fill="#FFFFFF" />
          <polygon points="64,0 74,0 66,15 56,15" fill="#FFFFFF" />
        </g>
        <rect width="75" height="15" rx="4" fill="none" stroke="#091E42" strokeWidth="1" />
      </g>

      {/* 5. 3D METALLIC FILM REEL (Center Left) */}
      <g transform="translate(30, 72)" filter={`url(#${uid}-soft-shadow)`}>
        <circle
          cx="45"
          cy="45"
          r="38"
          fill={`url(#${uid}-metallic-reel)`}
          stroke="#344563"
          strokeWidth="2.5"
        />
        <circle
          cx="45"
          cy="45"
          r="32"
          fill={isDark ? '#1C2E4A' : '#E4E8EE'}
        />
        <circle cx="45" cy="22" r="7" fill={isDark ? '#0B1424' : '#9AA5B5'} stroke="#344563" strokeWidth="1" />
        <circle cx="65" cy="35" r="7" fill={isDark ? '#0B1424' : '#9AA5B5'} stroke="#344563" strokeWidth="1" />
        <circle cx="65" cy="57" r="7" fill={isDark ? '#0B1424' : '#9AA5B5'} stroke="#344563" strokeWidth="1" />
        <circle cx="45" cy="68" r="7" fill={isDark ? '#0B1424' : '#9AA5B5'} stroke="#344563" strokeWidth="1" />
        <circle cx="25" cy="57" r="7" fill={isDark ? '#0B1424' : '#9AA5B5'} stroke="#344563" strokeWidth="1" />
        <circle cx="25" cy="35" r="7" fill={isDark ? '#0B1424' : '#9AA5B5'} stroke="#344563" strokeWidth="1" />
        <circle
          cx="45"
          cy="45"
          r="12"
          fill={`url(#${uid}-metallic-reel)`}
          stroke="#344563"
          strokeWidth="1.5"
        />
        <circle cx="45" cy="45" r="4" fill={isDark ? '#070C14' : '#505F79'} />
      </g>

      {/* 6. CENTRAL PLAY BUTTON DISC */}
      <g filter={`url(#${uid}-blue-drop-shadow)`}>
        <circle
          cx="102"
          cy="118"
          r="24"
          fill={isDark ? '#101F3B' : '#FFFFFF'}
          stroke="#2684FF"
          strokeWidth="1.5"
        />
        <polygon
          points="96,106 114,118 96,130"
          fill={`url(#${uid}-play-triangle)`}
        />
      </g>

      {/* 7. WAVING FILMSTRIP RIBBON (Bottom Foreground) */}
      <g filter={`url(#${uid}-soft-shadow)`}>
        <path
          d="M 22 135 C 50 160, 140 120, 180 155 L 175 168 C 135 133, 45 173, 17 148 Z"
          fill={`url(#${uid}-ribbon-grad)`}
        />
        <rect x="30" y="142" width="7" height="9" rx="1.5" fill="#FFFFFF" opacity="0.85" />
        <rect x="52" y="145" width="7" height="9" rx="1.5" fill="#FFFFFF" opacity="0.85" />
        <rect x="74" y="144" width="7" height="9" rx="1.5" fill="#FFFFFF" opacity="0.85" />
        <rect x="96" y="140" width="7" height="9" rx="1.5" fill="#FFFFFF" opacity="0.85" />
        <rect x="118" y="137" width="7" height="9" rx="1.5" fill="#FFFFFF" opacity="0.85" />
        <rect x="140" y="139" width="7" height="9" rx="1.5" fill="#FFFFFF" opacity="0.85" />
        <rect x="162" y="148" width="7" height="9" rx="1.5" fill="#FFFFFF" opacity="0.85" />
      </g>
    </svg>
  );

  const isLarge =
    sizeClass.includes('48') || sizeClass.includes('56') || sizeClass.includes('64');
  const orbitInsetClass = isLarge ? '-inset-12' : '-inset-7';
  const badgeSizeClass = isLarge ? 'w-11 h-11 p-1.5' : 'w-7 h-7 p-1';

  const orbitalSatellites = [
    {
      id: 'clapperboard',
      label: 'Action Clapperboard',
      posClass: 'top-0 left-1/2 -translate-x-1/2 -translate-y-1/2',
      Component: ActionClapperboardIcon,
    },
    {
      id: 'reel',
      label: 'Spinning Film Reel',
      posClass: 'top-1/2 right-0 translate-x-1/2 -translate-y-1/2',
      Component: SpinningFilmReelIcon,
    },
    {
      id: 'camera',
      label: 'Cinema 35mm Camera',
      posClass: 'bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2',
      Component: CinemaCameraIcon,
    },
    {
      id: 'award',
      label: 'Academy Award Star',
      posClass: 'top-1/2 left-0 -translate-x-1/2 -translate-y-1/2',
      Component: AcademyAwardStarIcon,
    },
  ];

  return (
    <div
      data-theme={isDark ? 'dark' : 'light'}
      className={`flex flex-col items-center justify-center ${isDark ? 'dark' : ''} ${className}`}
    >
      {/* Embedded CSS variables & keyframe animations for the 4 filmmaking icons + orbital ring */}
      <style>{`
        :root, [data-theme="light"] {
          --icon-primary: #1e293b;
          --icon-secondary: #64748b;
          --icon-accent: #f59e0b;
          --icon-danger: #ef4444;
          --icon-surface: #f1f5f9;
        }
        html.dark, .dark, [data-theme="dark"] {
          --icon-primary: #f8fafc;
          --icon-secondary: #94a3b8;
          --icon-accent: #fbbf24;
          --icon-danger: #f87171;
          --icon-surface: #1e293b;
        }
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes spin-slow-reverse {
          from { transform: rotate(360deg); }
          to { transform: rotate(0deg); }
        }
        .animate-spin-slow {
          animation: spin-slow 18s linear infinite;
        }
        .animate-spin-slow-reverse {
          animation: spin-slow-reverse 18s linear infinite;
        }

        /* 1. Action Clapperboard Keyframes */
        @keyframes clap-action {
          0%, 100% { transform: rotate(0deg); }
          25% { transform: rotate(-28deg); }
          45% { transform: rotate(0deg); }
          52% { transform: rotate(-6deg); }
          60% { transform: rotate(0deg); }
        }
        @keyframes clap-spark {
          0%, 42%, 65%, 100% { opacity: 0; transform: scale(0.5); }
          46% { opacity: 1; transform: scale(1.2); }
        }
        .clapper-top {
          transform-origin: 14px 36px;
          animation: clap-action 2.8s cubic-bezier(0.22, 1, 0.36, 1) infinite;
        }
        .clapper-spark {
          transform-origin: 78px 34px;
          animation: clap-spark 2.8s ease-out infinite;
        }

        /* 2. Spinning Film Reel Keyframes */
        @keyframes reel-spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes strip-wave {
          0%, 100% { stroke-dashoffset: 0; }
          50% { stroke-dashoffset: 24; }
        }
        .main-reel {
          transform-origin: 48px 48px;
          animation: reel-spin 6s linear infinite;
        }
        .film-strip-wave {
          stroke-dasharray: 6 4;
          animation: strip-wave 3s linear infinite;
        }

        /* 3. Cinema 35mm Camera Keyframes */
        @keyframes rec-blink {
          0%, 100% { opacity: 1; filter: drop-shadow(0 0 4px var(--icon-danger)); }
          50% { opacity: 0.2; filter: none; }
        }
        @keyframes lens-pulse {
          0%, 100% { transform: scaleY(1); }
          50% { transform: scaleY(1.08); }
        }
        .camera-reel-1 { transform-origin: 28px 24px; animation: reel-spin 4s linear infinite; }
        .camera-reel-2 { transform-origin: 54px 24px; animation: reel-spin 4s linear infinite; }
        .camera-rec { animation: rec-blink 1.4s ease-in-out infinite; }
        .camera-beam { transform-origin: 76px 52px; animation: lens-pulse 2s ease-in-out infinite; }

        /* 4. Academy Award Star Keyframes */
        @keyframes trophy-float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-5px); }
        }
        @keyframes star-twinkle {
          0%, 100% { transform: scale(0.4) rotate(0deg); opacity: 0.2; }
          50% { transform: scale(1.1) rotate(45deg); opacity: 1; }
        }
        .trophy-cup { animation: trophy-float 3s ease-in-out infinite; }
        .sparkle-1 { transform-origin: 22px 26px; animation: star-twinkle 2.2s ease-in-out infinite; }
        .sparkle-2 { transform-origin: 76px 22px; animation: star-twinkle 2.2s ease-in-out 0.8s infinite; }
        .sparkle-3 { transform-origin: 72px 52px; animation: star-twinkle 2.2s ease-in-out 1.4s infinite; }
      `}</style>

      {/* 1. OUTER SPLASH HALO CONTAINER */}
      {withSplashHalo ? (
        <div
          className={`relative flex items-center justify-center ${
            isLarge ? 'my-10' : 'my-6'
          } mb-7`}
        >
          {/* Layer 1 (Orbital Track + 4 Rolling Filmmaking Icons) */}
          <div
            className={`absolute ${orbitInsetClass} rounded-full border-2 border-dashed border-[#0052CC]/35 animate-spin-slow pointer-events-none z-20`}
          >
            {orbitalSatellites.map(({ id, label, posClass, Component }) => (
              <div key={id} className={`absolute ${posClass}`}>
                <div
                  title={label}
                  className={`cinema-icon-wrapper animate-spin-slow-reverse flex items-center justify-center rounded-full shadow-md border backdrop-blur-md transition-colors ${badgeSizeClass} ${
                    isDark
                      ? 'bg-[#0B1424]/90 border-[#2684FF]/40 shadow-[#0052CC]/25'
                      : 'bg-white/95 border-slate-300/80 shadow-slate-400/20'
                  }`}
                >
                  <Component className="w-full h-full" />
                </div>
              </div>
            ))}
          </div>

          {/* Layer 2 (Tri-Color Glow) */}
          <div className="absolute -inset-2 rounded-3xl bg-gradient-to-r from-[#0052CC] via-[#6554C0] to-[#FF5630] opacity-60 blur-lg animate-pulse pointer-events-none" />

          {/* Layer 3 (Icon Box) */}
          <div className={`relative z-10 ${sizeClass} rounded-xl overflow-hidden shadow-lg`}>
            {svgIconContent}
          </div>
        </div>
      ) : (
        <div className={`relative ${sizeClass} rounded-xl overflow-hidden shadow-lg mb-6`}>
          {svgIconContent}
        </div>
      )}

      {/* 8. TITLE LOCKUP BELOW LOGO */}
      {showTitleLockup && (
        <div className="flex flex-col items-center text-center select-none">
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight leading-none">
            <span className={isDark ? 'text-[#FFFFFF]' : 'text-[#091E42]'}>Film</span>{' '}
            <span className="bg-gradient-to-r from-[#0052CC] via-[#2684FF] to-[#00B8D9] bg-clip-text text-transparent">
              Studio
            </span>
          </h1>
          <p className="mt-2 uppercase tracking-[0.3em] text-xs font-bold text-[#8C9BAE]">
            FROM IDEA TO SCREEN
          </p>
        </div>
      )}
    </div>
  );
};

interface SplashScreenProps {
  onEnter: () => void;
  onSwitchAccount?: () => void;
  userName?: string;
  userRole?: string;
  userPermission?: TeamPermissionLevel;
  darkMode?: boolean;
  onToggleDarkMode?: () => void;
}

const SPLASH_DURATION_MS = 5000; // 5 seconds loading intro

export const SplashScreen: React.FC<SplashScreenProps> = ({
  onEnter,
  onSwitchAccount,
  userName,
  userRole,
  userPermission = 'full',
  darkMode = true,
}) => {
  const isDark = darkMode;
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [exiting, setExiting] = useState<boolean>(false);

  const onEnterRef = useRef(onEnter);
  onEnterRef.current = onEnter;

  useEffect(() => {
    const startTs = Date.now();
    const iv = setInterval(() => {
      const passed = Date.now() - startTs;
      if (passed >= SPLASH_DURATION_MS) {
        setElapsedMs(SPLASH_DURATION_MS);
        clearInterval(iv);
        setExiting(true);
        setTimeout(() => {
          onEnterRef.current?.();
        }, 200);
      } else {
        setElapsedMs(passed);
      }
    }, 100);

    return () => clearInterval(iv);
  }, []);

  const handleStartNow = () => {
    setExiting(true);
    setTimeout(() => {
      onEnterRef.current?.();
    }, 180);
  };

  const progressPct = Math.min(100, Math.round((elapsedMs / SPLASH_DURATION_MS) * 100));
  const remainingSec = Math.max(0, Math.ceil((SPLASH_DURATION_MS - elapsedMs) / 1000));
  const permSpec = TEAM_PERMISSION_SPECS[userPermission] || TEAM_PERMISSION_SPECS.view;

  return (
    <div
      className={`fixed inset-0 z-50 min-h-screen w-full flex flex-col justify-between transition-all duration-300 overflow-y-auto overflow-x-hidden ${
        isDark ? 'bg-[#060B14] text-white' : 'bg-[#F4F7FB] text-[#091E42]'
      } ${exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
    >
      {/* Custom Keyframe Definition for Splash Entrance */}
      <style>{`
        @keyframes splash-enter {
          0% { opacity: 0; transform: scale(0.88) translateY(12px); }
          100% { opacity: 1; transform: scale(1) translateY(0); }
        }
        .animate-splash-enter {
          animation: splash-enter 0.7s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>

      {/* Ambient Background Radial Spotlight */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-500"
        style={{
          background: isDark
            ? 'radial-gradient(circle at 50% 45%, rgba(0, 82, 204, 0.14) 0%, rgba(101, 84, 192, 0.05) 35%, transparent 70%)'
            : 'radial-gradient(circle at 50% 45%, rgba(38, 132, 255, 0.10) 0%, rgba(135, 119, 217, 0.05) 35%, transparent 70%)',
        }}
      />

      {/* Top Subtle Branding Bar (No Replay / Exact Spec / Theme Toggle Controls) */}
      <header className="relative z-20 w-full max-w-5xl mx-auto px-6 py-4 flex items-center justify-center">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-2.5 w-2.5 rounded-full bg-[#2684FF] shadow-[0_0_10px_#2684FF]" />
          <span className="text-xs font-bold tracking-widest uppercase text-[#8C9BAE]">
            Film Studio • Production Suite
          </span>
        </div>
      </header>

      {/* Center Hero Splash Container */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-2">
        <div className="animate-splash-enter flex flex-col items-center">
          <BrandLogo
            isDark={isDark}
            sizeClass="w-24 h-24"
            withSplashHalo={true}
            showTitleLockup={true}
          />
        </div>

        {/* Signed-in User Badge */}
        {userName && (
          <div
            className={`mt-4 px-4 py-1.5 rounded-xl border text-xs flex items-center gap-1.5 flex-wrap justify-center ${
              isDark
                ? 'bg-[#101F3B]/75 border-[#2684FF]/30 text-[#DEEBFF]'
                : 'bg-white/90 border-slate-200 text-[#091E42] shadow-xs'
            }`}
          >
            <span>Signed in as</span>
            <strong className={isDark ? 'text-white' : 'text-[#091E42]'}>
              {userName}
            </strong>
            {userRole && (
              <>
                <span>&middot;</span>
                <span className="text-[#8C9BAE]">{userRole}</span>
              </>
            )}
            <span>&middot;</span>
            <span className="text-[#2684FF] font-bold">{permSpec.label}</span>
          </div>
        )}

        {/* 5-Second Auto-Start Progress & Let's Start Button */}
        <div className="mt-5 flex flex-col items-center w-full max-w-xs">
          <div className="w-full h-1.5 rounded-full overflow-hidden bg-[#101F3B]/50 border border-[#2684FF]/25">
            <div
              className="h-full rounded-full transition-all duration-100"
              style={{
                width: `${progressPct}%`,
                background: 'linear-gradient(90deg, #0052CC, #2684FF, #00C7E6)',
              }}
            />
          </div>
          <div className="w-full flex items-center justify-between text-[11px] font-mono text-[#8C9BAE] mt-1.5">
            <span>Launching workspace in {remainingSec}s…</span>
            <span>{progressPct}%</span>
          </div>

          <button
            type="button"
            onClick={handleStartNow}
            className="mt-3.5 px-9 py-3 rounded-xl font-extrabold text-sm text-white shadow-xl flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer hover:brightness-110"
            style={{
              background: 'linear-gradient(135deg, #0052CC, #2684FF)',
              boxShadow: '0 8px 28px rgba(0, 82, 204, 0.45)',
            }}
          >
            <span>Let&apos;s Start</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          {onSwitchAccount && (
            <button
              type="button"
              onClick={onSwitchAccount}
              className="mt-2.5 text-xs font-semibold text-[#8C9BAE] hover:text-[#2684FF] transition-colors cursor-pointer"
            >
              &larr; Switch Account / Return to Login
            </button>
          )}
        </div>

        {/* Live Showcase Strip of the 4 Orbiting Filmmaking Icons */}
        <div
          data-theme={isDark ? 'dark' : 'light'}
          className={`mt-6 px-5 py-3 rounded-2xl border backdrop-blur-md flex flex-wrap items-center justify-center gap-6 transition-all ${
            isDark
              ? 'bg-[#101F3B]/45 border-[#2684FF]/20'
              : 'bg-white/80 border-slate-200/80 shadow-sm'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="cinema-icon-wrapper w-9 h-9 flex items-center justify-center">
              <ActionClapperboardIcon className="w-8 h-8" />
            </div>
            <span className="text-[11px] font-semibold text-[#8C9BAE]">
              Action Clapper
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="cinema-icon-wrapper w-9 h-9 flex items-center justify-center">
              <SpinningFilmReelIcon className="w-8 h-8" />
            </div>
            <span className="text-[11px] font-semibold text-[#8C9BAE]">
              Spinning Reel
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="cinema-icon-wrapper w-9 h-9 flex items-center justify-center">
              <CinemaCameraIcon className="w-8 h-8" />
            </div>
            <span className="text-[11px] font-semibold text-[#8C9BAE]">
              35mm Camera
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="cinema-icon-wrapper w-9 h-9 flex items-center justify-center">
              <AcademyAwardStarIcon className="w-8 h-8" />
            </div>
            <span className="text-[11px] font-semibold text-[#8C9BAE]">
              Academy Star
            </span>
          </div>
        </div>
      </main>
    </div>
  );
};
