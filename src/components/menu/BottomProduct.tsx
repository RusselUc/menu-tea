"use client";
import { FC, useState, useEffect, useRef } from "react";
import Image from "next/image";
import { CartItem, Category, Product } from ".";
import { getDesc, getImage, getPrice, getMinPrice } from "./utils";
import { Drawer, DrawerContent, DrawerTitle } from "../ui/drawer";
import { Flavor, SizeId, sizes, priceRules as staticPriceRules } from "@/data/menu";
import { ToppingGroup, ToppingItem, DEFAULT_TOPPINGS, BgFraming, CupAdjust } from "@/lib/menu-items";
import ProductHero, { SIZE_SCALE } from "./ProductHero";
import { Minus, Plus, ShoppingCart, Gift, X, Shuffle } from "lucide-react";

const BAR_H = 70;

const T = {
  bg:          "#F8FAFC",
  white:       "#FFFFFF",
  border:      "#E2E8F0",
  text:        "#0F172A",
  secondary:   "#334155",
  muted:       "#64748B",
  mutedLight:  "#94A3B8",
  slate:       "#F1F5F9",
  rose:        "#CD576A",
  roseBg:      "#FFF1F2",
  roseBorder:  "#FECDD3",
  roseDeep:    "#B8465A",
  olive:       "#79874C",
  oliveBg:     "rgba(121,135,76,0.08)",
  oliveBorder: "rgba(121,135,76,0.2)",
};

interface BottomProductProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product;
  category: Category;
  onAddToCart: (item: Omit<CartItem, "id">) => void;
  priceRules?: typeof staticPriceRules;
  toppingGroups?: ToppingGroup[];
  bgImageUrl?: string;
  /** Encuadre del fondo (plantilla del admin). Solo aplica al fondo general. */
  bgFraming?: BgFraming | null;
  cupAdjust?: CupAdjust;
  bgBlur?: number;
  /** Toppings pre-seleccionados al abrir (ej. para el flujo "Sorpréndeme"). */
  initialToppings?: string[];
  /** Si viene, muestra una pastilla "Otra sorpresa" que vuelve a sortear sin
   *  cerrar el drawer. Solo se usa en el flujo Sorpréndeme. */
  onReshuffle?: () => void;
}

