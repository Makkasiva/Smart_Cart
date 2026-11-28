const mongoose = require('mongoose');
const dotenv = require('dotenv');
const connectDB = require('../config/db');
const User = require('../models/User');
const Category = require('../models/Category');
const Product = require('../models/Product');

dotenv.config();

const productSeeds = [
  {
    name: 'Aero Wireless Headphones',
    description: 'Noise-canceling wireless headphones with deep bass and 30-hour battery life.',
    price: 149.99,
    image: 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=800&q=80',
    stock: 18,
    rating: 4.8,
    featured: true,
    trending: true,
  },
  {
    name: 'Urban Travel Backpack',
    description: 'Water-resistant backpack with smart compartments and laptop sleeve.',
    price: 89.99,
    image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80',
    stock: 12,
    rating: 4.6,
    featured: true,
    trending: true,
  },
  {
    name: 'Luma Smart Lamp',
    description: 'Ambient smart lamp with color control and voice-ready automation.',
    price: 64.5,
    image: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=800&q=80',
    stock: 25,
    rating: 4.4,
    featured: true,
  },
  {
    name: 'Glow Skin Serum',
    description: 'Daily vitamin serum designed to hydrate skin and support a healthy glow.',
    price: 39.0,
    image: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=800&q=80',
    stock: 42,
    rating: 4.7,
    featured: true,
  },
  {
    name: 'TrailFlex Running Shoes',
    description: 'Responsive training shoes built for all-day comfort and light trail runs.',
    price: 119.0,
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80',
    stock: 22,
    rating: 4.8,
    featured: true,
  },
  {
    name: 'Pixel Mini Camera',
    description: 'Pocket-friendly camera with vibrant image quality and quick sharing tools.',
    price: 199.99,
    image: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80',
    stock: 9,
    rating: 4.5,
  },
  {
    name: 'Cozy Knit Throw',
    description: 'Soft textured throw blanket for lounge spaces and layered home comfort.',
    price: 54.0,
    image: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=800&q=80',
    stock: 20,
    rating: 4.3,
  },
  {
    name: 'Daily Ritual Set',
    description: 'Cleanse, tone, and hydrate with a wellness-first beauty starter set.',
    price: 44.5,
    image: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=800&q=80',
    stock: 17,
    rating: 4.6,
  },
];

const categorySeeds = [
  { name: 'Electronics', description: 'Smart devices, audio, and gadgets.' },
  { name: 'Fashion', description: 'Trendy clothing and accessories.' },
  { name: 'Home', description: 'Furniture and home essentials.' },
  { name: 'Beauty', description: 'Skincare, fragrance, and wellness.' },
  { name: 'Sports', description: 'Fitness and outdoor gear.' },
];

const seedSmartCartData = async () => {
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@smartcart.local').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123';

  const existingAdmin = await User.findOne({ email: adminEmail });
  if (!existingAdmin) {
    await User.create({
      name: 'SmartCart Admin',
      email: adminEmail,
      password: adminPassword,
      role: 'admin',
    });
  }

  const categoryCount = await Category.countDocuments();
  if (categoryCount === 0) {
    const categories = await Category.insertMany(categorySeeds);
    const categoryMap = Object.fromEntries(categories.map((category) => [category.name, category._id]));

    const productDocuments = productSeeds.map((product) => ({
      ...product,
      category: categoryMap[product.categoryName] || categoryMap.Electronics,
    }));

    await Product.insertMany(productDocuments);
    return { seededProducts: productDocuments.length, seededCategories: categories.length, adminEmail };
  }

  const productCount = await Product.countDocuments();
  if (productCount === 0) {
    const categories = await Category.find({});
    const categoryMap = Object.fromEntries(categories.map((category) => [category.name, category._id]));

    const productDocuments = productSeeds.map((product) => ({
      ...product,
      category: categoryMap[product.categoryName] || categoryMap.Electronics,
    }));

    await Product.insertMany(productDocuments);
    return { seededProducts: productDocuments.length, seededCategories: categories.length, adminEmail };
  }

  return { seededProducts: productCount, seededCategories: categoryCount, adminEmail };
};

const seedData = async () => {
  try {
    await connectDB();
    const result = await seedSmartCartData();
    console.log(`Seed check complete: ${result.seededProducts} products, ${result.seededCategories} categories, admin ${result.adminEmail}`);
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exit(1);
  }
};

if (require.main === module) {
  seedData();
}

module.exports = { seedSmartCartData };
