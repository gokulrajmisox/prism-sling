import React from 'react';
import { ORB_SHELL_REGISTRY } from '../game/OrbShellRegistry';
import { PRISM_REGISTRY } from '../game/PrismRegistry';
import { OrbShellId, PrismId } from '../game/types';

interface PrismIconProps {
  prismId: PrismId;
  size?: number;
  fusedColor?: string;
  className?: string;
}

/**
 * Frosted-glass vector representation of every Prism silhouette and glyph,
 * visually matching the 2D ArenaRenderer.
 */
export const PrismIcon: React.FC<PrismIconProps> = ({
  prismId,
  size = 36,
  fusedColor,
  className = '',
}) => {
  const def = PRISM_REGISTRY[prismId];
  const stroke = fusedColor || def.accentColor;

  const renderShape = () => {
    if (def.category === 'directional') {
      return <polygon points="24,4 44,24 24,44 4,24" fill={def.color} fillOpacity="0.72" stroke={stroke} strokeWidth="2.4" strokeLinejoin="round" />;
    }
    if (def.category === 'damage') {
      return <polygon points="24,5 43,39 5,39" fill={def.color} fillOpacity="0.72" stroke={stroke} strokeWidth="2.4" strokeLinejoin="round" />;
    }
    if (def.category === 'utility') {
      return <polygon points="24,4 41,14 41,34 24,44 7,34 7,14" fill={def.color} fillOpacity="0.72" stroke={stroke} strokeWidth="2.4" strokeLinejoin="round" />;
    }
    return <polygon points="16,5 32,5 43,16 43,32 32,43 16,43 5,32 5,16" fill={def.color} fillOpacity="0.72" stroke={stroke} strokeWidth="2.4" strokeLinejoin="round" />;
  };

  const renderGlyph = () => {
    const common = {
      stroke,
      strokeWidth: 2.3,
      strokeLinecap: 'round' as const,
      strokeLinejoin: 'round' as const,
      fill: 'none',
    };
    switch (prismId) {
      case 'reflector':
        return (
          <g {...common}>
            <line x1="14" y1="27" x2="34" y2="27" />
            <line x1="24" y1="27" x2="24" y2="16" />
            <polyline points="20,20 24,16 28,20" />
          </g>
        );
      case 'splitter':
        return (
          <g {...common}>
            <line x1="24" y1="33" x2="24" y2="24" />
            <line x1="24" y1="24" x2="16" y2="16" />
            <line x1="24" y1="24" x2="32" y2="16" />
          </g>
        );
      case 'refractor':
        return (
          <g {...common}>
            <polyline points="19,33 23,24 31,16" />
            <polyline points="26,16 31,16 31,21" />
          </g>
        );
      case 'rotator':
        return (
          <g {...common}>
            <line x1="24" y1="33" x2="24" y2="15" />
            <polyline points="19,20 24,15 29,20" />
          </g>
        );
      case 'gate':
        return (
          <g {...common}>
            <line x1="24" y1="30" x2="24" y2="15" />
            <polyline points="19,20 24,15 29,20" />
            <line x1="16" y1="32" x2="32" y2="32" />
          </g>
        );
      case 'curve':
        return <path d="M18,32 A9,9 0 1,1 32,20" {...common} />;
      case 'flame':
        return <path d="M24,17 Q31,26 24,34 Q17,26 24,17 Z" {...common} />;
      case 'frost':
        return (
          <g {...common}>
            <line x1="24" y1="18" x2="24" y2="34" />
            <line x1="17" y1="22" x2="31" y2="30" />
            <line x1="31" y1="22" x2="17" y2="30" />
          </g>
        );
      case 'shock':
        return <polyline points="27,16 20,26 26,26 21,35" {...common} />;
      case 'pierce':
        return (
          <g {...common}>
            <line x1="24" y1="35" x2="24" y2="17" />
            <polyline points="19,22 24,17 29,22" />
          </g>
        );
      case 'burst':
      case 'nova':
        return (
          <g {...common}>
            <line x1="24" y1="15" x2="24" y2="20" />
            <line x1="24" y1="28" x2="24" y2="33" />
            <line x1="15" y1="24" x2="20" y2="24" />
            <line x1="28" y1="24" x2="33" y2="24" />
            <line x1="18" y1="18" x2="21" y2="21" />
            <line x1="27" y1="27" x2="30" y2="30" />
          </g>
        );
      case 'critical':
        return (
          <g {...common}>
            <circle cx="24" cy="27" r="5.5" />
            <line x1="24" y1="18" x2="24" y2="23" />
            <line x1="24" y1="31" x2="24" y2="36" />
          </g>
        );
      case 'magnet':
        return <path d="M18,18 L18,25 A6,6 0 0,0 30,25 L30,18" {...common} />;
      case 'echo':
        return (
          <g {...common}>
            <circle cx="20" cy="24" r="5" />
            <circle cx="28" cy="24" r="5" strokeOpacity="0.5" />
          </g>
        );
      case 'gravity':
        return (
          <g {...common}>
            <circle cx="24" cy="24" r="3" fill={stroke} />
            <path d="M16,20 A9,9 0 0,1 32,20" />
            <path d="M32,28 A9,9 0 0,1 16,28" />
          </g>
        );
      case 'time':
        return (
          <g {...common}>
            <circle cx="24" cy="24" r="8" />
            <polyline points="24,19 24,24 28,26" />
          </g>
        );
      case 'portal':
        return <ellipse cx="24" cy="24" rx="5.5" ry="9" {...common} />;
      case 'mirror':
        return (
          <g {...common}>
            <line x1="24" y1="15" x2="24" y2="33" />
            <polyline points="17,21 20,24 17,27" />
            <polyline points="31,21 28,24 31,27" />
          </g>
        );
      case 'void':
        return (
          <g {...common}>
            <circle cx="24" cy="24" r="4.5" fill={stroke} />
            <path d="M16,24 A8,8 0 1,1 28,31" />
          </g>
        );
      case 'chain':
        return (
          <g {...common}>
            <circle cx="20" cy="21" r="4" />
            <circle cx="28" cy="27" r="4" />
          </g>
        );
      case 'bloom':
        return (
          <g {...common}>
            <circle cx="24" cy="18" r="3" />
            <circle cx="24" cy="30" r="3" />
            <circle cx="18" cy="24" r="3" />
            <circle cx="30" cy="24" r="3" />
          </g>
        );
      case 'wild':
        return (
          <text x="24" y="29" textAnchor="middle" fill={stroke} fontSize="16" fontWeight="700" fontFamily="Outfit, sans-serif">
            ?
          </text>
        );
      case 'legendary':
        return (
          <polygon
            points="24,13 27,21 35,24 27,27 24,35 21,27 13,24 21,21"
            fill={stroke}
          />
        );
    }
  };

  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
      {renderShape()}
      {renderGlyph()}
    </svg>
  );
};

export const OrbShellIcon: React.FC<{ shellId: OrbShellId; size?: number; className?: string }> = ({
  shellId,
  size = 36,
  className = '',
}) => {
  const shell = ORB_SHELL_REGISTRY[shellId];
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
      <circle cx="24" cy="24" r="19" fill={shell.glowColor} fillOpacity="0.45" />
      <circle cx="24" cy="24" r="13" fill={shell.coreColor} stroke={shell.color} strokeWidth="3" />
      <circle cx="20" cy="20" r="3.4" fill={shell.color} fillOpacity="0.85" />
    </svg>
  );
};
