import React, { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { getUser, logout } from "../../auth";
import { FaBars, FaTimes } from "react-icons/fa";
const links = [
  { to: "/admin", label: "Dashboard", end: true },
  { to: "/admin/products", label: "Products" },
  { to: "/admin/packs", label: "Packs" },
  { to: "/admin/posters", label: "Posters" },
  { to: "/admin/clothing", label: "Clothing" },
  { to: "/admin/users", label: "Users" },
  { to: "/admin/orders", label: "Orders" },
  { to: "/admin/payments", label: "Payments" },
];
export default function AdminLayout() {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const user = getUser();
  const handleLogout = () => {
    logout();
    navigate("/login");
  };
  const SidebarContent = (
    <>
      <div>
        <div
          className="text-2xl font-extrabold text-white mb-1 cursor-pointer"
          onClick={() => navigate("/")}
        >
          SDICKERS
        </div>
        <div className="text-[10px] text-[#00ff66] tracking-widest mb-10">
          ADMIN CMS
        </div>
        <nav className="flex flex-col gap-2">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `px-4 py-3 rounded-lg text-sm font-semibold duration-200 ${
                  isActive
                    ? "bg-[#00ff66] text-black"
                    : "text-[#8a8a8a] hover:text-white hover:bg-[#181818]"
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
      </div>
      <div className="flex flex-col gap-3">
        <div className="text-xs text-[#8a8a8a]">
          {user?.userName}
          <div className="text-[10px] text-[#515151]">{user?.userEmail}</div>
        </div>
        <button
          onClick={() => navigate("/")}
          className="text-xs text-[#8a8a8a] hover:text-[#00ff66] text-left cursor-pointer"
        >
          View store →
        </button>
        <button
          onClick={handleLogout}
          className="h-9 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 cursor-pointer"
        >
          LOG OUT
        </button>
      </div>
    </>
  );
  return (
    <div className="flex min-h-screen w-screen bg-[#111111]">
      <aside className="hidden lg:flex w-64 bg-black flex-col justify-between py-8 px-6 sticky top-0 h-screen">
        {SidebarContent}
      </aside>
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="absolute inset-0 bg-black/70"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-64 bg-black flex flex-col justify-between py-8 px-6 h-full">
            <button
              className="absolute top-4 right-4 text-white text-xl cursor-pointer"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close menu"
            >
              <FaTimes />
            </button>
            {SidebarContent}
          </aside>
        </div>
      )}
      <main className="flex-1 min-w-0 p-4 sm:p-10 overflow-x-auto">
        <button
          className="lg:hidden mb-4 text-white text-2xl cursor-pointer"
          onClick={() => setSidebarOpen(true)}
          aria-label="Open menu"
        >
          <FaBars />
        </button>
        <Outlet />
      </main>
    </div>
  );
}
