"use client";

import { useEffect, useRef } from "react";

export default function GeometricLiveCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const mouse = { targetX: 0, targetY: 0, x: 0, y: 0 };

    function resize() {
      if (!canvas || !ctx) return;
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function onMouseMove(e: MouseEvent) {
      if (prefersReduced) return;
      const nx = e.clientX / Math.max(width, 1) - 0.5;
      const ny = e.clientY / Math.max(height, 1) - 0.5;
      mouse.targetX = nx * 12;
      mouse.targetY = ny * 12;
    }

    function drawCheckerSquare(
      c: CanvasRenderingContext2D,
      x: number,
      y: number,
      size: number,
      fill: string,
      rotation: number,
    ) {
      c.save();
      c.translate(x + size / 2, y + size / 2);
      c.rotate(rotation);
      c.fillStyle = fill;
      c.fillRect(-size / 2, -size / 2, size, size);
      c.lineWidth = 1.25;
      c.strokeStyle = "#111111";
      c.strokeRect(-size / 2, -size / 2, size, size);
      c.restore();
    }

    function drawFrame(now: number) {
      if (!ctx) return;
      const t = prefersReduced ? 0 : now * 0.001;

      // Smooth mouse parallax lerp
      mouse.x += (mouse.targetX - mouse.x) * 0.05;
      mouse.y += (mouse.targetY - mouse.y) * 0.05;

      const px = mouse.x;
      const py = mouse.y;

      // 1. Crisp editorial off-white / cool alabaster base
      ctx.fillStyle = "#EFEFEF";
      ctx.fillRect(0, 0, width, height);

      // Subtle architectural micro-grain warmth gradient
      const bgWash = ctx.createLinearGradient(0, 0, width, height);
      bgWash.addColorStop(0, "rgba(255, 255, 255, 0.42)");
      bgWash.addColorStop(0.5, "rgba(239, 239, 239, 0)");
      bgWash.addColorStop(1, "rgba(243, 86, 19, 0.035)");
      ctx.fillStyle = bgWash;
      ctx.fillRect(0, 0, width, height);

      const minDim = Math.min(width, height);
      const maxDim = Math.max(width, height);
      const radius = Math.max(minDim * 0.62, maxDim * 0.37);

      // Gentle breathing and slow orbital drift for the two giant sculptural arcs
      const drift1X = Math.sin(t * 0.28) * 16 + px * 0.85;
      const drift1Y = Math.cos(t * 0.24) * 12 + py * 0.85;
      const r1 = radius * (1 + Math.sin(t * 0.42) * 0.016);

      const drift2X = Math.cos(t * 0.26) * 16 - px * 0.75;
      const drift2Y = Math.sin(t * 0.22) * 14 - py * 0.75;
      const r2 = radius * (1 + Math.cos(t * 0.38) * 0.016);

      const c1x = width * 0.46 + drift1X;
      const c1y = height * 0.03 + drift1Y;

      const c2x = width * 0.61 + drift2X;
      const c2y = height * 1.12 + drift2Y;

      // 2. Giant sculptural vermilion-orange circles with crisp 1.5px charcoal outlines
      ctx.save();
      ctx.fillStyle = "#F35613";
      ctx.strokeStyle = "#111111";
      ctx.lineWidth = 1.5;

      // Top-center-left giant circle
      ctx.beginPath();
      ctx.arc(c1x, c1y, r1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Bottom-center-right giant circle
      ctx.beginPath();
      ctx.arc(c2x, c2y, r2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // 3. Sweeping peach-tangerine diagonal light ribbon clipped inside the two giant circles
      //    plus subtle glow across the canvas
      const bandShift = Math.sin(t * 0.36) * 28 + px * 0.45;
      const bandWidth = Math.max(width * 0.21, 180);
      const angle = Math.atan2(height * 0.96, width * 0.66);

      ctx.save();
      // Clip to union of the two sculptural circles so the peach band slices directly through them
      ctx.beginPath();
      ctx.arc(c1x, c1y, r1, 0, Math.PI * 2);
      ctx.arc(c2x, c2y, r2, 0, Math.PI * 2);
      ctx.clip();

      ctx.translate(width * 0.47 + bandShift, height * 0.5 + py * 0.35);
      ctx.rotate(angle - Math.PI / 2);

      const ribbonLen = Math.hypot(width, height) * 1.7;
      const ribbonGrad = ctx.createLinearGradient(-bandWidth / 2, 0, bandWidth / 2, 0);
      const pulse = 0.08 * Math.sin(t * 0.65);
      ribbonGrad.addColorStop(0, "rgba(255, 168, 122, 0.92)");
      ribbonGrad.addColorStop(0.5 + pulse, "rgba(255, 130, 71, 0.96)");
      ribbonGrad.addColorStop(1, "rgba(255, 181, 142, 0.92)");

      ctx.fillStyle = ribbonGrad;
      ctx.fillRect(-bandWidth / 2, -ribbonLen / 2, bandWidth, ribbonLen);
      ctx.restore();

      // 4. Parallel animated dotted technical lines along the diagonal ribbon edges
      ctx.save();
      ctx.translate(width * 0.47 + bandShift, height * 0.5 + py * 0.35);
      ctx.rotate(angle - Math.PI / 2);
      ctx.strokeStyle = "rgba(17, 17, 17, 0.5)";
      ctx.lineWidth = 1.25;
      ctx.setLineDash([2, 5]);
      ctx.lineDashOffset = -(t * 14);

      const lineLen = Math.hypot(width, height) * 1.65;
      // Left dotted edge of diagonal band
      ctx.beginPath();
      ctx.moveTo(-bandWidth / 2, -lineLen / 2);
      ctx.lineTo(-bandWidth / 2, lineLen / 2);
      ctx.stroke();

      // Right dotted edge of diagonal band
      ctx.lineDashOffset = t * 14;
      ctx.beginPath();
      ctx.moveTo(bandWidth / 2, -lineLen / 2);
      ctx.lineTo(bandWidth / 2, lineLen / 2);
      ctx.stroke();
      ctx.restore();

      // 5. Outer animated dotted orbital arcs echoing the reference construction geometry
      ctx.save();
      ctx.strokeStyle = "rgba(17, 17, 17, 0.42)";
      ctx.lineWidth = 1.2;
      ctx.setLineDash([2, 6]);
      ctx.lineDashOffset = -(t * 10);

      // Wide left-sweeping dotted arc
      ctx.beginPath();
      ctx.arc(c1x + r1 * 0.08, c1y - r1 * 0.06, r1 * 1.18, Math.PI * 0.48, Math.PI * 1.05);
      ctx.stroke();

      // Secondary right-sweeping dotted orbital arc
      ctx.lineDashOffset = t * 11;
      ctx.beginPath();
      ctx.arc(c2x - r2 * 0.06, c2y + r2 * 0.04, r2 * 1.16, Math.PI * 1.02, Math.PI * 1.68);
      ctx.stroke();

      // Subtle vertical-diagonal technical dotted guide on the right
      ctx.strokeStyle = "rgba(17, 17, 17, 0.28)";
      ctx.lineDashOffset = -(t * 8);
      ctx.beginPath();
      ctx.moveTo(width * 0.86 + px * 0.3, 0);
      ctx.lineTo(width * 0.94 + px * 0.3, height);
      ctx.stroke();
      ctx.restore();

      // 6. Floating crisp geometric checker squares (left vermilion pair, right alabaster pair)
      const sqSize = Math.max(24, Math.min(38, width * 0.028));
      const leftBob1 = Math.sin(t * 0.9) * 7;
      const leftBob2 = Math.cos(t * 0.85 + 0.7) * 6;
      const leftBaseX = Math.max(16, width * 0.048) + px * 1.0;
      const leftBaseY = height * 0.34 + py * 0.9;

      drawCheckerSquare(
        ctx,
        leftBaseX,
        leftBaseY + leftBob1,
        sqSize,
        "#F35613",
        Math.sin(t * 0.4) * 0.03,
      );
      drawCheckerSquare(
        ctx,
        leftBaseX + sqSize,
        leftBaseY - sqSize + leftBob2,
        sqSize,
        "#F35613",
        Math.cos(t * 0.35) * 0.03,
      );

      const rightBob1 = Math.cos(t * 0.82) * 7;
      const rightBob2 = Math.sin(t * 0.88 + 0.5) * 6;
      const rightBaseX = width - Math.max(16, width * 0.048) - sqSize * 2 - px * 1.0;
      const rightBaseY = height * 0.64 - py * 0.9;

      drawCheckerSquare(
        ctx,
        rightBaseX,
        rightBaseY + rightBob1,
        sqSize,
        "#EFEFEF",
        Math.sin(t * 0.36 + 1.1) * 0.03,
      );
      drawCheckerSquare(
        ctx,
        rightBaseX + sqSize,
        rightBaseY + sqSize + rightBob2,
        sqSize,
        "#EFEFEF",
        Math.cos(t * 0.42 + 0.4) * 0.03,
      );

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    }

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", onMouseMove, { passive: true });
    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMouseMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
