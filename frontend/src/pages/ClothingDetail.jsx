import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../api";
import { isLoggedIn } from "../auth";
const PLACEHOLDER =
  "https://placehold.co/500x500/181818/00ff66?text=Clothing";
export default function ClothingDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [item, setItem] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const fetchItem = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/clothing/${id}`);
        setItem(res.data.data);
      } catch (error) {
        console.log(error);
        setItem(null);
      } finally {
        setLoading(false);
      }
    };
    fetchItem();
    setQuantity(1);
    setSize("");
    setColor("");
    window.scrollTo(0, 0);
  }, [id]);
  if (loading) {
    return (
      <div className="w-screen min-h-screen bg-[#111111] flex items-center justify-center text-[#8a8a8a]">
        Loading...
      </div>
    );
  }
  if (!item) {
    return (
      <div className="w-screen min-h-screen bg-[#111111] flex flex-col items-center justify-center gap-4 text-white">
        <span>Clothing item not found.</span>
        <button
          onClick={() => navigate("/clothing")}
          className="h-10 px-6 rounded-lg bg-[#00ff66] text-black text-xs font-semibold"
        >
          BACK TO CLOTHING
        </button>
      </div>
    );
  }
  const variants = item.clothingVariants || [];
  const hasVariants = variants.length > 0;
  const sizes = [...new Set(variants.map((v) => v.size))];
  const hasColors = variants.some((v) => v.color);
  // Colors offered for the chosen size (all colors when no size picked yet).
  const colorOptions = [
    ...new Set(
      variants
        .filter((v) => v.color && (!size || v.size === size))
        .map((v) => v.color),
    ),
  ];
  const selected = hasVariants
    ? variants.find(
        (v) =>
          v.size === size &&
          (!hasColors || !v.color || v.color === color),
      ) || null
    : null;
  const requiresSize = hasVariants && !size;
  const requiresColor =
    hasVariants && hasColors && colorOptions.length > 0 && !color;
  const price = selected ? selected.price : item.clothingPrice;
  const stock = selected ? selected.stockQty : item.clothingStockQty;
  const outOfStock =
    item.clothingStatus === "unavailable" ||
    (!hasVariants && item.clothingStockQty <= 0) ||
    (hasVariants && variants.every((v) => v.stockQty <= 0));
  const disabled =
    outOfStock || requiresSize || requiresColor || (selected && stock <= 0);
  const selectSize = (s) => {
    const next = size === s ? "" : s;
    setSize(next);
    setQuantity(1);
    // Drop the picked color if it isn't offered in the new size.
    if (next && color) {
      const stillValid = variants.some(
        (v) => v.size === next && v.color === color,
      );
      if (!stillValid) setColor("");
    }
  };
  const addToCart = async () => {
    if (!isLoggedIn()) {
      alert("Please log in to add items to your cart.");
      return navigate("/login");
    }
    try {
      await api.post("/cart/add", {
        itemType: "clothing",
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
        itemType: "clothing",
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
            src={item.clothingImage || PLACEHOLDER}
            alt={item.clothingName}
            onError={(e) => {
              e.currentTarget.src = PLACEHOLDER;
            }}
            className="w-full h-full object-contain"
          />
          <span className="absolute top-4 left-4 bg-[#00ff66] text-black text-xs font-bold px-3 py-1 rounded-full">
            MERCH
          </span>
        </div>
        <div className="w-full md:w-[55%] flex flex-col gap-y-5">
          <span className="text-xs text-[#00ff66] uppercase tracking-widest">
            {item.clothingCategory || "Clothing"}
          </span>
          <h1 className="text-4xl font-bold text-white">{item.clothingName}</h1>
          <span className="text-3xl font-bold text-[#00ff66]">Rs. {price}</span>
          <p className="text-sm text-[#8a8a8a] leading-relaxed">
            {item.clothingDescription}
          </p>
          {hasVariants && (
            <div className="flex flex-col gap-y-2">
              <span className="text-xs text-[#8a8a8a]">SIZE</span>
              <div className="flex flex-wrap gap-2">
                {sizes.map((s) => {
                  const sizeVariants = variants.filter((v) => v.size === s);
                  const soldOut = sizeVariants.every((v) => v.stockQty <= 0);
                  const active = size === s;
                  return (
                    <button
                      key={s}
                      disabled={soldOut}
                      onClick={() => selectSize(s)}
                      className={`h-10 px-4 rounded-lg border text-xs font-semibold cursor-pointer duration-200 disabled:opacity-40 disabled:cursor-not-allowed ${
                        active
                          ? "bg-[#00ff66] text-black border-[#00ff66]"
                          : "border-[#2e2e2e] text-white hover:border-[#00ff66]"
                      }`}
                    >
                      {s}
                      {soldOut && (
                        <span className="ml-2 text-[10px] opacity-70">
                          SOLD OUT
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {hasVariants && hasColors && colorOptions.length > 0 && (
            <div className="flex flex-col gap-y-2">
              <span className="text-xs text-[#8a8a8a]">COLOR</span>
              <div className="flex flex-wrap gap-2">
                {colorOptions.map((c) => {
                  const colorVariants = variants.filter(
                    (v) => v.color === c && (!size || v.size === size),
                  );
                  const soldOut = colorVariants.every((v) => v.stockQty <= 0);
                  const active = color === c;
                  return (
                    <button
                      key={c}
                      disabled={soldOut}
                      onClick={() => setColor(active ? "" : c)}
                      className={`h-10 px-4 rounded-lg border text-xs font-semibold cursor-pointer duration-200 disabled:opacity-40 disabled:cursor-not-allowed ${
                        active
                          ? "bg-[#00ff66] text-black border-[#00ff66]"
                          : "border-[#2e2e2e] text-white hover:border-[#00ff66]"
                      }`}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <span
            className={`text-xs font-semibold ${
              outOfStock ? "text-red-500" : "text-[#00ff66]"
            }`}
          >
            {outOfStock
              ? "OUT OF STOCK"
              : selected
                ? `IN STOCK (${stock} available)`
                : requiresSize
                  ? "SELECT A SIZE"
                  : requiresColor
                    ? "SELECT A COLOR"
                    : `IN STOCK (${item.clothingStockQty} available)`}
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
