import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import api from "../api";
import { isLoggedIn } from "../auth";
import ProductCard from "../cards/ProductCard";

export default function Posters() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [posters, setPosters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [sort, setSort] = useState(searchParams.get("sort") || "");

  const fetchPosters = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/posters");
      setPosters(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load posters");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosters();
  }, []);

  useEffect(() => {
    const nextSearch = searchParams.get("search") || "";
    const nextSort = searchParams.get("sort") || "";
    setSearch((prev) => (prev === nextSearch ? prev : nextSearch));
    setSort((prev) => (prev === nextSort ? prev : nextSort));
  }, [searchParams]);

  useEffect(() => {
    const next = {};
    if (sort) next.sort = sort;
    if (search.trim()) next.search = search.trim();
    const current = searchParams.toString();
    const target = new URLSearchParams(next).toString();
    if (current !== target) setSearchParams(next, { replace: true });
  }, [sort, search, searchParams, setSearchParams]);

  const visible = posters
    .filter((p) => {
      if (p.posterStatus === "unavailable") return false;
      if (
        search &&
        !p.posterName?.toLowerCase().includes(search.trim().toLowerCase())
      )
        return false;
      return true;
    })
    .sort((a, b) => {
      const priceA = Number(a.posterPrice) || 0;
      const priceB = Number(b.posterPrice) || 0;
      if (sort === "priceAsc") return priceA - priceB;
      if (sort === "priceDesc") return priceB - priceA;
      if (sort === "latest")
        return new Date(b.createdAt) - new Date(a.createdAt);
      return 0;
    });

  const addToCart = async (id) => {
    if (!isLoggedIn()) {
      alert("Please log in to add items to your cart.");
      return navigate("/login");
    }
    try {
      await api.post("/cart/add", { itemType: "poster", itemId: id, quantity: 1 });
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
          onClick={fetchPosters}
          className="h-10 px-6 rounded-lg bg-[#00ff66] text-black text-xs font-semibold cursor-pointer"
        >
          RETRY
        </button>
      </div>
    );
  }

  return (
    <div className="w-screen min-h-screen bg-[#111111] pt-6 pb-12 md:pt-12 px-4 md:px-16">
      <div className="flex flex-col w-full">
        <div className="flex flex-row justify-between w-full items-center gap-x-4 flex-wrap gap-y-4 mb-8">
          <div className="flex flex-col">
            <span className="text-xl sm:text-2xl text-white font-semibold">
              POSTERS
            </span>
            <span className="text-xs text-[#515151]">
              Museum-grade prints — pick your size on the product page.
            </span>
          </div>
          <div className="flex items-center gap-3 flex-shrink-0">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search posters..."
              className="text-white text-xs font-semibold px-4 h-10 rounded-xl border border-[#2e2e2e] bg-[#181818] outline-none focus:border-[#00ff66] w-44 sm:w-56"
            />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="text-white text-xs font-semibold p-2 sm:p-3 rounded-xl border border-[#2e2e2e] bg-[#181818] cursor-pointer"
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
              {search
                ? `No posters matching "${search}".`
                : "No posters available yet. Check back soon!"}
            </span>
            {search && (
              <button
                onClick={() => setSearch("")}
                className="h-10 px-6 rounded-lg bg-[#00ff66] text-black text-xs font-semibold cursor-pointer"
              >
                VIEW ALL POSTERS
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 sm:gap-8 lg:gap-10">
            {visible.map((p) => {
              const variants = p.posterVariants || [];
              const outOfStock =
                p.posterStockQty <= 0 &&
                variants.every((v) => v.stockQty <= 0);
              return (
                <ProductCard
                  key={p._id || p.id}
                  id={p._id || p.id}
                  image={p.posterImage}
                  name={p.posterName || "Untitled Poster"}
                  subLabel={p.posterMaterial || "Poster"}
                  price={p.posterPrice ?? 0}
                  badge="POSTER"
                  outOfStock={outOfStock}
                  detailPath={`/poster/${p._id || p.id}`}
                  variantNote={
                    variants.length
                      ? `${variants.length} size${variants.length === 1 ? "" : "s"} available`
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
  );
}
