import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import api from "../api";
import { isLoggedIn } from "../auth";
import ProductCard from "../cards/ProductCard";

export default function Clothing() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [category, setCategory] = useState(searchParams.get("category") || "all");
  const [sort, setSort] = useState(searchParams.get("sort") || "");
  const [search, setSearch] = useState(searchParams.get("search") || "");

  const fetchClothing = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/clothing");
      setItems(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load clothing");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClothing();
  }, []);

  useEffect(() => {
    const nextCategory = searchParams.get("category") || "all";
    const nextSort = searchParams.get("sort") || "";
    const nextSearch = searchParams.get("search") || "";
    setCategory((prev) => (prev === nextCategory ? prev : nextCategory));
    setSort((prev) => (prev === nextSort ? prev : nextSort));
    setSearch((prev) => (prev === nextSearch ? prev : nextSearch));
  }, [searchParams]);

  useEffect(() => {
    const next = {};
    if (category && category !== "all") next.category = category;
    if (sort) next.sort = sort;
    if (search.trim()) next.search = search.trim();
    const current = searchParams.toString();
    const target = new URLSearchParams(next).toString();
    if (current !== target) setSearchParams(next, { replace: true });
  }, [category, sort, search, searchParams, setSearchParams]);

  const categories = [
    "all",
    ...new Set(items.map((c) => c.clothingCategory).filter(Boolean)),
  ];

  const visible = items
    .filter((c) => {
      if (c.clothingStatus === "unavailable") return false;
      if (category !== "all" && c.clothingCategory !== category) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${c.clothingName || ""} ${c.clothingCategory || ""} ${c.clothingDescription || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      const priceA = Number(a.clothingPrice) || 0;
      const priceB = Number(b.clothingPrice) || 0;
      if (sort === "priceAsc") return priceA - priceB;
      if (sort === "priceDesc") return priceB - priceA;
      if (sort === "latest") return new Date(b.createdAt) - new Date(a.createdAt);
      return 0;
    });

  const addToCart = async (id) => {
    if (!isLoggedIn()) {
      alert("Please log in to add items to your cart.");
      return navigate("/login");
    }
    try {
      await api.post("/cart/add", {
        itemType: "clothing",
        itemId: id,
        quantity: 1,
      });
      alert("Added to cart!");
    } catch (error) {
      alert(error.response?.data?.message || "Could not add to cart");
    }
  };

  if (loading) {
    return (
      <div className="w-screen min-h-screen bg-[#111111] flex items-center justify-center text-[#8a8a8a]">
        Loading...
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-screen min-h-screen bg-[#111111] flex flex-col items-center justify-center gap-4">
        <span className="text-red-500 text-sm">{error}</span>
        <button
          onClick={fetchClothing}
          className="h-10 px-6 rounded-lg bg-[#00ff66] text-black text-xs font-semibold cursor-pointer"
        >
          RETRY
        </button>
      </div>
    );
  }

  return (
    <div className="w-screen min-h-screen bg-[#111111] pt-6 pb-12 md:pt-12 px-4 md:px-0">
      <div className="flex flex-col md:flex-row w-full h-full">
        {/* Mobile: horizontal category chips */}
        <div className="md:hidden mb-4 overflow-x-auto -mx-4 px-4">
          <div className="flex gap-x-3 w-max pb-1">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`whitespace-nowrap h-9 px-4 rounded-full border text-xs font-semibold capitalize cursor-pointer ${
                  category === c
                    ? "bg-[#00ff66] text-black border-transparent"
                    : "border-[#2e2e2e] text-[#8a8a8a]"
                }`}
              >
                {c === "all" ? "All" : c}
              </button>
            ))}
          </div>
        </div>

        {/* Desktop: sidebar */}
        <div className="hidden md:flex w-[15%] flex-col items-center gap-y-14">
          <div className="flex flex-col text-xs text-[#8a8a8a] gap-y-4 w-[60%]">
            <span className="font-semibold text-[#00ff66]">CATEGORIES</span>
            {categories.map((c) => (
              <span
                key={c}
                onClick={() => setCategory(c)}
                className={`capitalize cursor-pointer hover:text-white ${
                  category === c ? "text-[#00ff66] font-semibold" : ""
                }`}
              >
                {c === "all" ? "All" : c}
              </span>
            ))}
          </div>
        </div>

        <div className="flex flex-col w-full md:w-[85%] px-0 md:px-16">
          <div className="flex flex-col sm:flex-row justify-between w-full items-start sm:items-center gap-4">
            <div className="flex flex-col">
              <span className="text-xl sm:text-2xl text-white font-semibold">
                CLOTHING
              </span>
              <span className="text-xs text-[#515151]">
                Showing {visible.length} item{visible.length === 1 ? "" : "s"}
                {search.trim() ? ` for "${search.trim()}"` : ""}
                {category !== "all" ? ` in ${category}` : ""}
              </span>
            </div>
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search clothing..."
                className="text-white text-xs font-semibold px-4 h-10 rounded-xl border border-[#2e2e2e] bg-[#181818] outline-none focus:border-[#00ff66] w-full sm:w-56"
              />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="text-white text-xs font-semibold p-2 sm:p-3 rounded-xl border border-[#2e2e2e] bg-[#181818] cursor-pointer flex-shrink-0"
              >
                <option value="">FEATURED</option>
                <option value="latest">LATEST</option>
                <option value="priceAsc">PRICE: LOW TO HIGH</option>
                <option value="priceDesc">PRICE: HIGH TO LOW</option>
              </select>
            </div>
          </div>

          {visible.length === 0 ? (
            <div className="flex flex-col items-start gap-4 mt-10">
              <span className="text-[#8a8a8a] text-sm">
                {search.trim() || category !== "all"
                  ? `No clothing found${search.trim() ? ` for "${search.trim()}"` : ""}${category !== "all" ? ` in "${category}"` : ""}.`
                  : "No clothing available yet. Check back soon!"}
              </span>
              {(category !== "all" || search.trim()) && (
                <button
                  onClick={() => { setCategory("all"); setSearch(""); }}
                  className="h-10 px-6 rounded-lg bg-[#00ff66] text-black text-xs font-semibold cursor-pointer"
                >
                  VIEW ALL CLOTHING
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 sm:gap-8 lg:gap-10 mt-6">
              {visible.map((c) => {
                const variants = c.clothingVariants || [];
                const outOfStock =
                  c.clothingStockQty <= 0 &&
                  variants.every((v) => v.stockQty <= 0);
                const sizes = [...new Set(variants.map((v) => v.size))];
                return (
                  <ProductCard
                    key={c._id || c.id}
                    id={c._id || c.id}
                    image={c.clothingImage}
                    name={c.clothingName || "Untitled"}
                    subLabel={c.clothingCategory || "Clothing"}
                    price={c.clothingPrice ?? 0}
                    badge="MERCH"
                    outOfStock={outOfStock}
                    detailPath={`/clothing/${c._id || c.id}`}
                    variantNote={
                      sizes.length
                        ? `Sizes: ${sizes.join(" · ")}`
                        : ""
                    }
                    onAddToCart={outOfStock || variants.length ? undefined : addToCart}
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
