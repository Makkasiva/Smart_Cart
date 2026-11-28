const { createHash, randomBytes } = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const generateToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET || 'smartcart_secret', { expiresIn: '7d' });

const registerUser = async (req, res) => {
  try {
    const { name, email, phone, password, confirmPassword } = req.body;

    if (!name || !email || !phone || !password || !confirmPassword) {
      return res.status(400).json({ message: 'Please provide all required fields.' });
    }

    if (!/^[+]?[\d\s().-]{7,25}$/.test(String(phone).trim())) {
      return res.status(400).json({ message: 'Please enter a valid phone number.' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ message: 'Passwords do not match.' });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists with that email.' });
    }

    const user = await User.create({ name, email, phone: String(phone).trim(), password, role: 'customer' });

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      createdAt: user.createdAt,
      token: generateToken(user._id),
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Registration failed.' });
  }
};

const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      createdAt: user.createdAt,
      token: generateToken(user._id),
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Login failed.' });
  }
};

const getCurrentUser = async (req, res) => {
  res.json({
    _id: req.user._id,
    name: req.user.name,
    email: req.user.email,
    phone: req.user.phone,
    role: req.user.role,
    createdAt: req.user.createdAt,
  });
};

const forgotPassword = async (req, res) => {
  try {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!email) {
      return res.status(400).json({ message: 'Please enter the email address for your account.' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.json({ message: 'If an account exists for that email, a reset code has been created.' });
    }

    const resetToken = randomBytes(32).toString('hex');
    user.passwordResetTokenHash = createHash('sha256').update(resetToken).digest('hex');
    user.passwordResetExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    const response = { message: 'Your password reset code is ready. It expires in 15 minutes.' };
    if (process.env.NODE_ENV !== 'production') {
      response.resetToken = resetToken;
    }

    return res.json(response);
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Unable to start password reset.' });
  }
};

const resetPassword = async (req, res) => {
  try {
    const { email, token, password } = req.body;
    if (!email || !token || !password) {
      return res.status(400).json({ message: 'Email, reset code, and new password are required.' });
    }
    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
    }

    const tokenHash = createHash('sha256').update(String(token)).digest('hex');
    const user = await User.findOne({
      email: String(email).trim().toLowerCase(),
      passwordResetTokenHash: tokenHash,
      passwordResetExpires: { $gt: new Date() },
    }).select('+passwordResetTokenHash +passwordResetExpires');

    if (!user) {
      return res.status(400).json({ message: 'That reset code is invalid or has expired. Request a new one.' });
    }

    user.password = password;
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    return res.json({ message: 'Password updated. You can now sign in with your new password.' });
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Unable to reset password.' });
  }
};

module.exports = { registerUser, loginUser, getCurrentUser, forgotPassword, resetPassword };
