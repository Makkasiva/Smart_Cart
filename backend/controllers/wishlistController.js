const Wishlist = require('../models/Wishlist');

const getWishlist = async (req, res) => {
  try {
    let wishlist = await Wishlist.findOne({ userId: req.user._id }).populate('products');
    if (!wishlist) {
      wishlist = await Wishlist.create({ userId: req.user._id, products: [] });
    }

    return res.json(wishlist);
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Unable to fetch wishlist.' });
  }
};

const toggleWishlistItem = async (req, res) => {
  try {
    const { productId } = req.body;
    let wishlist = await Wishlist.findOne({ userId: req.user._id });

    if (!wishlist) {
      wishlist = await Wishlist.create({ userId: req.user._id, products: [] });
    }

    const itemExists = wishlist.products.some((id) => id.toString() === productId);
    if (itemExists) {
      wishlist.products = wishlist.products.filter((id) => id.toString() !== productId);
    } else {
      wishlist.products.push(productId);
    }

    await wishlist.save();
    await wishlist.populate('products');
    return res.json(wishlist);
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Unable to update wishlist.' });
  }
};

module.exports = {
  getWishlist,
  toggleWishlistItem,
};
