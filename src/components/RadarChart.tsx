"use client";

import type { RadarScores } from "@/lib/types";

interface RadarChartProps {
  radar: RadarScores;
}

const AXES: { key: keyof RadarScores; label: string }[] = [
  { key: "contractSafety", label: "Contract Safety" },
  { key: "taxFairness", label: "Tax Fairness" },
  { key: "ownershipHygiene", label: "Ownership" },
  { key: "holderSpread", label: "Holder Spread" },
  { key: "marketLiquidity", label: "DEX Liquidity" },
];

export default function RadarChart({ radar }: RadarChartProps) {
  const cx = 175;
  const cy = 158;
  const maxR = 92;
  const rings = [25, 50, 75, 100];

  function polarPoint(index: number, valuePct: number): [number, number] {
    const angle = (Math.PI * 2 * index) / AXES.length - Math.PI / 2;
    const r = (Math.max(0, Math.min(100, valuePct)) / 100) * maxR;
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
  }

  const dataPoints = AXES.map((axis, i) => polarPoint(i, radar[axis.key]));
  const polygonStr = dataPoints
    .map(([x, y]) => x.toFixed(1) + "," + y.toFixed(1))
    .join(" ");

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 350 315"
        className="h-auto w-full max-w-[340px]"
        role="img"
        aria-label="5 Axis Security and Liquidity Radar Chart"
      >
        {rings.map((ring) => {
          const pts = AXES.map((_, i) => polarPoint(i, ring))
            .map(([x, y]) => x.toFixed(1) + "," + y.toFixed(1))
            .join(" ");
          return (
            <polygon
              key={ring}
              points={pts}
              fill="none"
              stroke="#A1A1AA"
              strokeOpacity="0.65"
              strokeWidth="1.2"
            />
          );
        })}

        {AXES.map((axis, i) => {
          const [x, y] = polarPoint(i, 100);
          return (
            <line
              key={axis.key}
              x1={cx}
              y1={cy}
              x2={x}
              y2={y}
              stroke="#A1A1AA"
              strokeOpacity="0.65"
              strokeWidth="1.2"
            />
          );
        })}

        <polygon
          points={polygonStr}
          fill="#F35613"
          fillOpacity="0.2"
          stroke="#F35613"
          strokeWidth="2.4"
          className="transition-all duration-500"
        />

        {dataPoints.map(([x, y], i) => (
          <circle
            key={AXES[i].key}
            cx={x}
            cy={y}
            r="4.5"
            fill="#F35613"
            stroke="#FFFFFF"
            strokeWidth="2"
          />
        ))}

        {AXES.map((axis, i) => {
          const [x, y] = polarPoint(i, 138);
          const score = radar[axis.key];
          return (
            <g key={axis.key}>
              <text
                x={x}
                y={y - 5}
                textAnchor="middle"
                className="fill-neutral-800 text-[11px] font-semibold"
              >
                {axis.label}
              </text>
              <text
                x={x}
                y={y + 10}
                textAnchor="middle"
                className="fill-[#D9460A] font-mono text-[11px] font-bold"
              >
                {score}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="mt-2 grid w-full grid-cols-5 gap-1.5 text-center">
        {AXES.map((axis) => (
          <div
            key={axis.key}
            className="rounded-xl border border-neutral-900/12 bg-[#F6F6F4] px-1.5 py-2"
          >
            <div className="font-mono text-sm font-bold text-neutral-950">
              {radar[axis.key]}
            </div>
            <div className="mt-0.5 truncate text-[10px] font-medium text-neutral-600">
              {axis.label.split(" ")[0]}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
