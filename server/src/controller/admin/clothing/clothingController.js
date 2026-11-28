const Clothing = require("../../../model/clothingModel");

const shapeVariant = (v) => ({
  _id: v.id,
  id: v.id,
  size: v.size,
  color: v.color,
  price: Number(v.price),
  stockQty: v.stock_qty,
});

const shapeClothing = (c, variants) => ({
  _id: c.id,
  id: c.id,
  clothingName: c.clothing_name,
  clothingDescription: c.clothing_description,
  clothingImage: c.clothing_image,
  clothingPrice: Number(c.clothing_price),
  clothingStockQty: c.clothing_stock_qty,
  clothingCategory: c.clothing_category,
  clothingStatus: c.clothing_status,
  clothingVariants: variants ? variants.map(shapeVariant) : undefined,
  createdAt: c.created_at,
  updatedAt: c.updated_at,
});

const attachVariants = async (items) => {
  if (!items.length) return [];
  const rows = await Promise.all(items.map((c) => Clothing.findVariants(c.id)));
  return items.map((c, i) => shapeClothing(c, rows[i]));
};

const normaliseVariants = (variants) =>
  (variants || []).map((v) => ({
    size: String(v.size).trim(),
    color: String(v.color).trim(),
    price: Number(v.price),
    stockQty: Number(v.stockQty),
  }));

exports.getAllClothing = async (req, res) => {
  try {
    const { search, category, minPrice, maxPrice, sort } = req.query;
    const filter = {};
    if (search) filter.clothing_name = search;
    if (category) filter.clothing_category = category;
    if (minPrice || maxPrice) {
      filter.clothing_price = {};
      if (minPrice) filter.clothing_price.$gte = Number(minPrice);
      if (maxPrice) filter.clothing_price.$lte = Number(maxPrice);
    }
    const sortOption = {};
    if (sort === "latest") sortOption.created_at = "desc";
    if (sort === "priceAsc") sortOption.clothing_price = "asc";
    if (sort === "priceDesc") sortOption.clothing_price = "desc";
    const rows = await Clothing.all(filter, sortOption);
    const data = await attachVariants(rows);
    res.status(200).json({ message: "Clothing fetched successfully", total: data.length, data });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getSingleClothing = async (req, res) => {
  try {
    const item = await Clothing.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Clothing item not found" });
    const [shaped] = await attachVariants([item]);
    res.status(200).json({ data: shaped });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createClothing = async (req, res) => {
  try {
    const {
      clothingName,
      clothingDescription,
      clothingPrice,
      clothingStockQty,
      clothingCategory,
      clothingStatus,
      clothingImage,
      variants,
    } = req.body;
    if (
      !clothingName ||
      !clothingDescription ||
      clothingPrice === undefined ||
      clothingPrice === "" ||
      !clothingCategory
    ) {
      return res
        .status(400)
        .json({ message: "Please provide clothing name, description, price and category" });
    }
    const item = await Clothing.createClothing(
      {
        clothing_name: clothingName,
        clothing_description: clothingDescription,
        clothing_price: clothingPrice,
        clothing_stock_qty: clothingStockQty ?? 0,
        clothing_category: clothingCategory,
        clothing_status: clothingStatus || "available",
        clothing_image: clothingImage || "",
      },
      normaliseVariants(variants)
    );
    const [shaped] = await attachVariants([item]);
    res.status(201).json({ message: "Clothing item created successfully", data: shaped });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateClothing = async (req, res) => {
  try {
    const existing = await Clothing.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: "Clothing item not found" });
    const body = req.body || {};
    const patch = {};
    if (body.clothingName !== undefined) patch.clothing_name = body.clothingName;
    if (body.clothingDescription !== undefined) patch.clothing_description = body.clothingDescription;
    if (body.clothingPrice !== undefined) patch.clothing_price = body.clothingPrice;
    if (body.clothingStockQty !== undefined) patch.clothing_stock_qty = body.clothingStockQty;
    if (body.clothingCategory !== undefined) patch.clothing_category = body.clothingCategory;
    if (body.clothingStatus !== undefined) patch.clothing_status = body.clothingStatus;
    if (body.clothingImage !== undefined) patch.clothing_image = body.clothingImage;
    const variants = body.variants !== undefined ? normaliseVariants(body.variants) : undefined;
    const updated = await Clothing.updateClothing(req.params.id, patch, variants);
    const [shaped] = await attachVariants([updated]);
    res.status(200).json({ message: "Clothing item updated successfully", data: shaped });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteClothing = async (req, res) => {
  try {
    const deleted = await Clothing.removeClothing(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Clothing item not found" });
    res.status(200).json({ message: "Clothing item deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
