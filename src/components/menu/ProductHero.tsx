"use client";
import Image from "next/image";
import type { CSSProperties, ReactNode, Ref } from "react";
import type { BgFraming, CupAdjust } from "@/lib/menu-items";
import type { SizeId } from "@/data/menu";

// El hero se adapta al alto de pantalla: máximo 360px, pero deja ~450px
// para nombre, descripción, tamaños y el botón de añadir, así los tamaños se
// ven sin scroll en iPhone. Qué parte del escenario queda a la vista lo decide
// el encuadre de la plantilla del admin.
export const HERO_MAX = 360;
export const HERO_MIN = 200;
export const HERO_RESERVED = 450;
export const HERO_H = `clamp(${HERO_MIN}px, calc(100dvh - ${HERO_RESERVED}px), ${HERO_MAX}px)`;

/** Alto del hero para un viewport dado (mismo cálculo que HERO_H, para el editor). */
export function heroHeightFor(viewportH: number) {
  return Math.min(HERO_MAX, Math.max(HERO_MIN, viewportH - HERO_RESERVED));
}

export const SIZE_SCALE: Record<SizeId, number> = {
  mediano: 0.72,
  grande: 0.82,
  pandi: 0.90,
};

/**
 * Posiciona el fondo según el encuadre guardado en el admin.
 * Usa unidades de contenedor (cqw/cqh) para que el mismo encuadre funcione
 * con cualquier ancho y alto de hero: el fondo siempre lo cubre y el punto
 * x/y se comporta igual que object-position, con zoom extra.
 */
export function framedBgStyle(f: BgFraming): CSSProperties {
  const coverW = `max(100cqw, 100cqh * ${f.aspect})`;
  const w = `calc(${coverW} * ${f.zoom})`;
  return {
    position: "absolute",
    width: w,
    aspectRatio: `${f.aspect}`,
    left: `calc((100cqw - ${w}) * ${f.x / 100})`,
    top: `calc((100cqh - ${w} / ${f.aspect}) * ${f.y / 100})`,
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
  /** Desenfoque del fondo en px */
  blur?: number;
  /** Alto CSS del hero (por defecto se adapta a la pantalla) */
  height?: number | string;
  style?: CSSProperties;
  children?: ReactNode;
}

export default function ProductHero({
  ref, bgSrc, framing, cupSrc, cupAlt = "", sizeScale, cup, blur = 0, height = HERO_H, style, children,
}: ProductHeroProps) {
  const unopt = (src: string) => src.startsWith("blob:");
  const cupScale = sizeScale * (cup?.scale ?? 1);
  const cupY = cup?.y ?? 0;

  return (
    <div ref={ref} style={{
      position: "relative", width: "100%", height,
      backgroundColor: "#F1F5F9", overflow: "hidden",
      containerType: "size", // habilita cqw/cqh para el encuadre
      ...style,
    }}>
      {bgSrc && (
        // Capa del fondo: con desenfoque se agranda un poco para que los
        // bordes borrosos no dejen ver el color de atrás.
        <div style={{
          position: "absolute", inset: 0, pointerEvents: "none",
          filter: blur > 0 ? `blur(${blur}px)` : undefined,
          transform: blur > 0 ? `scale(${1 + blur * 0.012})` : undefined,
        }}>
          {framing ? (
        <div style={{ ...framedBgStyle(framing), pointerEvents: "none" }}>
          <Image
            src={bgSrc} alt="" fill quality={75} unoptimized={unopt(bgSrc)}
            sizes={`${Math.ceil(100 * framing.zoom * Math.max(1, (HERO_MAX * framing.aspect) / 390))}vw`}
            style={{ objectFit: "cover" }} draggable={false}
          />
        </div>
      ) : (
        <Image
          src={bgSrc} alt="" fill quality={75} sizes="100vw" unoptimized={unopt(bgSrc)}
          style={{ objectFit: "cover", pointerEvents: "none" }} draggable={false}
        />
          )}
        </div>
      )}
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
