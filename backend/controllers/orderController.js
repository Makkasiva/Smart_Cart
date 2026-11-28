const Cart = require('../models/Cart');
const Order = require('../models/Order');
const Product = require('../models/Product');
const Activity = require('../models/Activity');

const createOrder = async (req, res) => {
  try {
    const { shippingAddress, shippingDetails } = req.body;
    if (shippingDetails) {
      const requiredFields = ['fullName', 'email', 'phone', 'address', 'city', 'postalCode', 'country'];
      const missingField = requiredFields.find((field) => !String(shippingDetails[field] || '').trim());
      if (missingField) {
        return res.status(400).json({ message: `Shipping ${missingField} is required.` });
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(shippingDetails.email)) {
        return res.status(400).json({ message: 'Please enter a valid shipping email address.' });
      }

      if (!/^[+]?[\d\s().-]{7,25}$/.test(shippingDetails.phone)) {
        return res.status(400).json({ message: 'Please enter a valid phone number.' });
      }
    }

    const resolvedShippingAddress = shippingDetails
      ? [
          shippingDetails.address,
          shippingDetails.city,
          shippingDetails.state,
          shippingDetails.postalCode,
          shippingDetails.country,
        ]
          .filter(Boolean)
          .join(', ')
      : shippingAddress;

    if (!resolvedShippingAddress) {
      return res.status(400).json({ message: 'Shipping address is required.' });
    }

    const cart = await Cart.findOne({ userId: req.user._id }).populate('items.productId');
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ message: 'Your cart is empty.' });
    }

    let totalAmount = 0;
    const orderItems = [];

    for (const item of cart.items) {
      const product = await Product.findById(item.productId);
      if (!product) {
        return res.status(400).json({ message: `Product ${item.name} is no longer available.` });
      }

      if (product.stock < item.quantity) {
        return res.status(400).json({ message: `Not enough stock left for ${product.name}.` });
      }

      totalAmount += item.price * item.quantity;
      orderItems.push({
        productId: product._id,
        name: product.name,
        image: product.image,
        price: product.price,
        quantity: item.quantity,
      });

      product.stock -= item.quantity;
      await product.save();

      await Activity.create({
        userId: req.user._id,
        productId: product._id,
        category: product.category?.toString() || 'Unknown',
        activityType: 'purchase',
      });
    }

    const order = await Order.create({
      userId: req.user._id,
      items: orderItems,
      shippingAddress: resolvedShippingAddress,
      shippingDetails,
      totalAmount,
      orderStatus: 'pending',
    });

    cart.items = [];
    await cart.save();

    return res.status(201).json(order);
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Unable to create order.' });
  }
};

const getUserOrders = async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user._id }).sort({ createdAt: -1 });
    return res.json(orders);
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Unable to fetch orders.' });
  }
};

const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find().populate('userId', 'name email').sort({ createdAt: -1 });
    return res.json(orders);
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Unable to fetch orders.' });
  }
};

const updateOrderStatus = async (req, res) => {
  try {
    const { orderStatus } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    order.orderStatus = orderStatus;
    await order.save();
    return res.json(order);
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Unable to update order status.' });
  }
};

module.exports = {
  createOrder,
  getUserOrders,
  getAllOrders,
  updateOrderStatus,
};
