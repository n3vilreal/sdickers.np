import React, { useState } from "react";
import api from "../api";
import { setAuth } from "../auth";
import LeftImage from "../assets/images/login-left.jpeg";
import { useNavigate, Link } from "react-router-dom";

export default function Login() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const response = await api.post("/login", formData);
      setAuth(response.data.token, response.data.user);
      if (response.data.user?.role === "admin") {
        navigate("/admin");
      } else {
        navigate("/");
      }
    } catch (error) {
      alert(error.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-screen min-h-screen flex flex-col md:flex-row bg-black">
      <div
        className="hidden md:flex min-h-screen w-[50%] flex-col justify-center p-28 bg-cover bg-center"
        style={{ backgroundImage: `url(${LeftImage})` }}
      >
        <span className="text-xl text-white font-bold">SDICKERS</span>
        <span className="text-6xl text-white font-extrabold">
          THE COLLECTOR <br /> PORTAL
        </span>
        <span className="text-xs text-[#8a8a8a] mt-2">
          Access your vault, track your orders, and get ready for the next drop.
        </span>
      </div>
      <div className="min-h-screen w-full md:w-[50%] bg-[#111111] flex flex-col items-center justify-center px-6 py-12">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md flex flex-col justify-center gap-y-8"
        >
          <div className="flex flex-col">
            <span className="text-2xl text-white font-bold">WELCOME BACK</span>
            <span className="text-[10px] text-[#8a8a8a]">
              ENTER YOUR CREDENTIALS TO ENTER THE VAULT
            </span>
          </div>

          <div className="flex flex-col gap-y-5">
            <div className="flex flex-col gap-y-2">
              <span className="text-[10px] text-[#8a8a8a]">EMAIL ADDRESS</span>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="example@email.com"
                required
                className="border border-[#8a8a8a] rounded-[10px] h-12 bg-[#181818] placeholder-[#515151] text-white px-4 text-sm w-full"
              />
            </div>

            <div className="flex flex-col gap-y-2">
              <span className="text-[10px] text-[#8a8a8a]">PASSWORD</span>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="••••••••"
                required
                className="border border-[#8a8a8a] rounded-[10px] h-12 bg-[#181818] placeholder-[#515151] text-white px-4 text-sm w-full"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="rounded-[10px] w-full h-12 bg-[#00ff66] text-black font-bold cursor-pointer hover:bg-[#00cc52] transition disabled:opacity-60"
          >
            {loading ? "LOGGING IN..." : "LOG IN"}
          </button>

          <span className="text-[#8a8a8a] text-[10px] self-center">
            NEW TO THE CREW?{" "}
            <Link to="/signup" className="text-[#00ff66] cursor-pointer">SIGN UP</Link>
          </span>
        </form>
        <span className="text-[#8a8a8a] text-[10px] mt-8">
          © 2026 SDICKERS, Stick Culture
        </span>
      </div>
    </div>
  );
}
