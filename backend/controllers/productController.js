const Product = require('../models/Product');
const Category = require('../models/Category');
const cacheService = require('../services/cacheService');

const productProjection = {
  __v: 0,
};

const getCategoryName = (category) => (typeof category === 'object' && category !== null ? category.name : category);

const getProducts = async (req, res) => {
  try {
    const { category, search, sort = 'featured', page = 1, limit = 12 } = req.query;
    const cacheKey = `products:${JSON.stringify({ category: category || 'all', search: search || '', sort, page, limit })}`;
    const cachedProducts = cacheService.get(cacheKey);

    if (cachedProducts) {
      return res.json(cachedProducts);
    }

    const query = { stock: { $gt: 0 } };

    if (category && category !== 'all') {
      const categoryRecord = await Category.findOne({ name: new RegExp(`^${category}$`, 'i') });
      if (categoryRecord) {
        query.category = categoryRecord._id;
      }
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const sortMap = {
      featured: { featured: -1, rating: -1 },
      newest: { createdAt: -1 },
      priceLow: { price: 1 },
      priceHigh: { price: -1 },
      rating: { rating: -1 },
    };

    const products = await Product.find(query, productProjection)
      .populate('category', 'name')
      .sort(sortMap[sort] || sortMap.featured)
      .skip((Number(page) - 1) * Number(limit))
      .limit(Number(limit));

    const total = await Product.countDocuments(query);
    const payload = {
      products: products.map((product) => ({
        ...product.toObject(),
        categoryName: getCategoryName(product.category),
      })),
      page: Number(page),
      totalPages: Math.max(1, Math.ceil(total / Number(limit))),
      total,
    };

    cacheService.set(cacheKey, payload, 60 * 1000);
    return res.json(payload);
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Unable to fetch products.' });
  }
};

const getFeaturedProducts = async (req, res) => {
  try {
    const key = 'products:featured';
    const cached = cacheService.get(key);
    if (cached) {
      return res.json(cached);
    }

    const products = await Product.find({ stock: { $gt: 0 }, featured: true })
      .populate('category', 'name')
      .sort({ rating: -1, createdAt: -1 })
      .limit(6)
      .lean();

    const payload = products.map((product) => ({
      ...product,
      categoryName: getCategoryName(product.category),
    }));

    cacheService.set(key, payload, 60 * 1000);
    return res.json(payload);
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Unable to load featured products.' });
  }
};

const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).populate('category', 'name');
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    return res.json({
      ...product.toObject(),
      categoryName: getCategoryName(product.category),
    });
  } catch (error) {
    return res.status(404).json({ message: 'Product not found.' });
  }
};

const createProduct = async (req, res) => {
  try {
    const { name, description, price, category, image, stock, rating } = req.body;

    if (!name || !description || !price || !category || !image) {
      return res.status(400).json({ message: 'Please provide all product details.' });
    }

    const categoryRecord = await Category.findOne({ name: new RegExp(`^${category}$`, 'i') });
    if (!categoryRecord) {
      return res.status(400).json({ message: 'Category does not exist. Please create it first.' });
    }

    const product = await Product.create({
      name,
      description,
      price,
      category: categoryRecord._id,
      image,
      stock: stock || 0,
      rating: rating || 4.5,
      featured: false,
      trending: false,
      popular: false,
    });

    cacheService.invalidatePrefix('products:');
    return res.status(201).json(product);
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Unable to create product.' });
  }
};

const updateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    const { category, ...otherFields } = req.body;
    if (category) {
      const categoryRecord = await Category.findOne({ name: new RegExp(`^${category}$`, 'i') });
      if (!categoryRecord) {
        return res.status(400).json({ message: 'Category does not exist.' });
      }
      product.category = categoryRecord._id;
    }

    Object.assign(product, otherFields);
    const saved = await product.save();
    cacheService.invalidatePrefix('products:');
    return res.json(saved);
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Unable to update product.' });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    cacheService.invalidatePrefix('products:');
    return res.json({ message: 'Product deleted successfully.' });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Unable to delete product.' });
  }
};

module.exports = {
  getProducts,
  getFeaturedProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
