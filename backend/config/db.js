const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const User = require('../models/User');
const Category = require('../models/Category');
const Product = require('../models/Product');

let memoryServer;

const categorySeeds = [
  { name: 'Electronics', description: 'Smart devices, audio, and gadgets.' },
  { name: 'Fashion', description: 'Trendy clothing and accessories.' },
  { name: 'Home', description: 'Furniture and home essentials.' },
  { name: 'Beauty', description: 'Skincare, fragrance, and wellness.' },
  { name: 'Sports', description: 'Fitness and outdoor gear.' },
];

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
    categoryName: 'Electronics',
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
    categoryName: 'Fashion',
  },
  {
    name: 'Luma Smart Lamp',
    description: 'Ambient smart lamp with color control and voice-ready automation.',
    price: 64.5,
    image: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=800&q=80',
    stock: 25,
    rating: 4.4,
    featured: true,
    categoryName: 'Home',
  },
  {
    name: 'Glow Skin Serum',
    description: 'Daily vitamin serum designed to hydrate skin and support a healthy glow.',
    price: 39.0,
    image: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=800&q=80',
    stock: 42,
    rating: 4.7,
    featured: true,
    categoryName: 'Beauty',
  },
  {
    name: 'TrailFlex Running Shoes',
    description: 'Responsive training shoes built for all-day comfort and light trail runs.',
    price: 119.0,
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80',
    stock: 22,
    rating: 4.8,
    featured: true,
    categoryName: 'Sports',
  },
  {
    name: 'Pixel Mini Camera',
    description: 'Pocket-friendly camera with vibrant image quality and quick sharing tools.',
    price: 199.99,
    image: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80',
    stock: 9,
    rating: 4.5,
    categoryName: 'Electronics',
  },
  {
    name: 'Cozy Knit Throw',
    description: 'Soft textured throw blanket for lounge spaces and layered home comfort.',
    price: 54.0,
    image: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=800&q=80',
    stock: 20,
    rating: 4.3,
    categoryName: 'Home',
  },
  {
    name: 'Daily Ritual Set',
    description: 'Cleanse, tone, and hydrate with a wellness-first beauty starter set.',
    price: 44.5,
    image: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=800&q=80',
    stock: 17,
    rating: 4.6,
    categoryName: 'Beauty',
  },
  {
    name: 'Sonic Mini Bluetooth Speaker',
    description: 'Compact portable speaker with rich sound, USB-C charging, and splash resistance.',
    price: 59.99,
    image: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=800&q=80',
    stock: 31,
    rating: 4.6,
    trending: true,
    categoryName: 'Electronics',
  },
  {
    name: 'StudioPro 27-inch Monitor',
    description: 'A crisp QHD display with a slim bezel for work, streaming, and creative projects.',
    price: 279.99,
    image: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=800&q=80',
    stock: 14,
    rating: 4.7,
    categoryName: 'Electronics',
  },
  {
    name: 'Everyday Linen Shirt',
    description: 'A breathable relaxed-fit shirt made for easy layering and everyday wear.',
    price: 49.5,
    image: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=80',
    stock: 28,
    rating: 4.5,
    categoryName: 'Fashion',
  },
  {
    name: 'Weekend Duffel Bag',
    description: 'A lightweight overnight bag with a roomy main compartment and shoe pocket.',
    price: 74.95,
    image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80',
    stock: 19,
    rating: 4.6,
    categoryName: 'Fashion',
  },
  {
    name: 'Minimalist Desk Organizer',
    description: 'Keep everyday desk essentials close with a clean, compact storage tray.',
    price: 29.99,
    image: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=800&q=80',
    stock: 36,
    rating: 4.4,
    categoryName: 'Home',
  },
  {
    name: 'AeroChef Compact Air Fryer',
    description: 'A countertop air fryer with easy controls for quick weeknight meals.',
    price: 119.99,
    image: 'https://images.unsplash.com/photo-1585515320310-259814833e62?auto=format&fit=crop&w=800&q=80',
    stock: 16,
    rating: 4.6,
    categoryName: 'Home',
  },
  {
    name: 'Daily SPF Moisturizer',
    description: 'A lightweight daily face moisturizer with broad-spectrum SPF protection.',
    price: 28,
    image: 'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=800&q=80',
    stock: 45,
    rating: 4.7,
    categoryName: 'Beauty',
  },
  {
    name: 'Stride Performance Leggings',
    description: 'High-rise stretch leggings designed for training sessions and recovery days.',
    price: 68,
    image: 'https://images.unsplash.com/photo-1546483875-ad9014c88eba?auto=format&fit=crop&w=800&q=80',
    stock: 24,
    rating: 4.5,
    categoryName: 'Sports',
  },
];

const seedSmartCartData = async () => {
  const demoEmail = (process.env.DEMO_EMAIL || 'demo@smartcart.local').toLowerCase();
  const demoPassword = process.env.DEMO_PASSWORD || 'Demo@123';
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@smartcart.local').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123';

  const existingDemo = await User.findOne({ email: demoEmail });
  if (!existingDemo) {
    await User.create({
      name: 'Demo Customer',
      email: demoEmail,
      password: demoPassword,
      role: 'customer',
    });
  }

  const existingAdmin = await User.findOne({ email: adminEmail });
  if (!existingAdmin) {
    await User.create({
      name: 'SmartCart Admin',
      email: adminEmail,
      password: adminPassword,
      role: 'admin',
    });
  }

  const categories = await Promise.all(
    categorySeeds.map((category) =>
      Category.findOneAndUpdate(
        { name: category.name },
        { $setOnInsert: category },
        { returnDocument: 'after', upsert: true }
      )
    )
  );
  const categoryMap = Object.fromEntries(categories.map((category) => [category.name, category._id]));

  await Promise.all(
    productSeeds.map(({ categoryName, ...product }) =>
      Product.updateOne(
        { name: product.name },
        { $setOnInsert: { ...product, category: categoryMap[categoryName] || categoryMap.Electronics } },
        { upsert: true }
      )
    )
  );

  await Product.updateOne(
    { name: 'Stride Performance Leggings' },
    { $set: { image: 'https://images.unsplash.com/photo-1546483875-ad9014c88eba?auto=format&fit=crop&w=800&q=80' } }
  );
};

const connectDB = async () => {
  try {
    const configuredUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/smartcart';

    try {
      const conn = await mongoose.connect(configuredUri, { serverSelectionTimeoutMS: 5000 });
      console.log(`MongoDB connected: ${conn.connection.host}`);
    } catch (localError) {
      if (process.env.MONGODB_URI) {
        throw localError;
      }

      memoryServer = await MongoMemoryServer.create();
      const localUri = memoryServer.getUri();
      await mongoose.connect(localUri, { dbName: 'smartcart' });
      console.log('MongoDB connected using in-memory server');
    }

    await seedSmartCartData();
    return mongoose.connection;
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
module.exports.seedSmartCartData = seedSmartCartData;
