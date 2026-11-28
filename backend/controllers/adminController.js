const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');

const getDashboardStats = async (req, res) => {
  try {
    const [userCount, productCount, orderCount, revenue] = await Promise.all([
      User.countDocuments(),
      Product.countDocuments(),
      Order.countDocuments(),
      Order.aggregate([
        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
      ]),
    ]);

    return res.json({
      userCount,
      productCount,
      orderCount,
      revenue: revenue[0]?.total || 0,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Unable to load admin dashboard.' });
  }
};

module.exports = {
  getDashboardStats,
};
