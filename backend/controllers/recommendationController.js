const { getRecommendationsForUser, getTrendingProducts } = require('../services/recommendationService');

const getRecommendations = async (req, res) => {
  try {
    const userId = req.user?._id || req.params.userId;
    const recommendations = await getRecommendationsForUser(userId);
    return res.json(recommendations);
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Unable to fetch recommendations.' });
  }
};

const getTrending = async (req, res) => {
  try {
    const products = await getTrendingProducts(req.user?._id);
    return res.json(products);
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Unable to fetch trending products.' });
  }
};

module.exports = {
  getRecommendations,
  getTrending,
};
