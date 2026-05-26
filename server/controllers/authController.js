const User = require('../models/User');
const Household = require('../models/Household');
const GroceryList = require('../models/GroceryList');
const jwt = require('jsonwebtoken');

// Helper to sign JWT
const signToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'secretkey123_change_me_in_production', {
    expiresIn: '30d',
  });
};

// @desc    Register user, create default household, create default grocery list
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Check if user exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ success: false, message: 'User already exists' });
    }

    // Create user
    const user = await User.create({ name, email, password });

    // Create default household for the user
    const household = await Household.create({
      name: `${name}'s Household`,
      members: [{ user: user._id, role: 'OWNER' }],
    });

    // Create default shopping list for the household
    await GroceryList.create({
      household: household._id,
      title: 'Main List',
    });

    // Generate JWT token
    const token = signToken(user._id);

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
      household: {
        id: household._id,
        name: household.name,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    // Check for user
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Check if password matches
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Find households
    const households = await Household.find({ 'members.user': user._id });

    // Generate JWT token
    const token = signToken(user._id);

    res.status(200).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
      households: households.map((h) => ({
        id: h._id,
        name: h.name,
      })),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get current user details and households
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
  try {
    const user = req.user;
    const households = await Household.find({ 'members.user': user._id });

    res.status(200).json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
      households: households.map((h) => ({
        id: h._id,
        name: h.name,
        role: h.members.find((m) => m.user.toString() === user._id.toString()).role,
      })),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
