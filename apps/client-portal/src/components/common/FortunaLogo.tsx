import React from "react";
import { cn } from "@/lib/utils";

interface FortunaLogoProps {
  className?: string;
  size?: number | string;
  fill?: string;
  glow?: boolean;
}

export function FortunaLogo({
  className,
  size = 24,
  fill = "#ccff00",
  glow = false,
}: FortunaLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 1024 1200"
      width={size}
      height={size}
      fill="none"
      className={cn(
        "shrink-0 transition-all duration-300",
        glow && "drop-shadow-[0_0_12px_rgba(204,255,0,0.55)]",
        className
      )}
    >
      <title>PARS FORTUNA Logo</title>
      {/* Upper band */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M 185 455 L 185 270 C 185 205 235 155 305 155 L 865 155 L 865 315 L 385 315 C 330 320 290 340 250 385 Z M 215 383 L 215 270 C 215 222 252 185 305 185 L 835 185 L 835 285 L 385 285 C 322 285 265 320 215 383 Z"
        fill={fill}
      />
      {/* Lower band */}
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M 195 1000 L 195 690 C 195 600 245 535 320 485 C 365 455 410 440 470 440 L 865 440 L 865 600 L 505 600 C 445 600 405 620 370 655 C 345 680 335 715 335 760 L 335 1000 Z M 225 970 L 225 690 C 225 612 268 558 337 512 C 377 485 420 470 470 470 L 835 470 L 835 570 C 436 570 384 592 349 634 C 319 670 305 710 305 760 L 305 970 Z"
        fill={fill}
      />
    </svg>
  );
}
