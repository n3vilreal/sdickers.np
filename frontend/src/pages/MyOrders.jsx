import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import { TYPE_META, typePlaceholder } from "../cart";
const statusColor = {
  Pending: "text-yellow-400",
  Confirmed: "text-blue-400",
  Packed: "text-purple-400",
  Shipped: "text-orange-400",
  Delivered: "text-[#00ff66]",
  Cancelled: "text-red-500",
};
const orderCode = (order) =>
  `#${String(order._id).padStart(6, "0").slice(-6).toUpperCase()}`;
export default function MyOrders() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    (async () => {
      try {
        const res = await api.get("/myorders");
        setOrders(res.data.data);
      } catch (error) {
        console.log(error);
      } finally {
        setLoading(false);
      }
    })();
  }, []);
  if (loading) {
    return (
      <div className="w-screen min-h-screen bg-[#111111] flex items-center justify-center text-[#8a8a8a]">
        Loading...
      </div>
    );
  }
  return (
    <div className="w-screen min-h-screen bg-[#111111] py-12 px-6 md:px-24">
      <h1 className="text-3xl font-bold text-white mb-8">MY ORDERS</h1>
      {orders.length === 0 ? (
        <div className="flex flex-col items-start gap-4">
          <span className="text-[#8a8a8a] text-sm">
            You haven't placed any orders yet.
          </span>
          <button
            onClick={() => navigate("/marketplace")}
            className="h-10 px-6 rounded-lg bg-[#00ff66] text-black text-xs font-semibold cursor-pointer"
          >
            BROWSE THE SHOP
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {orders.map((order) => (
            <div
              key={order._id}
              className="bg-[#181818] border border-[#2e2e2e] rounded-2xl p-5"
            >
              <div className="flex justify-between items-center flex-wrap gap-2">
                <span className="text-xs text-[#8a8a8a]">
                  {orderCode(order)} ·{" "}
                  {new Date(order.createdAt).toLocaleDateString()}
                </span>
                <span
                  className={`text-xs font-semibold ${
                    statusColor[order.orderStatus] || "text-white"
                  }`}
                >
                  {order.orderStatus}
                </span>
              </div>
              <div className="mt-3 flex flex-col gap-2">
                {order.items.map((item, idx) => {
                  const meta = TYPE_META[item.itemType] || {};
                  const placeholder = typePlaceholder(item.itemType);
                  return (
                    <div
                      key={idx}
                      className="flex items-center gap-3 text-sm text-[#8a8a8a]"
                    >
                      <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center p-1 flex-shrink-0">
                        <img
                          src={item.image || placeholder}
                          alt={item.name}
                          onError={(e) => {
                            e.currentTarget.src = placeholder;
                          }}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <span className="flex-1 min-w-0">
                        <span className="text-white font-semibold truncate block">
                          {item.name}
                          {meta.badge === "PACK" && (
                            <span className="bg-[#00ff66] text-black text-[9px] font-bold px-2 py-0.5 rounded-full ml-2">
                              PACK
                            </span>
                          )}
                          {meta.badge === "POSTER" && (
                            <span className="bg-[#00ff66] text-black text-[9px] font-bold px-2 py-0.5 rounded-full ml-2">
                              POSTER
                            </span>
                          )}
                          {meta.badge === "MERCH" && (
                            <span className="bg-[#00ff66] text-black text-[9px] font-bold px-2 py-0.5 rounded-full ml-2">
                              MERCH
                            </span>
                          )}
                        </span>
                        <span className="text-[10px] uppercase">
                          {item.variantLabel || meta.label} · x {item.quantity}
                        </span>
                      </span>
                      <span className="text-white flex-shrink-0">
                        Rs. {item.price * item.quantity}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="flex justify-between border-t border-[#2e2e2e] mt-3 pt-3">
                <span className="text-xs text-[#8a8a8a]">
                  {order.paymentMethod}
                </span>
                <span className="text-[#00ff66] font-bold">
                  Rs. {order.totalAmount}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
