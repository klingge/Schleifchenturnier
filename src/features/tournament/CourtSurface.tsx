import type { CSSProperties, ReactNode } from "react";
import greenLandscape from "@/assets/court-green-landscape.webp";
import clayLandscape from "@/assets/court-clay-landscape.webp";
import hardLandscape from "@/assets/court-hard-landscape.webp";
import greenPortrait from "@/assets/court-green-portrait.webp";
import clayPortrait from "@/assets/court-clay-portrait.webp";
import hardPortrait from "@/assets/court-hard-portrait.webp";
import type { CourtSkin } from "@/domain/court-skins";

export function CourtSurface({
  skin = "green",
  portrait = false,
  className = "",
  children,
  label,
}: {
  skin?: CourtSkin;
  portrait?: boolean;
  className?: string;
  children?: ReactNode;
  label?: string;
}) {
  const images = portrait
    ? { green: greenPortrait, clay: clayPortrait, hard: hardPortrait }
    : { green: greenLandscape, clay: clayLandscape, hard: hardLandscape };
  return (
    <div
      className={`court-surface ${portrait ? "is-portrait" : "is-landscape"} ${className}`}
      aria-label={label}
      style={
        {
          backgroundImage: `url(${images[skin]})`,
        } as CSSProperties
      }
    >
      {children}
    </div>
  );
}
