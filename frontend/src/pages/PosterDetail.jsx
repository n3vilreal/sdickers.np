import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../api";
import { isLoggedIn } from "../auth";
const PLACEHOLDER =
  "https://placehold.co/500x500/181818/00ff66?text=Poster";
export default function PosterDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [poster, setPoster] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [variantId, setVariantId] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const fetchPoster = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/poster/${id}`);
        setPoster(res.data.data);
      } catch (error) {
        console.log(error);
        setPoster(null);
      } finally {
        setLoading(false);
      }
    };
    fetchPoster();
    setQuantity(1);
    setVariantId(null);
    window.scrollTo(0, 0);
  }, [id]);
  if (loading) {
    return (
      <div className="w-screen min-h-screen bg-[#111111] flex items-center justify-center text-[#8a8a8a]">
        Loading...
      </div>
    );
  }
  if (!poster) {
    return (
      <div className="w-screen min-h-screen bg-[#111111] flex flex-col items-center justify-center gap-4 text-white">
        <span>Poster not found.</span>
        <button
          onClick={() => navigate("/posters")}
          className="h-10 px-6 rounded-lg bg-[#00ff66] text-black text-xs font-semibold"
        >
          BACK TO POSTERS
        </button>
      </div>
    );
  }
  const variants = poster.posterVariants || [];
  const hasVariants = variants.length > 0;
  const selected = hasVariants
    ? variants.find((v) => v.id === variantId) || null
    : null;
  const price = selected ? selected.price : poster.posterPrice;
  const stock = selected ? selected.stockQty : poster.posterStockQty;
  const requiresChoice = hasVariants && !selected;
  const outOfStock =
    poster.posterStatus === "unavailable" ||
    (!hasVariants && poster.posterStockQty <= 0) ||
    (hasVariants && variants.every((v) => v.stockQty <= 0));
  const disabled = outOfStock || requiresChoice || (selected && stock <= 0);
  const addToCart = async () => {
    if (!isLoggedIn()) {
      alert("Please log in to add items to your cart.");
      return navigate("/login");
    }
    try {
      await api.post("/cart/add", {
        itemType: "poster",
        itemId: id,
        variantId: selected ? selected.id : null,
        quantity,
      });
      alert("Added to cart!");
    } catch (error) {
      alert(error.response?.data?.message || "Could not add to cart");
    }
  };
  const buyNow = async () => {
    if (!isLoggedIn()) {
      alert("Please log in to continue.");
      return navigate("/login");
    }
    try {
      await api.post("/cart/add", {
        itemType: "poster",
        itemId: id,
        variantId: selected ? selected.id : null,
        quantity,
      });
      navigate("/cart");
    } catch (error) {
      alert(error.response?.data?.message || "Could not proceed");
    }
  };
  return (
    <div className="w-screen min-h-screen bg-[#111111] py-12 px-6 md:px-24">
      <div className="flex flex-col md:flex-row gap-8 md:gap-12">
        <div className="w-full md:w-[45%] bg-white rounded-2xl flex items-center justify-center p-6 md:p-10 h-[300px] sm:h-[360px] md:h-[420px] relative">
          <img
            src={poster.posterImage || PLACEHOLDER}
            alt={poster.posterName}
            onError={(e) => {
              e.currentTarget.src = PLACEHOLDER;
            }}
            className="w-full h-full object-contain"
          />
          <span className="absolute top-4 left-4 bg-[#00ff66] text-black text-xs font-bold px-3 py-1 rounded-full">
            POSTER
          </span>
        </div>
        <div className="w-full md:w-[55%] flex flex-col gap-y-5">
          <span className="text-xs text-[#00ff66] uppercase tracking-widest">
            Poster{poster.posterMaterial ? ` · ${poster.posterMaterial}` : ""}
          </span>
          <h1 className="text-4xl font-bold text-white">{poster.posterName}</h1>
          <span className="text-3xl font-bold text-[#00ff66]">Rs. {price}</span>
          <p className="text-sm text-[#8a8a8a] leading-relaxed">
            {poster.posterDescription}
          </p>
          {hasVariants && (
            <div className="flex flex-col gap-y-2">
              <span className="text-xs text-[#8a8a8a]">SIZE</span>
              <div className="flex flex-wrap gap-2">
                {variants.map((v) => {
                  const soldOut = v.stockQty <= 0;
                  const active = variantId === v.id;
                  return (
                    <button
                      key={v.id}
                      disabled={soldOut}
                      onClick={() => {
                        setVariantId(active ? null : v.id);
                        setQuantity(1);
                      }}
                      className={`h-10 px-4 rounded-lg border text-xs font-semibold cursor-pointer duration-200 disabled:opacity-40 disabled:cursor-not-allowed ${
                        active
                          ? "bg-[#00ff66] text-black border-[#00ff66]"
                          : "border-[#2e2e2e] text-white hover:border-[#00ff66]"
                      }`}
                    >
                      {v.size}
                      <span className="ml-2 text-[10px] opacity-70">
                        {soldOut ? "SOLD OUT" : `Rs. ${v.price}`}
                      </span>
                    </button>
                  );
                })}
              </div>
              {requiresChoice && !outOfStock && (
                <span className="text-[10px] text-[#8a8a8a]">
                  Select a size to continue.
                </span>
              )}
            </div>
          )}
          <span
            className={`text-xs font-semibold ${
              disabled && outOfStock ? "text-red-500" : "text-[#00ff66]"
            }`}
          >
            {outOfStock
              ? "OUT OF STOCK"
              : selected
                ? `IN STOCK (${stock} available)`
                : hasVariants
                  ? "SELECT A SIZE"
                  : `IN STOCK (${poster.posterStockQty} available)`}
          </span>
          {!outOfStock && (
            <div className="flex items-center gap-4">
              <span className="text-xs text-[#8a8a8a]">QUANTITY</span>
              <div className="flex items-center border border-[#2e2e2e] rounded-lg">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-9 h-9 text-white text-lg cursor-pointer"
                >
                  -
                </button>
                <span className="w-10 text-center text-white">{quantity}</span>
                <button
                  onClick={() =>
                    setQuantity((q) => Math.min(Math.max(stock, 1), q + 1))
                  }
                  className="w-9 h-9 text-white text-lg cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>
          )}
          <div className="flex gap-4 mt-2">
            <button
              disabled={disabled}
              onClick={addToCart}
              className="h-11 px-8 rounded-lg border border-[#00ff66] text-[#00ff66] text-xs font-semibold hover:bg-[#00ff66] hover:text-black duration-300 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              ADD TO CART
            </button>
            <button
              disabled={disabled}
              onClick={buyNow}
              className="h-11 px-8 rounded-lg bg-[#00ff66] text-black text-xs font-semibold hover:bg-white duration-300 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              BUY NOW
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
