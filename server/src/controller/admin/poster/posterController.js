const Poster = require("../../../model/posterModel");

const shapeVariant = (v) => ({
  _id: v.id,
  id: v.id,
  size: v.size,
  price: Number(v.price),
  stockQty: v.stock_qty,
});

const shapePoster = (p, variants) => ({
  _id: p.id,
  id: p.id,
  posterName: p.poster_name,
  posterDescription: p.poster_description,
  posterImage: p.poster_image,
  posterPrice: Number(p.poster_price),
  posterStockQty: p.poster_stock_qty,
  posterStatus: p.poster_status,
  posterMaterial: p.poster_material,
  posterVariants: variants ? variants.map(shapeVariant) : undefined,
  createdAt: p.created_at,
  updatedAt: p.updated_at,
});

const attachVariants = async (posters) => {
  if (!posters.length) return [];
  const images = await Promise.all(posters.map((p) => Poster.findVariants(p.id)));
  return posters.map((p, i) => shapePoster(p, images[i]));
};

const normaliseVariants = (variants) =>
  (variants || []).map((v) => ({
    size: String(v.size).trim(),
    price: Number(v.price),
    stockQty: Number(v.stockQty),
  }));

exports.getAllPosters = async (req, res) => {
  try {
    const { search, material, minPrice, maxPrice, sort } = req.query;
    const filter = {};
    if (search) filter.poster_name = search;
    if (material) filter.poster_material = material;
    if (minPrice || maxPrice) {
      filter.poster_price = {};
      if (minPrice) filter.poster_price.$gte = Number(minPrice);
      if (maxPrice) filter.poster_price.$lte = Number(maxPrice);
    }
    const sortOption = {};
    if (sort === "latest") sortOption.created_at = "desc";
    if (sort === "priceAsc") sortOption.poster_price = "asc";
    if (sort === "priceDesc") sortOption.poster_price = "desc";
    const rows = await Poster.all(filter, sortOption);
    const data = await attachVariants(rows);
    res.status(200).json({ message: "Posters fetched successfully", total: data.length, data });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getSinglePoster = async (req, res) => {
  try {
    const poster = await Poster.findById(req.params.id);
    if (!poster) return res.status(404).json({ message: "Poster not found" });
    const [shaped] = await attachVariants([poster]);
    res.status(200).json({ data: shaped });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createPoster = async (req, res) => {
  try {
    const {
      posterName,
      posterDescription,
      posterPrice,
      posterStockQty,
      posterStatus,
      posterMaterial,
      posterImage,
      variants,
    } = req.body;
    if (!posterName || !posterDescription || posterPrice === undefined || posterPrice === "") {
      return res.status(400).json({ message: "Please provide poster name, description and price" });
    }
    const poster = await Poster.createPoster(
      {
        poster_name: posterName,
        poster_description: posterDescription,
        poster_price: posterPrice,
        poster_stock_qty: posterStockQty ?? 0,
        poster_status: posterStatus || "available",
        poster_material: posterMaterial || "",
        poster_image: posterImage || "",
      },
      normaliseVariants(variants)
    );
    const [shaped] = await attachVariants([poster]);
    res.status(201).json({ message: "Poster created successfully", data: shaped });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updatePoster = async (req, res) => {
  try {
    const existing = await Poster.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: "Poster not found" });
    const body = req.body || {};
    const patch = {};
    if (body.posterName !== undefined) patch.poster_name = body.posterName;
    if (body.posterDescription !== undefined) patch.poster_description = body.posterDescription;
    if (body.posterPrice !== undefined) patch.poster_price = body.posterPrice;
    if (body.posterStockQty !== undefined) patch.poster_stock_qty = body.posterStockQty;
    if (body.posterStatus !== undefined) patch.poster_status = body.posterStatus;
    if (body.posterMaterial !== undefined) patch.poster_material = body.posterMaterial;
    if (body.posterImage !== undefined) patch.poster_image = body.posterImage;
    const variants = body.variants !== undefined ? normaliseVariants(body.variants) : undefined;
    const updated = await Poster.updatePoster(req.params.id, patch, variants);
    const [shaped] = await attachVariants([updated]);
    res.status(200).json({ message: "Poster updated successfully", data: shaped });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deletePoster = async (req, res) => {
  try {
    const deleted = await Poster.removePoster(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Poster not found" });
    res.status(200).json({ message: "Poster deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
