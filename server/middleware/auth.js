const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Household = require('../models/Household');

// Protect routes - JWT verification
const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authorized to access this route' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secretkey123_change_me_in_production');
    req.user = await User.findById(decoded.id);
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'User not found' });
    }
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Not authorized, invalid token' });
  }
};

// Check if user is a member of the requested household
const verifyHousehold = async (req, res, next) => {
  try {
    const householdId = req.params.householdId || req.body.householdId || req.query.householdId;
    if (!householdId) {
      return res.status(400).json({ success: false, message: 'Household ID is required' });
    }

    const household = await Household.findById(householdId);
    if (!household) {
      return res.status(404).json({ success: false, message: 'Household not found' });
    }

    const isMember = household.members.some(
      (member) => member.user.toString() === req.user._id.toString()
    );

    if (!isMember) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You are not a member of this household',
      });
    }

    req.household = household;
    next();
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { protect, verifyHousehold };
