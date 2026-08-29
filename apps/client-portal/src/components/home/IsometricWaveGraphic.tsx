import React, { useState, useEffect, useRef, useCallback } from "react";
import { cn } from "@/lib/utils";

interface IsometricWaveGraphicProps {
  className?: string;
  title?: string;
  description?: string;
  plateCount?: number;
}

export function IsometricWaveGraphic({
  className,
  title = "Designed for speed",
  description = "Reduces noise and restores momentum to help teams ship with high velocity and focus.",
  plateCount = 14,
}: IsometricWaveGraphicProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Target and current animated cursor focal point (0 = front, 1 = back)
  const focalPosRef = useRef(0.5);
  const currentFocalRef = useRef(0.5);
  const isHoveredRef = useRef(false);
  const animFrameIdRef = useRef<number | null>(null);
  const timeRef = useRef(0);

  // Handle mouse / touch movement to position the wave crest
  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Project (x,y) along the diagonal stacking axis
    // Vector from bottom-left to top-right
    const normX = Math.max(0, Math.min(1, x / rect.width));
    const normY = Math.max(0, Math.min(1, 1 - y / rect.height));
    
    // Diagonal focal weight (front-left = 0, back-right = 1)
    const focal = normX * 0.7 + (1 - normY) * 0.3;
    focalPosRef.current = Math.max(0, Math.min(1, focal));
    isHoveredRef.current = true;
  }, []);

  const handlePointerEnter = useCallback(() => {
    isHoveredRef.current = true;
  }, []);

  const handlePointerLeave = useCallback(() => {
    isHoveredRef.current = false;
  }, []);

  // Main Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let dpr = window.devicePixelRatio || 1;

    const render = () => {
      timeRef.current += 0.025;
      const t = timeRef.current;

      // Smooth lerp of focal point
      const targetFocal = isHoveredRef.current
        ? focalPosRef.current
        : 0.5 + 0.42 * Math.sin(t * 0.9); // Organic ambient sway when idle

      currentFocalRef.current += (targetFocal - currentFocalRef.current) * 0.085;
      const focal = currentFocalRef.current;

      // Handle Canvas Sizing
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        dpr = window.devicePixelRatio || 1;
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      // Geometry Constants
      const N = plateCount;
      const minH = 22;
      const maxH = 155;
      const sigma = 0.20;

      // Center and isometric vectors
      // Stacking axis goes up-right: (dx, dy)
      // Front width axis goes down-right: (ux, uy)
      const centerX = width * 0.48;
      const centerY = height * 0.68;

      const stepX = 13.5;
      const stepY = -8.2;

      const plateWidthX = 105;
      const plateWidthY = 54;
      const plateThickX = 4.0;
      const plateThickY = -2.4;

      // Starting origin for plate 0 (front-most)
      const originX = centerX - (N * stepX) / 2 - 25;
      const originY = centerY - (N * stepY) / 2 + 10;

      // Calculate plate heights
      const heights: number[] = [];
      const crestWeights: number[] = [];

      for (let i = 0; i < N; i++) {
        const normI = i / (N - 1);
        const dist = Math.abs(normI - focal);
        
        // Gaussian envelope + subtle harmonic
        const waveWeight = Math.exp(-(dist * dist) / (2 * sigma * sigma));
        const ambientRipple = 0.08 * Math.sin(t * 2.2 - i * 0.45);
        const combinedWeight = Math.max(0, Math.min(1, waveWeight + ambientRipple));
        
        crestWeights.push(combinedWeight);
        heights.push(minH + (maxH - minH) * combinedWeight);
      }

      // Draw plates from BACK to FRONT (index N-1 down to 0) for correct depth occlusion
      for (let i = N - 1; i >= 0; i--) {
        const h = heights[i];
        const weight = crestWeights[i];

        // Base bottom-left of plate i
        const bx = originX + i * stepX;
        const by = originY + i * stepY;

        // Vertices of the 3D Slab:
        // Front Face (p1, p2, p3, p4)
        const p1 = { x: bx, y: by };
        const p2 = { x: bx + plateWidthX, y: by + plateWidthY };
        const p3 = { x: bx + plateWidthX, y: by + plateWidthY - h };
        const p4 = { x: bx, y: by - h };

        // Top Face (p4, p3, p5, p6)
        const p5 = { x: p3.x + plateThickX, y: p3.y + plateThickY };
        const p6 = { x: p4.x + plateThickX, y: p4.y + plateThickY };

        // Right Side Face (p2, p7, p5, p3)
        const p7 = { x: p2.x + plateThickX, y: p2.y + plateThickY };

        // Dynamic stroke styling based on crest proximity
        const isPeak = weight > 0.65;
        const peakRatio = Math.max(0, (weight - 0.3) / 0.7);

        // Interpolate stroke color: dark slate (#2a2e3d) -> bright neon yellow (#ccff00)
        const r = Math.round(42 + (204 - 42) * peakRatio);
        const g = Math.round(46 + (255 - 46) * peakRatio);
        const b = Math.round(61 + (0 - 61) * peakRatio);
        const strokeColor = `rgba(${r}, ${g}, ${b}, ${0.45 + 0.55 * peakRatio})`;
        const lineWidth = isPeak ? 1.4 : 1.1;

        // 1. Draw Front Face
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.lineTo(p3.x, p3.y);
        ctx.lineTo(p4.x, p4.y);
        ctx.closePath();

        // Dark elevated gradient fill
        const frontGrad = ctx.createLinearGradient(p4.x, p4.y, p2.x, p2.y);
        frontGrad.addColorStop(0, "#0b0d13");
        frontGrad.addColorStop(1, "#06070a");
        ctx.fillStyle = frontGrad;
        ctx.fill();

        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = lineWidth;
        ctx.lineJoin = "round";
        ctx.stroke();

        // 2. Draw Right Side Face
        ctx.beginPath();
        ctx.moveTo(p2.x, p2.y);
        ctx.lineTo(p7.x, p7.y);
        ctx.lineTo(p5.x, p5.y);
        ctx.lineTo(p3.x, p3.y);
        ctx.closePath();

        ctx.fillStyle = "#08090e";
        ctx.fill();
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = lineWidth * 0.9;
        ctx.stroke();

        // 3. Draw Top Face
        ctx.beginPath();
        ctx.moveTo(p4.x, p4.y);
        ctx.lineTo(p3.x, p3.y);
        ctx.lineTo(p5.x, p5.y);
        ctx.lineTo(p6.x, p6.y);
        ctx.closePath();

        const topGrad = ctx.createLinearGradient(p6.x, p6.y, p3.x, p3.y);
        topGrad.addColorStop(0, isPeak ? "#181d10" : "#12141c");
        topGrad.addColorStop(1, isPeak ? "#232b12" : "#0e1017");
        ctx.fillStyle = topGrad;
        ctx.fill();

        ctx.strokeStyle = isPeak ? "rgba(204, 255, 0, 0.85)" : strokeColor;
        ctx.lineWidth = lineWidth;
        ctx.stroke();

        // Subtle glow halo on top edge of the peak card
        if (isPeak) {
          ctx.save();
          ctx.shadowColor = "rgba(204, 255, 0, 0.4)";
          ctx.shadowBlur = 10;
          ctx.strokeStyle = "rgba(204, 255, 0, 0.9)";
          ctx.beginPath();
          ctx.moveTo(p4.x, p4.y);
          ctx.lineTo(p3.x, p3.y);
          ctx.stroke();
          ctx.restore();
        }
      }

      ctx.restore();
      animFrameIdRef.current = requestAnimationFrame(render);
    };

    animFrameIdRef.current = requestAnimationFrame(render);

    return () => {
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
    };
  }, [plateCount]);

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      className={cn(
        "group relative flex flex-col justify-between p-6 sm:p-8 rounded-3xl",
        "bg-[#090a0f]/90 border border-white/[0.08] hover:border-[#ccff00]/30",
        "shadow-2xl shadow-black/80 transition-all duration-500 overflow-hidden select-none",
        className
      )}
    >
      {/* Subtle Ambient Background Radial Glow */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 bg-[#ccff00]/[0.03] rounded-full blur-3xl pointer-events-none transition-opacity duration-700 group-hover:opacity-100" />
      <div className="absolute inset-0 bg-tech-grid opacity-15 pointer-events-none" />

      {/* Top Status Tag */}
      <div className="flex items-center justify-between z-10 font-mono text-[11px]">
        <div className="flex items-center gap-2 text-zinc-400">
          <span className="w-1.5 h-1.5 rounded-full bg-[#ccff00] animate-pulse" />
          <span className="uppercase tracking-widest text-[10px] text-zinc-400">KINETIC WAVE FLOW</span>
        </div>
        <span className="text-[9px] font-mono text-zinc-500 uppercase tracking-wider">CURSOR RESPONSIVE</span>
      </div>

      {/* Canvas 3D Isometric Wave Area */}
      <div className="relative w-full h-[260px] sm:h-[300px] my-2 z-10 flex items-center justify-center cursor-crosshair">
        <canvas
          ref={canvasRef}
          className="w-full h-full block touch-none"
        />
      </div>

      {/* Bottom Text Description */}
      <div className="space-y-2 z-10 pt-2 border-t border-white/[0.06]">
        <h4 className="text-base sm:text-lg font-bold text-white font-sans tracking-tight flex items-center gap-2">
          <span>{title}</span>
          <span className="text-xs text-[#ccff00] font-mono font-normal">→</span>
        </h4>
        <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed font-sans">
          {description}
        </p>
      </div>
    </div>
  );
}
