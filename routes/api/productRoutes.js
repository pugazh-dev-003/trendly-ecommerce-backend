const express = require("express");
const prisma = require("../../prismaClient");
const upload = require("../../middleware/upload");

const router = express.Router();

// GET /api/products - Get all products
router.get("/", async (req, res) => {
  try {
    const { category, sort, order = "asc", page = 1, limit = 10 } = req.query;

    // Build the filter
    const where = {};
    if (category) {
      where.category = category;
    }

    // Build the sort order
    const orderBy = {};
    if (sort) {
      orderBy[sort] = order === "desc" ? "desc" : "asc";
    } else {
      orderBy.id = "asc";
    }

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);

    const [products, totalCount] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy,
        skip,
        take,
      }),
      prisma.product.count({ where }),
    ]);

    res.json({
      success: true,
      data: products,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalCount / take),
        totalItems: totalCount,
        itemsPerPage: take,
      },
    });
  } catch (error) {
    console.error("Error fetching products:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch products",
      error: error.message,
    });
  }
});

// GET /api/products/:id - Get a single product by ID
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const product = await prisma.product.findUnique({
      where: { id: parseInt(id) },
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: `Product with id ${id} not found`,
      });
    }

    res.json({
      success: true,
      data: product,
    });
  } catch (error) {
    console.error("Error fetching product:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch product",
      error: error.message,
    });
  }
});

// POST /api/products - Create a new product (with image upload)
router.post("/", upload.single("image"), async (req, res) => {
  try {
    const { name, price, offerPrice, category, rating, numReviews } = req.body;

    // Validate required fields
    if (!name || price === undefined || !category) {
      return res.status(400).json({
        success: false,
        message:
          "Missing required fields: name, price, and category are required",
      });
    }

    // Build image URL from uploaded file or from body (URL string)
    let image = null;
    if (req.file) {
      // File was uploaded — build the public URL
      const baseUrl = `${req.protocol}://${req.get("host")}`;
      image = `${baseUrl}/uploads/${req.file.filename}`;
    } else if (req.body.image) {
      // Image URL was passed as a string in the body
      image = req.body.image;
    }

    const product = await prisma.product.create({
      data: {
        name,
        price: parseFloat(price),
        offerPrice: offerPrice ? parseFloat(offerPrice) : null,
        image,
        category,
        rating: rating ? parseFloat(rating) : 0,
        numReviews: numReviews ? parseInt(numReviews) : 0,
      },
    });

    res.status(201).json({
      success: true,
      message: "Product created successfully",
      data: product,
    });
  } catch (error) {
    console.error("Error creating product:", error);

    // Handle multer errors
    if (error.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        success: false,
        message: "Image file size exceeds the 5MB limit",
      });
    }

    res.status(500).json({
      success: false,
      message: "Failed to create product",
      error: error.message,
    });
  }
});

// PUT /api/products/:id - Update a product (with optional image upload)
router.put("/:id", upload.single("image"), async (req, res) => {
  try {
    const { id } = req.params;
    const { name, price, offerPrice, category, rating, numReviews } = req.body;

    // Build update data — only include fields that were sent
    const updateData = {};
    if (name) updateData.name = name;
    if (price !== undefined) updateData.price = parseFloat(price);
    if (offerPrice !== undefined)
      updateData.offerPrice = parseFloat(offerPrice);
    if (category) updateData.category = category;
    if (rating !== undefined) updateData.rating = parseFloat(rating);
    if (numReviews !== undefined) updateData.numReviews = parseInt(numReviews);

    // Handle image update
    if (req.file) {
      const baseUrl = `${req.protocol}://${req.get("host")}`;
      updateData.image = `${baseUrl}/uploads/${req.file.filename}`;
    } else if (req.body.image) {
      updateData.image = req.body.image;
    }

    const product = await prisma.product.update({
      where: { id: parseInt(id) },
      data: updateData,
    });

    res.json({
      success: true,
      message: "Product updated successfully",
      data: product,
    });
  } catch (error) {
    console.error("Error updating product:", error);
    if (error.code === "P2025") {
      return res.status(404).json({
        success: false,
        message: `Product with id ${req.params.id} not found`,
      });
    }
    res.status(500).json({
      success: false,
      message: "Failed to update product",
      error: error.message,
    });
  }
});

// DELETE /api/products/:id - Delete a product
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.product.delete({
      where: { id: parseInt(id) },
    });

    res.json({
      success: true,
      message: "Product deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting product:", error);
    if (error.code === "P2025") {
      return res.status(404).json({
        success: false,
        message: `Product with id ${req.params.id} not found`,
      });
    }
    res.status(500).json({
      success: false,
      message: "Failed to delete product",
      error: error.message,
    });
  }
});

module.exports = router;
