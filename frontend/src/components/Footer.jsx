import React from 'react'
import { Link } from 'react-router-dom'
import { FaInstagram } from "react-icons/fa"
import { FaTiktok } from "react-icons/fa"

export default function Footer() {
  const linkClass = "hover:text-[#00ff66] duration-300 cursor-pointer";
  return (
    <div className='w-screen flex flex-col justify-center items-center bg-black py-6 gap-y-6'>
        <div className='w-full sm:w-[70%] grid grid-cols-2 sm:grid-cols-4 gap-8 sm:gap-6 px-6 sm:px-0 justify-items-center sm:justify-items-start'>
            <div className='flex flex-col w-full sm:w-[300px] gap-y-3 col-span-2 sm:col-span-1 items-center sm:items-start text-center sm:text-left'>
                <span className='text-2xl font-bold text-white'>SDICKERS</span>
                <span className='text-xs text-[#8a8a8a]'>Premium Sticker drops for collectors who appreciates the Art of Adhesion. Stick Everywhere, Conform Nowhere.</span>
            </div>
            <div className='flex flex-col gap-y-3 items-center sm:items-start'>
                <span className='text-white font-semibold text-xs'>SHOP</span>
                <span className='flex flex-col text-[#8a8a8a] text-xs gap-y-3'>
                    <Link to="/marketplace?sort=latest" className={linkClass}>New Drops</Link>
                    <Link to="/packs" className={linkClass}>Packs</Link>
                    <Link to="/marketplace" className={linkClass}>Best Sellers</Link>
                    <a href="mailto:sdickers@gmail.com?subject=Gift%20Card%20Inquiry" className={linkClass}>Gift Cards</a>
                </span>
            </div>
            <div className='flex flex-col gap-y-3 items-center sm:items-start'>
                <span className='text-white font-semibold text-xs'>COMPANY</span>
                <span className='flex flex-col text-[#8a8a8a] text-xs gap-y-3'>
                    <Link to="/" className={linkClass}>About Us</Link>
                    <a href="mailto:sdickers@gmail.com?subject=Careers" className={linkClass}>Careers</a>
                    <a href="https://www.instagram.com/sdickers.np/" target="_blank" rel="noreferrer" className={linkClass}>Press Kit</a>
                    <a href="mailto:sdickers@gmail.com" className={linkClass}>Contact</a>
                </span>
            </div>
            <div className='flex flex-col gap-y-3 items-center sm:items-start'>
                <span className='text-white font-semibold text-xs'>HELP</span>
                <span className='flex flex-col text-[#8a8a8a] text-xs gap-y-3'>
                    <a href="mailto:sdickers@gmail.com?subject=Shipping%20%26%20Returns" className={linkClass}>Shipping & Returns</a>
                    <a href="mailto:sdickers@gmail.com?subject=FAQ" className={linkClass}>FAQ</a>
                    <a href="mailto:sdickers@gmail.com?subject=Privacy%20Policy" className={linkClass}>Privacy Policy</a>
                    <a href="mailto:sdickers@gmail.com?subject=Terms%20of%20Service" className={linkClass}>Terms of Service</a>
                </span>
            </div>
        </div>
        <hr className='h-[2px] bg-[#8a8a8a] w-full sm:w-[70%]'/>
        <div className='w-full sm:w-[70%] flex flex-col sm:flex-row justify-center sm:justify-between items-center gap-y-4 text-xs px-6 sm:px-0'>
            <span className='text-[#8a8a8a]'>Kathmandu, Nepal</span>
            <div className='flex gap-x-4'>
                <a
                  href="https://www.instagram.com/sdickers.np/"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Instagram"
                  className='h-[30px] w-[30px] border border-[#8a8a8a] rounded-full flex justify-center items-center text-white text-[15px] hover:border-[#00ff66] hover:text-[#00ff66] duration-300'
                >
                    <FaInstagram/>
                </a>
                <a
                  href="https://www.tiktok.com/@sdickers.np"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="TikTok"
                  className='h-[30px] w-[30px] border border-[#8a8a8a] rounded-full flex justify-center items-center text-white text-[15px] hover:border-[#00ff66] hover:text-[#00ff66] duration-300'
                >
                    <FaTiktok/>
                </a>
            </div>
            <span className='text-[#8a8a8a]'>© 2026 SDICKERS, Stick Culture</span>
        </div>
    </div>
  )
}
