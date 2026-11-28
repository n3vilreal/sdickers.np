import React from "react";
import { useNavigate } from "react-router-dom";

/**
 * Generic catalog card used for posters and clothing — same look as
 * StickerCard/PackCard, plus a type badge and optional variant note.
 */
export default function ProductCard({
  id,
  image,
  name,
  subLabel,
  price,
  badge,
  variantNote,
  outOfStock,
  detailPath,
  onAddToCart,
}) {
  const navigate = useNavigate();
  const placeholder = `https://placehold.co/300x300/181818/00ff66?text=${encodeURIComponent(
    badge || "Item",
  )}`;
  const goToDetail = () => {
    if (id && detailPath) navigate(detailPath);
  };
  return (
    <div className="flex flex-col w-full rounded-2xl overflow-hidden border-2 border-[#2e2e2e] bg-[#181818] hover:shadow-[0_0_12px_rgba(0,255,102,0.9)] hover:border-transparent hover:scale-105 duration-300">
      <div
        className="bg-white p-6 flex items-center justify-center h-64 cursor-pointer relative"
        onClick={goToDetail}
      >
        <img
          src={image || placeholder}
          alt={name}
          onError={(e) => {
            e.currentTarget.src = placeholder;
          }}
          className="w-full h-full object-contain"
        />
        {badge && (
          <span className="absolute top-3 left-3 bg-[#00ff66] text-black text-[10px] font-bold px-3 py-1 rounded-full">
            {badge}
          </span>
        )}
        {outOfStock && (
          <span className="absolute top-3 right-3 bg-red-600 text-white text-[10px] font-bold px-3 py-1 rounded-full">
            OUT OF STOCK
          </span>
        )}
      </div>
      <div className="p-5 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <span
            className="text-white font-semibold text-lg flex-1 truncate cursor-pointer"
            title={name}
            onClick={goToDetail}
          >
            {name}
          </span>
          <span className="text-[#00ff66] font-bold text-base flex-shrink-0">
            Rs. {price}
          </span>
        </div>
        <span className="text-xs text-[#8a8a8a] uppercase tracking-wide">
          {subLabel}
        </span>
        {variantNote && (
          <span className="text-[10px] text-[#515151] uppercase tracking-wide">
            {variantNote}
          </span>
        )}
        {onAddToCart && (
          <button
            onClick={() => onAddToCart(id)}
            className="mt-2 h-9 rounded-lg bg-[#00ff66] text-black text-xs font-semibold hover:bg-white duration-300 cursor-pointer"
          >
            ADD TO CART
          </button>
        )}
      </div>
    </div>
  );
}
