const Cart = require('../models/Cart');
const Product = require('../models/Product');

const getCart = async (req, res) => {
  try {
    let cart = await Cart.findOne({ userId: req.user._id }).lean();

    if (!cart) {
      cart = { userId: req.user._id, items: [] };
    }

    return res.json(cart);
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Unable to fetch cart.' });
  }
};

const addToCart = async (req, res) => {
  try {
    const { productId, quantity = 1 } = req.body;
    if (!productId) {
      return res.status(400).json({ message: 'Product ID is required.' });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    if (product.stock < Number(quantity)) {
      return res.status(400).json({ message: 'Requested quantity exceeds available stock.' });
    }

    let cart = await Cart.findOne({ userId: req.user._id });
    if (!cart) {
      cart = new Cart({ userId: req.user._id, items: [] });
    }

    const existingItem = cart.items.find((item) => item.productId.toString() === productId);
    if (existingItem) {
      existingItem.quantity += Number(quantity);
      if (existingItem.quantity > product.stock) {
        return res.status(400).json({ message: 'Cart quantity exceeds stock available.' });
      }
    } else {
      cart.items.push({
        productId,
        name: product.name,
        image: product.image,
        price: product.price,
        quantity: Number(quantity),
      });
    }

    await cart.save();
    return res.status(201).json(cart);
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Unable to add product to cart.' });
  }
};

const updateCartItem = async (req, res) => {
  try {
    const { productId, quantity } = req.body;
    const cart = await Cart.findOne({ userId: req.user._id });

    if (!cart) {
      return res.status(404).json({ message: 'Cart not found.' });
    }

    const item = cart.items.find((entry) => entry.productId.toString() === productId);
    if (!item) {
      return res.status(404).json({ message: 'Product not found in cart.' });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product no longer exists.' });
    }

    const nextQuantity = Number(quantity);
    if (nextQuantity <= 0) {
      cart.items = cart.items.filter((entry) => entry.productId.toString() !== productId);
    } else {
      if (nextQuantity > product.stock) {
        return res.status(400).json({ message: 'Requested quantity exceeds stock available.' });
      }
      item.quantity = nextQuantity;
    }

    await cart.save();
    return res.json(cart);
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Unable to update cart item.' });
  }
};

const removeCartItem = async (req, res) => {
  try {
    const cart = await Cart.findOne({ userId: req.user._id });
    if (!cart) {
      return res.status(404).json({ message: 'Cart not found.' });
    }

    cart.items = cart.items.filter((entry) => entry.productId.toString() !== req.params.productId);
    await cart.save();
    return res.json(cart);
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Unable to remove item from cart.' });
  }
};

const clearCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({ userId: req.user._id });
    if (!cart) {
      return res.json({ userId: req.user._id, items: [] });
    }

    cart.items = [];
    await cart.save();
    return res.json(cart);
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Unable to clear cart.' });
  }
};

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
};
