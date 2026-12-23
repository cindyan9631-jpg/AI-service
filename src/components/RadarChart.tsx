import React from 'react';
import { RadarScores } from '../types';

interface RadarChartProps {
  scores: RadarScores;
  size?: number;
  highlightColor?: string;
  className?: string;
}

export const RadarChart: React.FC<RadarChartProps> = ({
  scores,
  size = 220,
  highlightColor = '#f59e0b',
  className = '',
}) => {
  const center = size / 2;
  const radius = (size / 2) * 0.72;

  const axes = [
    { key: 'urgency', label: '急迫度', value: scores.urgency, color: '#ef4444' },
    { key: 'dissatisfaction', label: '不滿程度', value: scores.dissatisfaction, color: '#f97316' },
    { key: 'anxiety', label: '焦慮指數', value: scores.anxiety, color: '#eab308' },
    { key: 'patience', label: '殘餘耐心', value: Math.max(0, 100 - scores.patience), color: '#8b5cf6' }, // inverted for radar risk display
    { key: 'satisfaction', label: '現況評分', value: scores.satisfaction, color: '#10b981' },
  ];

  const numAxes = axes.length;
  const angleStep = (Math.PI * 2) / numAxes;

  // Grid levels (20%, 40%, 60%, 80%, 100%)
  const levels = [0.2, 0.4, 0.6, 0.8, 1.0];

  const getCoordinates = (value: number, index: number) => {
    const angle = index * angleStep - Math.PI / 2;
    const r = (value / 100) * radius;
    return {
      x: center + r * Math.cos(angle),
      y: center + r * Math.sin(angle),
    };
  };

  // Generate polygon points
  const points = axes
    .map((axis, i) => {
      const coord = getCoordinates(axis.value, i);
      return `${coord.x},${coord.y}`;
    })
    .join(' ');

  return (
    <div className={`relative flex flex-col items-center ${className}`}>
      <svg width={size} height={size} className="overflow-visible">
        {/* Background circular web */}
        {levels.map((level, lvlIdx) => (
          <circle
            key={lvlIdx}
            cx={center}
            cy={center}
            r={radius * level}
            fill="none"
            stroke="rgba(255, 255, 255, 0.08)"
            strokeDasharray={lvlIdx < 4 ? '3,3' : 'none'}
            strokeWidth="1"
          />
        ))}

        {/* Axes lines */}
        {axes.map((_, i) => {
          const outerCoord = getCoordinates(100, i);
          return (
            <line
              key={i}
              x1={center}
              y1={center}
              x2={outerCoord.x}
              y2={outerCoord.y}
              stroke="rgba(255, 255, 255, 0.12)"
              strokeWidth="1"
            />
          );
        })}

        {/* Radar polygon filled */}
        <polygon
          points={points}
          fill={highlightColor}
          fillOpacity="0.25"
          stroke={highlightColor}
          strokeWidth="2.5"
          strokeLinejoin="round"
          className="transition-all duration-500 ease-out"
        />

        {/* Radar vertex dots */}
        {axes.map((axis, i) => {
          const coord = getCoordinates(axis.value, i);
          return (
            <circle
              key={i}
              cx={coord.x}
              cy={coord.y}
              r="4.5"
              fill={axis.color}
              stroke="#0f172a"
              strokeWidth="2"
              className="transition-all duration-500"
            />
          );
        })}

        {/* Labels */}
        {axes.map((axis, i) => {
          const angle = i * angleStep - Math.PI / 2;
          const labelDist = radius + 22;
          const lx = center + labelDist * Math.cos(angle);
          const ly = center + labelDist * Math.sin(angle);
          return (
            <text
              key={i}
              x={lx}
              y={ly}
              textAnchor="middle"
              dominantBaseline="central"
              className="text-[11px] font-medium fill-slate-300"
            >
              {axis.label}
              <tspan className="text-[10px] font-mono fill-amber-400 font-bold" dx="3">
                {Math.round(axis.value)}
              </tspan>
            </text>
          );
        })}
      </svg>
    </div>
  );
};
