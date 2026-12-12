"use client";
import { useEffect, useRef, useState } from "react";
import ProductHero, { SIZE_SCALE, heroHeightFor } from "@/components/menu/ProductHero";
import { BgFraming, CupAdjust, DEFAULT_CUP, BG_BLUR_MAX } from "@/lib/menu-items";
import type { SizeId } from "@/data/menu";

const T = {
  white: "#FFFFFF", border: "#E2E8F0", text: "#0F172A", muted: "#64748B",
  mutedLight: "#94A3B8", slate: "#F1F5F9", blue: "#2563EB", blueBg: "#EFF6FF",
  blueBorder: "#BFDBFE", rose: "#CD576A", roseBg: "#FFF1F2", olive: "#79874C",
};

// Alto visible aproximado en Safari (con barras del navegador). Es estimado:
// varía según la versión de iOS y si la barra está expandida.
const DEVICES = [
  { label: "iPhone SE", w: 375, h: 548 },
  { label: "iPhone 17", w: 402, h: 740 },
  { label: "Pro Max", w: 440, h: 830 },
];
const PREVIEW_MAX_H = 640; // la vista previa se escala para caber en pantalla
const FOOTER_H = 103;      // botón "Añadir al carrito" del bottom sheet
const HANDLE_H = 24;       // barrita del drawer

const SIZES: { id: SizeId; label: string; oz: number }[] = [
  { id: "mediano", label: "MEDIANO", oz: 16 },
  { id: "grande", label: "GRANDE", oz: 24 },
  { id: "pandi", label: "PANDI", oz: 24 },
];

export interface SampleCup { label: string; name: string; category: string; src: string; description?: string }

interface Props {
  bgUrl: string;
  initialFraming: BgFraming | null;
  initialCup: CupAdjust;
  initialBlur: number;
  samples: SampleCup[];
  onSave: (framing: BgFraming, cup: CupAdjust, blur: number) => Promise<void>;
  onClose: () => void;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export default function TemplateEditor({ bgUrl, initialFraming, initialCup, initialBlur, samples, onSave, onClose }: Props) {
  const [aspect, setAspect] = useState<number | null>(initialFraming?.aspect ?? null);
  const [x, setX] = useState(initialFraming?.x ?? 50);
  const [y, setY] = useState(initialFraming?.y ?? 50);
  const [zoom, setZoom] = useState(initialFraming?.zoom ?? 1);
  const [cup, setCup] = useState<CupAdjust>(initialCup);
  const [blur, setBlur] = useState(initialBlur);
  const [deviceIdx, setDeviceIdx] = useState(1);
  const [sampleIdx, setSampleIdx] = useState(0);
  const [size, setSize] = useState<SizeId>("mediano");
  const [saving, setSaving] = useState(false);
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null);

  // Proporción real de la foto (necesaria para calcular el encuadre)
  useEffect(() => {
    const img = new window.Image();
    img.onload = () => setAspect(img.naturalWidth / img.naturalHeight);
    img.src = bgUrl;
  }, [bgUrl]);

