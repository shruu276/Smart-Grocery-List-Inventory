const Household = require('../models/Household');
const User = require('../models/User');
const GroceryList = require('../models/GroceryList');

// @desc    Create new household
// @route   POST /api/households
// @access  Private
exports.createHousehold = async (req, res) => {
  try {
    const { name } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, message: 'Please add a household name' });
    }

    const household = await Household.create({
      name,
      members: [{ user: req.user._id, role: 'OWNER' }],
    });

    // Create a default grocery list for the new household
    await GroceryList.create({
      household: household._id,
      title: 'Main List',
    });

    res.status(201).json({ success: true, data: household });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Invite/Add a member to a household
// @route   POST /api/households/:householdId/invite
// @access  Private (verifyHousehold)
exports.inviteMember = async (req, res) => {
  try {
    const { email } = req.body;
    const household = req.household; // populated by verifyHousehold middleware

    if (!email) {
      return res.status(400).json({ success: false, message: 'Please provide user email' });
    }

    // Find user to invite
    const invitedUser = await User.findOne({ email });
    if (!invitedUser) {
      return res.status(404).json({ success: false, message: 'User not found. They must register first.' });
    }

    // Check if user is already a member
    const alreadyMember = household.members.some(
      (m) => m.user.toString() === invitedUser._id.toString()
    );

    if (alreadyMember) {
      return res.status(400).json({ success: false, message: 'User is already a member of this household' });
    }

    // Add user as member
    household.members.push({ user: invitedUser._id, role: 'MEMBER' });
    await household.save();

    res.status(200).json({
      success: true,
      message: `User ${invitedUser.name} successfully added to household`,
      data: household,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get household members
// @route   GET /api/households/:householdId/members
// @access  Private (verifyHousehold)
exports.getMembers = async (req, res) => {
  try {
    const household = await Household.findById(req.household._id).populate('members.user', 'name email');
    res.status(200).json({ success: true, data: household.members });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
