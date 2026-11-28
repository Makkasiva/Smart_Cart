const Activity = require('../models/Activity');
const Product = require('../models/Product');
const Category = require('../models/Category');

const weights = {
  view: 1,
  like: 3,
  purchase: 5,
};

const getUserPreferenceMap = async (userId) => {
  const activities = await Activity.find({ userId }).lean();
  const categoryScores = {};

  activities.forEach(({ category, activityType }) => {
    if (!category) return;
    categoryScores[category] = (categoryScores[category] || 0) + (weights[activityType] || 0);
  });

  return categoryScores;
};

const getTrendingProducts = async (userId, limit = 8) => {
  const products = await Product.find({ stock: { $gt: 0 } })
    .populate('category', 'name')
    .sort({ rating: -1, createdAt: -1 })
    .limit(limit)
    .lean();

  return products.map((product) => ({
    ...product,
    categoryName: product.category?.name || 'Uncategorized',
    reason: 'Trending product picked from top-rated inventory.',
  }));
};

const getRecommendationsForUser = async (userId) => {
  const purchasedProductIds = await Activity.find({
    userId,
    activityType: 'purchase',
  })
    .distinct('productId');

  const preferenceMap = await getUserPreferenceMap(userId);
  const preferredCategories = Object.entries(preferenceMap)
    .sort((a, b) => b[1] - a[1])
    .map(([category]) => category);

  if (!preferredCategories.length) {
    return getTrendingProducts(userId);
  }

  const products = await Product.find({
    stock: { $gt: 0 },
    _id: { $nin: purchasedProductIds },
  })
    .populate('category', 'name')
    .lean();

  const scoredProducts = products
    .map((product) => {
      const categoryName = product.category?.name;
      let score = 0;
      let reason = 'Popular in categories you explore.';

      if (categoryName && preferenceMap[categoryName]) {
        score += preferenceMap[categoryName];
        reason = `Matches your preference for ${categoryName}.`;
      }

      return {
        ...product,
        categoryName,
        score,
        reason,
      };
    })
    .filter((product) => product.score > 0)
    .sort((a, b) => b.score - a.score || b.rating - a.rating)
    .slice(0, 12);

  if (scoredProducts.length) {
    return scoredProducts.map(({ _id, name, description, price, category, categoryName, rating, image, stock, reason, score }) => ({
      _id,
      name,
      description,
      price,
      category,
      categoryName,
      rating,
      image,
      stock,
      reason,
      score,
    }));
  }

  return getTrendingProducts(userId);
};

module.exports = {
  weights,
  getRecommendationsForUser,
  getTrendingProducts,
};
