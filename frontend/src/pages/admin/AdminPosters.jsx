import React, { useEffect, useState } from "react";
import api from "../../api";
import { uploadProductImage } from "../../supabase";
const EMPTY = {
  posterName: "",
  posterDescription: "",
  posterPrice: "",
  posterStockQty: "",
  posterStatus: "available",
  posterMaterial: "",
  posterImage: "",
};
export default function AdminPosters() {
  const [posters, setPosters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [variants, setVariants] = useState([]);
  const [saving, setSaving] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const fetchPosters = async () => {
    setLoading(true);
    try {
      const res = await api.get("/posters");
      setPosters(res.data.data);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchPosters();
  }, []);
  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY);
    setVariants([]);
    setImageFile(null);
    setImagePreview("");
    setShowForm(true);
  };
  const openEdit = (poster) => {
    setEditingId(poster._id);
    setForm({
      posterName: poster.posterName || "",
      posterDescription: poster.posterDescription || "",
      posterPrice: poster.posterPrice ?? "",
      posterStockQty: poster.posterStockQty ?? "",
      posterStatus: poster.posterStatus || "available",
      posterMaterial: poster.posterMaterial || "",
      posterImage: poster.posterImage || "",
    });
    setVariants(
      (poster.posterVariants || []).map((v) => ({
        size: v.size,
        price: v.price,
        stockQty: v.stockQty,
      })),
    );
    setImageFile(null);
    setImagePreview(poster.posterImage || "");
    setShowForm(true);
  };
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };
  const addVariant = () => {
    setVariants((prev) => [...prev, { size: "", price: "", stockQty: 0 }]);
  };
  const updateVariant = (index, field, value) => {
    setVariants((prev) =>
      prev.map((v, i) => (i === index ? { ...v, [field]: value } : v)),
    );
  };
  const removeVariant = (index) => {
    setVariants((prev) => prev.filter((_, i) => i !== index));
  };
  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };
  const save = async (e) => {
    e.preventDefault();
    const cleanVariants = variants.filter((v) => v.size.trim());
    for (const v of cleanVariants) {
      if (v.price === "" || Number(v.price) < 0) {
        return alert(`Enter a valid price for size "${v.size}".`);
      }
    }
    const sizes = cleanVariants.map((v) => v.size.trim().toLowerCase());
    if (new Set(sizes).size !== sizes.length) {
      return alert("Each size can only appear once.");
    }
    setSaving(true);
    try {
      let imageUrl = form.posterImage;
      if (imageFile) {
        imageUrl = await uploadProductImage(imageFile);
      }
      const payload = {
        ...form,
        posterImage: imageUrl,
        posterPrice: Number(form.posterPrice),
        posterStockQty: Number(form.posterStockQty),
        variants: cleanVariants.map((v) => ({
          size: v.size.trim(),
          price: Number(v.price),
          stockQty: Number(v.stockQty) || 0,
        })),
      };
      if (editingId) {
        await api.patch(`/poster/${editingId}`, payload);
      } else {
        await api.post("/poster", payload);
      }
      setShowForm(false);
      fetchPosters();
    } catch (error) {
      alert(error.response?.data?.message || "Could not save poster");
    } finally {
      setSaving(false);
    }
  };
  const remove = async (id) => {
    if (!confirm("Delete this poster?")) return;
    try {
      await api.delete(`/poster/${id}`);
      fetchPosters();
    } catch (error) {
      alert(error.response?.data?.message || "Could not delete poster");
    }
  };
  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-white">Posters</h1>
        <button
          onClick={openCreate}
          className="h-10 px-5 rounded-lg bg-[#00ff66] text-black text-xs font-semibold hover:bg-white cursor-pointer"
        >
          + ADD POSTER
        </button>
      </div>
      {loading ? (
        <div className="text-[#8a8a8a] text-sm">Loading...</div>
      ) : (
        <div className="bg-[#181818] border border-[#2e2e2e] rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[750px]">
            <thead className="text-[#8a8a8a] text-xs uppercase border-b border-[#2e2e2e]">
              <tr>
                <th className="p-4">Image</th>
                <th className="p-4">Name</th>
                <th className="p-4">Material</th>
                <th className="p-4">Sizes</th>
                <th className="p-4">Price</th>
                <th className="p-4">Stock</th>
                <th className="p-4">Status</th>
                <th className="p-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {posters.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-6 text-[#8a8a8a]">
                    No posters yet.
                  </td>
                </tr>
              ) : (
                posters.map((p) => (
                  <tr key={p._id} className="border-b border-[#2e2e2e]">
                    <td className="p-4">
                      <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center p-1">
                        <img
                          src={
                            p.posterImage ||
                            "https://placehold.co/48x48/181818/00ff66?text=Po"
                          }
                          alt={p.posterName}
                          onError={(e) => {
                            e.currentTarget.src =
                              "https://placehold.co/48x48/181818/00ff66?text=Po";
                          }}
                          className="w-full h-full object-contain"
                        />
                      </div>
                    </td>
                    <td className="p-4 text-white">{p.posterName}</td>
                    <td className="p-4 text-[#8a8a8a]">
                      {p.posterMaterial || "—"}
                    </td>
                    <td className="p-4 text-[#8a8a8a]">
                      {p.posterVariants?.length
                        ? p.posterVariants.map((v) => v.size).join(", ")
                        : "—"}
                    </td>
                    <td className="p-4 text-[#00ff66]">Rs. {p.posterPrice}</td>
                    <td className="p-4 text-[#8a8a8a]">{p.posterStockQty}</td>
                    <td className="p-4 text-[#8a8a8a]">{p.posterStatus}</td>
                    <td className="p-4">
                      <div className="flex gap-3">
                        <button
                          onClick={() => openEdit(p)}
                          className="text-[#00ff66] text-xs font-semibold hover:underline cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => remove(p._id)}
                          className="text-red-500 text-xs font-semibold hover:underline cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
      {showForm && (
        <div
          className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4"
          onClick={() => setShowForm(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={save}
            className="bg-[#181818] border border-[#2e2e2e] rounded-2xl p-8 w-full max-w-lg max-h-[90vh] overflow-y-auto flex flex-col gap-4"
          >
            <h2 className="text-xl font-bold text-white">
              {editingId ? "Edit Poster" : "Add Poster"}
            </h2>
            <Input
              label="Poster Name"
              name="posterName"
              value={form.posterName}
              onChange={handleChange}
              required
            />
            <div className="flex flex-col gap-2">
              <span className="text-[10px] text-[#8a8a8a] uppercase">
                Description
              </span>
              <textarea
                name="posterDescription"
                value={form.posterDescription}
                onChange={handleChange}
                required
                rows={3}
                className="border border-[#2e2e2e] rounded-lg bg-[#111111] text-white px-4 py-2 text-sm outline-none focus:border-[#00ff66]"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Price (Rs.)"
                name="posterPrice"
                type="number"
                value={form.posterPrice}
                onChange={handleChange}
                required
              />
              <Input
                label="Stock Qty"
                name="posterStockQty"
                type="number"
                value={form.posterStockQty}
                onChange={handleChange}
                required
              />
            </div>
            <Input
              label="Material"
              name="posterMaterial"
              value={form.posterMaterial}
              onChange={handleChange}
              placeholder="e.g. Matte 300gsm"
            />
            <div className="flex flex-col gap-2">
              <span className="text-[10px] text-[#8a8a8a] uppercase">
                Poster Image
              </span>
              <div className="flex items-center gap-4">
                <div className="w-24 h-24 bg-white rounded-xl flex items-center justify-center p-2 flex-shrink-0 border border-[#2e2e2e]">
                  {imagePreview ? (
                    <img
                      src={imagePreview}
                      alt="preview"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <span className="text-[#8a8a8a] text-xs">No image</span>
                  )}
                </div>
                <div className="flex flex-col gap-2 flex-1">
                  <label
                    htmlFor="poster-image-upload"
                    className="h-11 px-4 rounded-lg border border-[#2e2e2e] text-[#00ff66] text-xs font-semibold hover:border-[#00ff66] cursor-pointer flex items-center justify-center"
                  >
                    CHOOSE IMAGE FROM PC
                  </label>
                  <input
                    id="poster-image-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                  {imageFile && (
                    <span className="text-[10px] text-[#8a8a8a] truncate">
                      {imageFile.name}
                    </span>
                  )}
                  {form.posterImage && !imageFile && (
                    <button
                      type="button"
                      onClick={() => {
                        setForm({ ...form, posterImage: "" });
                        setImagePreview("");
                      }}
                      className="text-red-500 text-xs font-semibold hover:underline cursor-pointer text-left w-fit"
                    >
                      Remove current image
                    </button>
                  )}
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-[#8a8a8a] uppercase">
                  Sizes & pricing ({variants.length})
                </span>
                <button
                  type="button"
                  onClick={addVariant}
                  className="text-[#00ff66] text-xs font-semibold hover:underline cursor-pointer"
                >
                  + ADD SIZE
                </button>
              </div>
              {variants.length === 0 ? (
                <span className="text-[10px] text-[#515151]">
                  No sizes — the poster sells as a single item at its base
                  price.
                </span>
              ) : (
                <div className="flex flex-col gap-2">
                  {variants.map((v, i) => (
                    <div
                      key={i}
                      className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2 items-center"
                    >
                      <input
                        value={v.size}
                        onChange={(e) =>
                          updateVariant(i, "size", e.target.value)
                        }
                        placeholder="Size (A4)"
                        className="border border-[#2e2e2e] rounded-lg h-10 bg-[#111111] text-white px-3 text-xs outline-none focus:border-[#00ff66]"
                      />
                      <input
                        value={v.price}
                        onChange={(e) =>
                          updateVariant(i, "price", e.target.value)
                        }
                        type="number"
                        min="0"
                        placeholder="Price"
                        className="border border-[#2e2e2e] rounded-lg h-10 bg-[#111111] text-white px-3 text-xs outline-none focus:border-[#00ff66]"
                      />
                      <input
                        value={v.stockQty}
                        onChange={(e) =>
                          updateVariant(i, "stockQty", e.target.value)
                        }
                        type="number"
                        min="0"
                        placeholder="Stock"
                        className="border border-[#2e2e2e] rounded-lg h-10 bg-[#111111] text-white px-3 text-xs outline-none focus:border-[#00ff66]"
                      />
                      <button
                        type="button"
                        onClick={() => removeVariant(i)}
                        className="text-red-500 text-xs font-semibold hover:underline cursor-pointer px-1"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-[10px] text-[#8a8a8a] uppercase">
                Status
              </span>
              <select
                name="posterStatus"
                value={form.posterStatus}
                onChange={handleChange}
                className="border border-[#2e2e2e] rounded-lg bg-[#111111] text-white px-4 h-11 text-sm outline-none focus:border-[#00ff66]"
              >
                <option value="available">available</option>
                <option value="unavailable">unavailable</option>
              </select>
            </div>
            <div className="flex gap-3 mt-2">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 h-11 rounded-lg bg-[#00ff66] text-black text-xs font-semibold hover:bg-white cursor-pointer disabled:opacity-50"
              >
                {saving ? "SAVING..." : "SAVE"}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="flex-1 h-11 rounded-lg border border-[#2e2e2e] text-[#8a8a8a] text-xs font-semibold hover:text-white cursor-pointer"
              >
                CANCEL
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
function Input({ label, ...props }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[10px] text-[#8a8a8a] uppercase">{label}</span>
      <input
        {...props}
        className="border border-[#2e2e2e] rounded-lg h-11 bg-[#111111] text-white px-4 text-sm outline-none focus:border-[#00ff66]"
      />
    </div>
  );
}