const BottomProduct: FC<BottomProductProps> = ({
  isOpen,
  onClose,
  product,
  category,
  onAddToCart,
  priceRules = staticPriceRules,
  toppingGroups = DEFAULT_TOPPINGS,
  bgImageUrl,
  bgFraming,
  cupAdjust,
  bgBlur,
  initialToppings,
  onReshuffle,
}) => {
  const [selectedSize, setSelectedSize] = useState<SizeId>("mediano");
  const [quantity, setQuantity] = useState(1);
  const [selectedToppings, setSelectedToppings] = useState<string[]>([]);
  const [scrolled, setScrolled] = useState(false);
  const heroRef = useRef<HTMLDivElement>(null);

  // Reset estado al abrir un producto nuevo. Si vienen initialToppings
  // (p. ej. del "Sorpréndeme") los dejamos marcados desde el inicio.
  useEffect(() => {
    setScrolled(false);
    setSelectedSize("mediano");
    setSelectedToppings(initialToppings ?? []);
    setQuantity(1);
  }, [product.id, isOpen, initialToppings]);

  const toggleTopping = (t: string) =>
    setSelectedToppings((prev) =>
      prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]
    );

  const resetForm = () => {
    setSelectedSize("mediano");
    setSelectedToppings([]);
    setQuantity(1);
  };

  const getBasePrice = () =>
    getPrice(product as unknown as Flavor, selectedSize, category.id, priceRules) ?? 0;

  const getPriceWithToppings = () => {
    const base = getBasePrice();
    return selectedToppings.length > 1 ? base + (selectedToppings.length - 1) * 10 : base;
  };

  const getTotalPrice = () => getPriceWithToppings() * quantity;

  const imageSrc = getImage(product as unknown as Flavor, category.id);
  const description = getDesc(product as unknown as Flavor, category.id);
  const minPrice = getMinPrice(product as unknown as Flavor, category.id, priceRules);

  const handleAdd = () => {
    onAddToCart({
      productId: product.id,
      name: product.name,
      flavor: product.name,
      size: selectedSize,
      category: category.name,
      toppings: selectedToppings,
      price: getPriceWithToppings(),
      quantity,
    });
    resetForm();
    onClose();
  };

  return (
    <Drawer open={isOpen} onOpenChange={onClose} snapPoints={[1]}>
      <DrawerContent
        className="!mt-0 !max-h-none flex flex-col"
        style={{ backgroundColor: T.white, height: "100dvh", borderTop: "none", borderRadius: 0 }}
      >
        <style>{`
          .size-btn:hover   { border-color: ${T.roseBorder} !important; background: ${T.roseBg} !important; }
          .topping-btn:hover { border-color: ${T.roseBorder} !important; }
          .add-btn:hover    { background: ${T.roseDeep} !important; }
          .add-btn          { transition: background 0.15s; }
          .qty-inner-btn:hover { opacity: 0.85; }
        `}</style>

        {/* Pastilla "Otra sorpresa" — solo en el flujo Sorpréndeme */}
        {onReshuffle && (
          <button
            onClick={onReshuffle}
            aria-label="Elegir otra bebida al azar"
            style={{
              position: "absolute", top: 17, left: 16, zIndex: 30,
              height: 36, padding: "0 14px 0 12px", borderRadius: 100,
              display: "inline-flex", alignItems: "center", gap: 6,
              background: scrolled ? T.roseBg : "rgba(255,255,255,0.92)",
              backdropFilter: scrolled ? "none" : "blur(8px)",
              border: `1.5px solid ${T.roseBorder}`,
              color: T.rose, fontSize: 12, fontWeight: 600,
              fontFamily: "var(--font-poppins)",
              cursor: "pointer",
              boxShadow: scrolled ? "none" : "0 2px 8px rgba(0,0,0,0.1)",
              transition: "background 0.2s ease, box-shadow 0.2s ease",
            }}
          >
            <Shuffle size={13} strokeWidth={2.5} />
            Otra sorpresa
          </button>
        )}

        {/* Botón cerrar — fijo sobre todo, se adapta al estado */}
        <button
          onClick={onClose}
          aria-label="Cerrar"
          style={{
            position: "absolute", top: 17, right: 16, zIndex: 30,
            width: 36, height: 36, borderRadius: "50%",
            background: scrolled ? T.slate : "rgba(255,255,255,0.9)",
            backdropFilter: scrolled ? "none" : "blur(8px)",
            border: "none", cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center",
            boxShadow: scrolled ? "none" : "0 2px 8px rgba(0,0,0,0.12)",
            transition: "background 0.2s ease, box-shadow 0.2s ease",
          }}
        >
          <X size={16} color={T.text} />
        </button>

        {/* ── Contenido scrollable (incluye el hero) ────────── */}
        {/* El hero vive dentro del scroll y nunca cambia de alto: así el
            layout no se mueve al colapsar y no hay bucle de parpadeo. */}
        <div
          style={{ flex: 1, overflowY: "auto", position: "relative" }}
          onScroll={(e) => {
            if (!heroRef.current) return; // sin foto no hay hero que colapsar
            const heroH = heroRef.current.offsetHeight;
            setScrolled(e.currentTarget.scrollTop > heroH - BAR_H - 30);
          }}
        >
          {/* Sin foto de la bebida no se muestra hero (ni el fondo): el
              contenido empieza arriba directamente. */}
          {imageSrc && (<>
          {/* Barra compacta sticky — aparece cuando el hero sale de vista */}
          <div style={{
            position: "sticky", top: 0, zIndex: 20,
            height: BAR_H, marginBottom: -BAR_H,
            display: "flex", alignItems: "center", gap: 10,
            padding: "0 60px 0 10px",
            background: T.white,
            borderBottom: `1px solid ${T.border}`,
            opacity: scrolled ? 1 : 0,
            transform: scrolled ? "translateY(0)" : "translateY(-6px)",
            transition: "opacity 0.22s ease, transform 0.22s ease",
            pointerEvents: scrolled ? "auto" : "none",
          }}>
            {imageSrc && (
              <div style={{ position: "relative", width: 50, height: 50, flexShrink: 0 }}>
                <Image src={imageSrc} alt="" fill quality={70} sizes="50px" style={{ objectFit: "contain" }} />
              </div>
            )}
            <div style={{ minWidth: 0 }}>
              <span style={{
                display: "block", fontSize: 10, fontWeight: 600, color: T.rose,
                fontFamily: "var(--font-poppins)", lineHeight: 1.3,
              }}>
                {category.name}
              </span>
              <span style={{
                display: "block", fontSize: 15, fontWeight: 700, color: T.text,
                fontFamily: "var(--font-poppins)", lineHeight: 1.2, letterSpacing: "-0.02em",
                whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
              }}>
                {product.name}
              </span>
            </div>
          </div>

          {/* Hero — alto fijo, se va con el scroll. Mismo componente que el
              editor de plantilla del admin, así se ve idéntico. */}
          <ProductHero
            ref={heroRef}
            bgSrc={bgImageUrl}
            framing={bgFraming}
            cupSrc={imageSrc}
            cupAlt={product.name}
            sizeScale={SIZE_SCALE[selectedSize]}
            cup={cupAdjust}
            blur={bgBlur}
          />

          </>)}

          <div style={{ padding: imageSrc ? "16px 20px 0" : "64px 20px 0", display: "flex", flexDirection: "column", gap: 20 }}>

          {/* Identidad */}
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span style={{
              alignSelf: "flex-start",
              fontSize: 11, fontWeight: 600, color: T.rose,
              background: T.roseBg, border: `1px solid ${T.roseBorder}`,
              padding: "2px 10px", borderRadius: 100,
              fontFamily: "var(--font-poppins)",
            }}>
              {category.name}
            </span>

            <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12 }}>
              <DrawerTitle style={{
                margin: 0, fontSize: 24, fontWeight: 700,
                letterSpacing: "-0.03em", color: T.text,
                fontFamily: "var(--font-poppins)", lineHeight: 1.15,
              }}>
                {product.name}
              </DrawerTitle>
              <div style={{ flexShrink: 0, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 1 }}>
                <span style={{ fontSize: 10, color: T.muted, fontFamily: "var(--font-poppins)", lineHeight: 1 }}>desde</span>
                <span style={{ fontSize: 22, fontWeight: 800, color: T.olive, fontFamily: "var(--font-poppins)", lineHeight: 1 }}>
                  ${minPrice}
                </span>
              </div>
            </div>

            {description && (
              <p style={{ margin: 0, fontSize: 13, color: T.muted, lineHeight: 1.6, fontFamily: "var(--font-poppins)" }}>
                {description}
              </p>
            )}
          </div>

          {/* Tamaño */}
          <div>
            <p style={{ margin: "0 0 10px", fontSize: 11, fontWeight: 700, color: T.mutedLight, fontFamily: "var(--font-poppins)", letterSpacing: "0.08em" }}>
              TAMAÑO
            </p>
            <div style={{ display: "flex", gap: 8 }}>
              {sizes.map((size) => {
                const active = selectedSize === size.id;
                const price = getPrice(product as unknown as Flavor, size.id as SizeId, category.id, priceRules) ?? size.price;
                return (
                  <button
                    key={size.id}
                    className="size-btn"
                    onClick={() => setSelectedSize(size.id as SizeId)}
                    style={{
                      flex: 1,
                      display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
                      padding: "12px 6px", borderRadius: 14,
                      border: active ? `2px solid ${T.rose}` : `1.5px solid ${T.border}`,
                      background: active ? T.roseBg : T.white,
                      cursor: "pointer",
                      transition: "all 0.18s ease",
                      fontFamily: "var(--font-poppins)",
                    }}
                  >
                    <span style={{ fontSize: 11, fontWeight: 700, color: active ? T.rose : T.muted, letterSpacing: "0.04em" }}>
                      {size.name.split(" ")[0].toUpperCase()}
                    </span>
                    <span style={{ fontSize: 10, fontWeight: 500, color: active ? T.rose : T.mutedLight, fontFamily: "var(--font-poppins)" }}>
                      {size.ounces}oz
                    </span>
                    <span style={{ fontSize: 18, fontWeight: 800, color: active ? T.rose : T.text }}>
                      ${price}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Toppings */}
          {toppingGroups.some(g => g.items.some(t => t.active && t.name)) && (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <p style={{ margin: 0, fontSize: 11, fontWeight: 700, color: T.mutedLight, fontFamily: "var(--font-poppins)", letterSpacing: "0.08em" }}>
                  TOPPINGS
                </p>
                <span style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, color: T.muted, fontFamily: "var(--font-poppins)" }}>
                  <Gift size={11} color={T.olive} />
                  1 gratis en total · +$10 c/u adicional
                </span>
              </div>
              {toppingGroups.map((group) => {
                const visibleItems = group.items.filter((t: ToppingItem) => t.active && t.name);
                if (visibleItems.length === 0) return null;
                return (
                  <div key={group.id}>
                    <p style={{ margin: "0 0 8px", fontSize: 11, fontWeight: 600, color: T.secondary, fontFamily: "var(--font-poppins)" }}>
                      {group.label}
                    </p>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
                      {visibleItems.map((t: ToppingItem) => {
                        const active = selectedToppings.includes(t.name);
                        return (
                          <button
                            key={t.name}
                            className="topping-btn"
                            onClick={() => toggleTopping(t.name)}
                            style={{
                              padding: "7px 16px", borderRadius: 100,
                              border: active ? `1.5px solid ${T.rose}` : `1.5px solid ${T.border}`,
                              background: active ? T.rose : T.white,
                              color: active ? "#FFF" : T.secondary,
                              fontSize: 12, fontWeight: active ? 600 : 400,
                              cursor: "pointer",
                              transition: "all 0.15s ease",
                              fontFamily: "var(--font-poppins)",
                            }}
                          >
                            {t.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Cantidad */}
          <div style={{ paddingBottom: 8 }}>
            <p style={{ margin: "0 0 12px", fontSize: 11, fontWeight: 700, color: T.mutedLight, fontFamily: "var(--font-poppins)", letterSpacing: "0.08em" }}>
              CANTIDAD
            </p>
            <div style={{
              display: "flex", alignItems: "center", justifyContent: "center",
              background: T.slate, borderRadius: 16, padding: 6,
              border: `1px solid ${T.border}`,
            }}>
              <button
                className="qty-inner-btn"
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                disabled={quantity <= 1}
                style={{
                  width: 44, height: 44, borderRadius: 12, border: "none",
                  background: quantity <= 1 ? "transparent" : T.white,
                  color: quantity <= 1 ? T.mutedLight : T.rose,
                  cursor: quantity <= 1 ? "not-allowed" : "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  transition: "all 0.15s ease",
                  boxShadow: quantity <= 1 ? "none" : "0 1px 4px rgba(0,0,0,0.08)",
                }}
              >
                <Minus size={16} />
              </button>
              <span style={{
                fontSize: 24, fontWeight: 800, color: T.text,
                minWidth: 60, textAlign: "center", fontFamily: "var(--font-poppins)",
              }}>
                {String(quantity).padStart(2, "0")}
              </span>
              <button
                className="qty-inner-btn"
                onClick={() => setQuantity(quantity + 1)}
                style={{
                  width: 44, height: 44, borderRadius: 12, border: "none",
                  background: T.rose, color: "#FFF", cursor: "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  transition: "all 0.15s ease",
                  boxShadow: `0 2px 8px rgba(205,87,106,0.35)`,
                }}
              >
                <Plus size={16} />
              </button>
            </div>
          </div>
          </div>
        </div>

        {/* ── Footer CTA ────────────────────────────────────── */}
        <div style={{ padding: "14px 20px 32px", borderTop: `1px solid ${T.border}`, backgroundColor: T.white }}>
          <button
            className="add-btn"
            onClick={handleAdd}
            style={{
              width: "100%", height: 56, borderRadius: 16, border: "none",
              background: T.rose, color: "#FFF",
              fontSize: 16, fontWeight: 700, cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "space-between",
              padding: "0 24px", fontFamily: "var(--font-poppins)",
              letterSpacing: "-0.01em",
              boxShadow: "0 4px 20px rgba(205,87,106,0.35)",
            }}
          >
            <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <ShoppingCart size={18} />
              Añadir al carrito
            </span>
            <span style={{ fontSize: 18, fontWeight: 800 }}>${getTotalPrice().toFixed(0)}</span>
          </button>
        </div>
      </DrawerContent>
    </Drawer>
  );
};

export default BottomProduct;
