import React, { useState } from "react";
import api from "../api";
import { MdWorkspacePremium } from "react-icons/md";
import { IoIosStar } from "react-icons/io";
import { PiStickerFill } from "react-icons/pi";
import { useNavigate, Link } from "react-router-dom";
import LeftImage from "../assets/images/signup-left.png";

export default function Signup() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    phoneNumber: "",
    password: "",
    confirmPassword: "",
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      return alert("Passwords do not match.");
    }
    try {
      setLoading(true);
      const response = await api.post("/register", {
        username: formData.username,
        email: formData.email,
        phoneNumber: formData.phoneNumber,
        password: formData.password,
      });
      alert(response.data.message);
      setFormData({
        username: "",
        email: "",
        phoneNumber: "",
        password: "",
        confirmPassword: "",
      });
      navigate("/login");
    } catch (error) {
      alert(error.response?.data?.message || "Registration failed.");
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
        <span className="text-xl text-white font-bold mb-7">SDICKERS</span>
        <span className="text-6xl text-white font-extrabold mb-2">
          BECOME A
          <br />
          COLLECTOR
        </span>
        <span className="text-xs text-[#8a8a8a]">
          Get access to Premium Drops, Exclusive Merch and Members-Only Pricing.
        </span>
        <div className="flex flex-col mt-10 gap-y-3">
          <div className="flex text-xs font-semibold text-white items-center gap-x-2">
            <MdWorkspacePremium className="text-[#00ff66] text-2xl" />
            <span>PREMIUM DROPS</span>
          </div>
          <div className="flex text-xs font-semibold text-white items-center gap-x-2">
            <PiStickerFill className="text-[#00ff66] text-2xl" />
            <span>EXCLUSIVE MERCH</span>
          </div>
          <div className="flex text-xs font-semibold text-white items-center gap-x-2">
            <IoIosStar className="text-[#00ff66] text-2xl" />
            <span>MEMBER ONLY PRICING</span>
          </div>
        </div>
      </div>

      <div className="min-h-screen w-full md:w-[50%] bg-[#111111] flex items-center justify-center px-6 py-12">
        <form onSubmit={handleSignup} className="flex flex-col gap-y-5 w-full max-w-md">
          <div className="flex flex-col">
            <span className="text-3xl text-white font-semibold">
              JOIN SDICKERS
            </span>
            <span className="text-[10px] text-[#8a8a8a]">
              CREATE YOUR PROFILE TO START YOUR COLLECTION
            </span>
          </div>

          <div className="flex flex-col gap-y-4">
            <div className="flex flex-col gap-y-2">
              <span className="text-[10px] text-[#8a8a8a]">USERNAME</span>
              <input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleChange}
                placeholder="collector123"
                required
                className="border border-[#8a8a8a] rounded-[10px] h-12 bg-[#181818] placeholder-[#515151] text-white px-4 text-sm w-full"
              />
            </div>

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
              <span className="text-[10px] text-[#8a8a8a]">PHONE NUMBER</span>
              <input
                type="text"
                name="phoneNumber"
                value={formData.phoneNumber}
                onChange={handleChange}
                placeholder="98XXXXXXXX"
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

            <div className="flex flex-col gap-y-2">
              <span className="text-[10px] text-[#8a8a8a]">CONFIRM PASSWORD</span>
              <input
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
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
            {loading ? "SIGNING UP..." : "SIGN UP"}
          </button>

          <span className="text-[#8a8a8a] text-[10px] self-center">
            ALREADY A COLLECTOR?{" "}
            <Link to="/login" className="text-[#00ff66] cursor-pointer">LOG IN</Link>
          </span>
          <span className="text-[#8a8a8a] text-[10px] self-center">
            © 2026 SDICKERS, Stick Culture
          </span>
        </form>
      </div>
    </div>
  );
}