  const device = DEVICES[deviceIdx];
  const width = device.w;
  const heroH = heroHeightFor(device.h);
  const previewScale = Math.min(1, PREVIEW_MAX_H / device.h);
  const framing: BgFraming | null = aspect ? { x, y, zoom, aspect } : null;
  const sample = samples[sampleIdx];

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { px: e.clientX, py: e.clientY, x, y };
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!drag.current || !aspect) return;
    const coverW = Math.max(width, heroH * aspect) * zoom;
    const coverH = coverW / aspect;
    const overX = coverW - width;
    const overY = coverH - heroH;
    // La vista previa puede estar escalada: convertir a px reales del celular
    const dx = (e.clientX - drag.current.px) / previewScale;
    const dy = (e.clientY - drag.current.py) / previewScale;
    // Arrastrar a la derecha mueve la foto a la derecha → el punto de encuadre va a la izquierda
    if (overX > 1) setX(clamp(drag.current.x - (dx / overX) * 100, 0, 100));
    if (overY > 1) setY(clamp(drag.current.y - (dy / overY) * 100, 0, 100));
  }

  function onPointerUp() { drag.current = null; }

  function reset() {
    setX(50); setY(50); setZoom(1); setCup(DEFAULT_CUP); setBlur(0);
  }

  async function save() {
    if (!framing) return;
    setSaving(true);
    try { await onSave(framing, cup, blur); } finally { setSaving(false); }
  }

  const label: React.CSSProperties = { margin: "0 0 8px", fontSize: 12, fontWeight: 700, color: T.text };
  const hint: React.CSSProperties = { margin: "0 0 10px", fontSize: 11, color: T.muted, lineHeight: 1.4 };
  const chip = (active: boolean): React.CSSProperties => ({
    height: 30, padding: "0 12px", borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: "pointer",
    border: `1px solid ${active ? T.blueBorder : T.border}`,
    background: active ? T.blueBg : T.white, color: active ? T.blue : T.muted,
  });

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 100, background: "rgba(15,23,42,0.55)",
      display: "flex", alignItems: "stretch", justifyContent: "center", overflowY: "auto",
    }}>
      <div style={{
        background: T.white, width: "100%", maxWidth: 980, margin: "auto",
        borderRadius: 16, padding: 20, display: "flex", flexDirection: "column", gap: 16,
        fontFamily: "var(--font-poppins)",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <div>
            <p style={{ margin: 0, fontSize: 16, fontWeight: 700, color: T.text }}>Plantilla del detalle</p>
            <p style={{ margin: "2px 0 0", fontSize: 12, color: T.muted }}>
              Acomoda el fondo y el vaso. Se aplica a todas las bebidas que usan el fondo general.
            </p>
          </div>
          <button onClick={onClose} style={{ ...chip(false), height: 34 }}>Cerrar</button>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 24, alignItems: "flex-start" }}>
          {/* ── Vista previa: igual que el bottom sheet ── */}
          <div style={{ flex: "1 1 360px", minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
            <div style={{ display: "flex", gap: 6 }}>
              {DEVICES.map((d, i) => (
                <button key={d.label} onClick={() => setDeviceIdx(i)} style={chip(deviceIdx === i)}>{d.label}</button>
              ))}
            </div>
            <div style={{ maxWidth: "100%", overflowX: "auto" }}>
              <div style={{
                width, height: device.h, borderRadius: 28, overflow: "hidden", border: `8px solid #0F172A`,
                background: T.white, boxSizing: "content-box", position: "relative",
                zoom: previewScale,
              }}>
                <div style={{ height: HANDLE_H, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <div style={{ width: 100, height: 6, borderRadius: 3, background: "#FDECEA" }} />
                </div>
                <div
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  onPointerCancel={onPointerUp}
                  style={{ cursor: drag.current ? "grabbing" : "grab", touchAction: "none", position: "relative" }}
                >
                  <ProductHero
                    bgSrc={bgUrl}
                    framing={framing}
                    cupSrc={sample?.src}
                    cupAlt={sample?.name}
                    sizeScale={SIZE_SCALE[size]}
                    cup={cup}
                    blur={blur}
                    height={heroH}
                  />
                  <div style={{
                    position: "absolute", top: 17 - HANDLE_H, right: 16, width: 36, height: 36, borderRadius: "50%",
                    background: "rgba(255,255,255,0.9)", boxShadow: "0 2px 8px rgba(0,0,0,0.12)",
                    display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, color: T.text,
                    pointerEvents: "none",
                  }}>✕</div>
                </div>
                {/* Contexto del bottom sheet (mismo layout que BottomProduct) */}
                <div style={{ padding: "16px 20px 0", display: "flex", flexDirection: "column", gap: 20, pointerEvents: "none" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <span style={{
                      alignSelf: "flex-start", fontSize: 11, fontWeight: 600, color: T.rose, background: T.roseBg,
                      border: "1px solid #FECDD3", padding: "2px 10px", borderRadius: 100,
                    }}>{sample?.category ?? "Categoría"}</span>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 12 }}>
                      <span style={{ fontSize: 24, fontWeight: 700, color: T.text, letterSpacing: "-0.03em", lineHeight: 1.15 }}>{sample?.name ?? "Bebida"}</span>
                      <span style={{ fontSize: 22, fontWeight: 800, color: T.olive, lineHeight: 1 }}>$70</span>
                    </div>
                    {sample?.description && (
                      <p style={{ margin: 0, fontSize: 13, color: T.muted, lineHeight: 1.6 }}>{sample.description}</p>
                    )}
                  </div>
                  <div>
                    <p style={{ margin: "0 0 10px", fontSize: 11, fontWeight: 700, color: T.mutedLight, letterSpacing: "0.08em" }}>TAMAÑO</p>
                    <div style={{ display: "flex", gap: 8, pointerEvents: "auto" }}>
                      {SIZES.map((s) => {
                        const active = s.id === size;
                        return (
                          <button key={s.id} onClick={() => setSize(s.id)} style={{
                            flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
                            padding: "12px 6px", borderRadius: 14, cursor: "pointer",
                            border: active ? `2px solid ${T.rose}` : `1.5px solid ${T.border}`,
                            background: active ? T.roseBg : T.white, fontFamily: "inherit",
                          }}>
                            <span style={{ fontSize: 11, fontWeight: 700, color: active ? T.rose : T.muted }}>{s.label}</span>
                            <span style={{ fontSize: 10, fontWeight: 500, color: active ? T.rose : T.mutedLight }}>{s.oz}oz</span>
                            <span style={{ fontSize: 18, fontWeight: 800, color: active ? T.rose : T.text }}>$—</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
                {/* Botón fijo de añadir, igual que en el bottom sheet */}
                <div style={{
                  position: "absolute", left: 0, right: 0, bottom: 0, height: FOOTER_H, boxSizing: "border-box",
                  padding: "14px 20px 32px", borderTop: `1px solid ${T.border}`, background: T.white, pointerEvents: "none",
                }}>
                  <div style={{
                    height: 56, borderRadius: 16, background: T.rose, color: "#fff", fontSize: 16, fontWeight: 700,
                    display: "flex", alignItems: "center", padding: "0 24px",
                  }}>Añadir al carrito</div>
                </div>
              </div>
            </div>
            <p style={{ margin: 0, fontSize: 11, color: T.mutedLight }}>
              Arrastra la foto para moverla · toca un tamaño para ver el vaso crecer
            </p>
            <p style={{ margin: 0, fontSize: 11, color: T.mutedLight, textAlign: "center", maxWidth: 380 }}>
              Pantalla de {device.label} en Safari (alto aproximado): la foto mide {heroH}px.
            </p>
          </div>

          {/* ── Controles ── */}
          <div style={{ flex: "1 1 280px", display: "flex", flexDirection: "column", gap: 20 }}>
            {samples.length > 0 && (
              <div>
                <p style={label}>Bebida de muestra</p>
                <select
                  value={sampleIdx}
                  onChange={(e) => setSampleIdx(Number(e.target.value))}
                  style={{ width: "100%", height: 36, borderRadius: 8, border: `1px solid ${T.border}`, padding: "0 10px", fontSize: 13 }}
                >
                  {samples.map((s, i) => <option key={i} value={i}>{s.label}</option>)}
                </select>
              </div>
            )}

            <div>
              <p style={label}>Fondo</p>
              <p style={hint}>Arrastra la foto en la vista previa. Con zoom puedes acercar tu escenario; con 100% se ve lo más completo posible.</p>
              <Slider label="Zoom" value={zoom} min={1} max={3} step={0.01} format={(v) => `${Math.round(v * 100)}%`} onChange={setZoom} />
              <Slider
                label="Desenfoque" value={blur} min={0} max={BG_BLUR_MAX} step={0.5}
                format={(v) => (v === 0 ? "sin desenfoque" : `${Math.round((v / BG_BLUR_MAX) * 100)}%`)}
                onChange={setBlur}
              />
            </div>

            <div>
              <p style={label}>Vaso</p>
              <p style={hint}>Aplica a todas las bebidas. El tamaño elegido (mediano/grande/pandi) se suma encima.</p>
              <Slider label="Tamaño" value={cup.scale} min={0.6} max={1.3} step={0.01} format={(v) => `${Math.round(v * 100)}%`} onChange={(v) => setCup((c) => ({ ...c, scale: v }))} />
              <Slider label="Altura" value={cup.y} min={-25} max={25} step={0.5} format={(v) => (v === 0 ? "centro" : v < 0 ? `${-v}% arriba` : `${v}% abajo`)} onChange={(v) => setCup((c) => ({ ...c, y: v }))} />
            </div>

            <div>
              <p style={label}>Así se ve en la lista</p>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ position: "relative", width: 84, height: 84, borderRadius: 12, overflow: "hidden", background: T.slate }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={bgUrl} alt="" style={{
                    position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: `${x}% ${y}%`,
                    filter: blur ? `blur(${(blur * 84) / 360}px)` : undefined, transform: blur ? "scale(1.08)" : undefined,
                  }} />
                  {sample && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={sample.src} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "contain" }} />
                  )}
                </div>
                <p style={{ ...hint, margin: 0 }}>La tarjeta es cuadrada: respeta el punto que encuadres, sin el zoom.</p>
              </div>
            </div>

            <div style={{ display: "flex", gap: 8, marginTop: "auto" }}>
              <button onClick={reset} style={{ ...chip(false), height: 40 }}>Restablecer</button>
              <button
                onClick={save}
                disabled={!framing || saving}
                style={{
                  flex: 1, height: 40, borderRadius: 8, border: "none", background: T.blue, color: "#fff",
                  fontSize: 13, fontWeight: 600, cursor: !framing || saving ? "not-allowed" : "pointer",
                  opacity: !framing ? 0.6 : 1,
                }}
              >
                {saving ? "Guardando…" : "Guardar plantilla"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Slider({ label, value, min, max, step, format, onChange }: {
  label: string; value: number; min: number; max: number; step: number;
  format: (v: number) => string; onChange: (v: number) => void;
}) {
  return (
    <label style={{ display: "block", marginBottom: 10 }}>
      <span style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: T.muted, marginBottom: 4 }}>
        <span>{label}</span><span style={{ color: T.text, fontWeight: 600 }}>{format(value)}</span>
      </span>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ width: "100%", accentColor: T.blue }}
      />
    </label>
  );
}
