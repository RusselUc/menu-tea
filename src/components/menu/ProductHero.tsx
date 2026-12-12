"use client";
import Image from "next/image";
import type { CSSProperties, ReactNode, Ref } from "react";
import type { BgFraming, CupAdjust } from "@/lib/menu-items";
import type { SizeId } from "@/data/menu";

// Alto fijo: el fondo es una escena armada (mesa/escenario) y achicarlo
// según la pantalla la recortaba.
export const HERO_H = 360;

export const SIZE_SCALE: Record<SizeId, number> = {
  mediano: 0.72,
  grande: 0.82,
  pandi: 0.90,
};

/**
 * Posiciona el fondo según el encuadre guardado en el admin.
 * Usa unidades de contenedor (cqw) para que el mismo encuadre funcione en
 * cualquier ancho de pantalla: el fondo siempre cubre el hero y el punto
 * x/y se comporta igual que object-position, con zoom extra.
 */
export function framedBgStyle(f: BgFraming, heightPx: number): CSSProperties {
  const coverW = `max(100cqw, ${heightPx * f.aspect}px)`;
  const w = `calc(${coverW} * ${f.zoom})`;
  return {
    position: "absolute",
    width: w,
    aspectRatio: `${f.aspect}`,
    left: `calc((100cqw - ${w}) * ${f.x / 100})`,
    top: `calc((${heightPx}px - ${w} / ${f.aspect}) * ${f.y / 100})`,
  };
}

interface ProductHeroProps {
  ref?: Ref<HTMLDivElement>;
  bgSrc?: string | null;
  framing?: BgFraming | null;
  cupSrc?: string | null;
  cupAlt?: string;
  /** Escala por tamaño (mediano/grande/pandi) */
  sizeScale: number;
  cup?: CupAdjust;
  height?: number;
  style?: CSSProperties;
  children?: ReactNode;
}

export default function ProductHero({
  ref, bgSrc, framing, cupSrc, cupAlt = "", sizeScale, cup, height = HERO_H, style, children,
}: ProductHeroProps) {
  const unopt = (src: string) => src.startsWith("blob:");
  const cupScale = sizeScale * (cup?.scale ?? 1);
  const cupY = cup?.y ?? 0;

  return (
    <div ref={ref} style={{
      position: "relative", width: "100%", height,
      backgroundColor: "#F1F5F9", overflow: "hidden",
      containerType: "inline-size",
      ...style,
    }}>
      {bgSrc && (framing ? (
        <div style={{ ...framedBgStyle(framing, height), pointerEvents: "none" }}>
          <Image
            src={bgSrc} alt="" fill quality={75} unoptimized={unopt(bgSrc)}
            sizes={`${Math.ceil(100 * framing.zoom * Math.max(1, (height * framing.aspect) / 390))}vw`}
            style={{ objectFit: "cover" }} draggable={false}
          />
        </div>
      ) : (
        <Image
          src={bgSrc} alt="" fill quality={75} sizes="100vw" unoptimized={unopt(bgSrc)}
          style={{ objectFit: "cover", pointerEvents: "none" }} draggable={false}
        />
      ))}
      {cupSrc && (
        <Image
          src={cupSrc} alt={cupAlt} fill quality={85} sizes="100vw" unoptimized={unopt(cupSrc)}
          draggable={false}
          style={{
            objectFit: "contain", pointerEvents: "none",
            transform: `translateY(${cupY}%) scale(${cupScale})`,
            transition: "transform 0.45s cubic-bezier(0.34, 1.56, 0.64, 1)",
            transformOrigin: "center 85%",
          }}
        />
      )}
      {children}
    </div>
  );
}
