import React, { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import api from "../api";
import { getUser, isLoggedIn, isAdmin, logout } from "../auth";
import { FaSearch, FaShoppingCart, FaBars, FaTimes } from "react-icons/fa";
export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const searchContext = location.pathname.startsWith("/posters")
    ? { path: "/posters", label: "posters", placeholder: "Search posters by name, material..." }
    : location.pathname.startsWith("/clothing")
    ? { path: "/clothing", label: "clothing", placeholder: "Search clothing by name, category..." }
    : { path: "/marketplace", label: "stickers", placeholder: "Search stickers by name, category..." };

  useEffect(() => {
    setUser(isLoggedIn() ? getUser() : null);
    setMenuOpen(false);
    setSearchOpen(false);
  }, [location]);
  const handleLogout = async () => {
    try {
      await api.post("/logout");
    } catch {
      // Clear the local session even when the server is unreachable.
    }
    logout();
    setUser(null);
    setMenuOpen(false);
    navigate("/login");
  };
  const go = (path) => {
    setMenuOpen(false);
    setSearchOpen(false);
    navigate(path);
  };
  const submitSearch = (e) => {
    e?.preventDefault();
    const q = searchTerm.trim();
    setSearchOpen(false);
    setMenuOpen(false);
    navigate(q ? `${searchContext.path}?search=${encodeURIComponent(q)}` : searchContext.path);
  };
  return (
    <div className="min-h-12.5 w-screen bg-black text-white sticky top-0 z-50">
    <div className="h-12.5 flex justify-between items-center text-[11px] px-4 md:px-0">
      <div className="flex justify-between items-center gap-x-4">
        <div
          className="font-sans font-extrabold text-2xl cursor-pointer"
          onClick={() => go("/")}
        >
          SDICKERS
        </div>
        <ul className="hidden md:flex gap-x-11 text-[11px]">
          <li
            className="hover:text-[#00ff66] cursor-pointer duration-500"
            onClick={() => go("/marketplace")}
          >
            DROPS
          </li>
          <li
            className="hover:text-[#00ff66] cursor-pointer duration-500"
            onClick={() => go("/packs")}
          >
            PACKS
          </li>
          <li
            className="hover:text-[#00ff66] cursor-pointer duration-500"
            onClick={() => go("/posters")}
          >
            POSTERS
          </li>
          <li
            className="hover:text-[#00ff66] cursor-pointer duration-500"
            onClick={() => go("/clothing")}
          >
            CLOTHING
          </li>
          <li
            className="hover:text-[#00ff66] cursor-pointer duration-500"
            onClick={() => go("/marketplace")}
          >
            BEST SELLERS
          </li>
          {isLoggedIn() && (
            <li
              className="hover:text-[#00ff66] cursor-pointer duration-500"
              onClick={() => go("/orders")}
            >
              MY ORDERS
            </li>
          )}
        </ul>
      </div>
      <div className="flex items-center text-2xl text-white gap-x-4 md:mx-10 md:gap-x-4">
        {isAdmin() && (
          <button
            onClick={() => go("/admin")}
            className="hidden sm:block h-[30px] px-4 bg-[#00ff66] text-xs text-black font-semibold rounded-full hover:bg-black hover:text-[#00ff66] hover:outline hover:outline-[#00ff66] duration-300 cursor-pointer"
          >
            ADMIN
          </button>
        )}
        {!user ? (
          <>
            <button
              onClick={() => go("/login")}
              className="hidden sm:block w-[90px] h-[30px] bg-white text-xs text-black font-semibold rounded-full hover:bg-black hover:text-[#00ff66] hover:outline hover:outline-[#00ff66] duration-300 cursor-pointer"
            >
              LOG IN
            </button>
            <button
              onClick={() => go("/signup")}
              className="hidden sm:block w-[90px] h-[30px] bg-[#00ff66] text-xs text-black font-semibold rounded-full hover:bg-black hover:text-[#00ff66] hover:outline hover:outline-[#00ff66] duration-300 cursor-pointer"
            >
              SIGN UP
            </button>
          </>
        ) : (
          <button
            onClick={handleLogout}
            className="hidden sm:block w-[100px] h-[30px] bg-red-600 text-xs text-white font-semibold rounded-full hover:bg-black hover:text-red-500 hover:outline hover:outline-red-500 duration-300 cursor-pointer"
          >
            LOG OUT
          </button>
        )}
        <button
          className="cursor-pointer hover:text-[#00ff66] flex items-center"
          onClick={() => {
            setSearchOpen((v) => !v);
            setMenuOpen(false);
          }}
          aria-label="Search"
          title="Search stickers"
          type="button"
        >
          <FaSearch />
        </button>
        <FaShoppingCart
          className="cursor-pointer hover:text-[#00ff66]"
          onClick={() => go(isLoggedIn() ? "/cart" : "/login")}
          title="Cart"
        />
        <button
          className="md:hidden text-2xl cursor-pointer hover:text-[#00ff66]"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Menu"
        >
          {menuOpen ? <FaTimes /> : <FaBars />}
        </button>
      </div>
    </div>
    {searchOpen && (
      <div className="bg-black border-t border-[#2e2e2e] px-4 md:px-10 py-3">
        <form onSubmit={submitSearch} className="flex items-center gap-3 max-w-3xl mx-auto">
          <input
            autoFocus
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={searchContext.placeholder}
            className="flex-1 h-10 px-4 rounded-lg border border-[#2e2e2e] bg-[#111111] text-white text-sm placeholder-[#515151] outline-none focus:border-[#00ff66]"
          />
          <button
            type="submit"
            className="h-10 px-5 rounded-lg bg-[#00ff66] text-black text-xs font-semibold cursor-pointer hover:bg-white duration-300"
          >
            SEARCH {searchContext.label.toUpperCase()}
          </button>
        </form>
      </div>
    )}
    {menuOpen && (
      <div className="md:hidden bg-black border-t border-[#2e2e2e] px-6 py-4 flex flex-col gap-y-4 text-sm">
        <span className="hover:text-[#00ff66] cursor-pointer duration-500" onClick={() => go("/marketplace")}>DROPS</span>
        <span className="hover:text-[#00ff66] cursor-pointer duration-500" onClick={() => go("/packs")}>PACKS</span>
        <span className="hover:text-[#00ff66] cursor-pointer duration-500" onClick={() => go("/posters")}>POSTERS</span>
        <span className="hover:text-[#00ff66] cursor-pointer duration-500" onClick={() => go("/clothing")}>CLOTHING</span>
        <span className="hover:text-[#00ff66] cursor-pointer duration-500" onClick={() => go("/marketplace")}>BEST SELLERS</span>
        {isLoggedIn() && (
          <span className="hover:text-[#00ff66] cursor-pointer duration-500" onClick={() => go("/orders")}>MY ORDERS</span>
        )}
        {isAdmin() && (
          <span
            className="text-[#00ff66] font-semibold cursor-pointer"
            onClick={() => go("/admin")}
          >
            ADMIN PANEL
          </span>
        )}
        {!user ? (
          <div className="flex gap-x-3 pt-2">
            <button
              onClick={() => go("/login")}
              className="flex-1 h-10 bg-white text-xs text-black font-semibold rounded-full cursor-pointer"
            >
              LOG IN
            </button>
            <button
              onClick={() => go("/signup")}
              className="flex-1 h-10 bg-[#00ff66] text-xs text-black font-semibold rounded-full cursor-pointer"
            >
              SIGN UP
            </button>
          </div>
        ) : (
          <button
            onClick={handleLogout}
            className="w-full h-10 bg-red-600 text-xs text-white font-semibold rounded-full cursor-pointer"
          >
            LOG OUT
          </button>
        )}
      </div>
    )}
    </div>
  );
}
