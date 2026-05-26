const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Household = require('../models/Household');
const Item = require('../models/Item');
const InventoryLot = require('../models/InventoryLot');
const GroceryList = require('../models/GroceryList');
const PriceHistory = require('../models/PriceHistory');
const Recipe = require('../models/Recipe');
const dotenv = require('dotenv');

dotenv.config();

const seed = async () => {
  try {
    const connStr = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/smart-grocery-inventory';
    await mongoose.connect(connStr);
    console.log('Connected to Database for seeding...');

    // Clear existing collections
    await User.deleteMany({});
    await Household.deleteMany({});
    await Item.deleteMany({});
    await InventoryLot.deleteMany({});
    await GroceryList.deleteMany({});
    await PriceHistory.deleteMany({});
    await Recipe.deleteMany({});
    console.log('Cleared all previous database records.');

    // 1. Create Sample User
    const user = await User.create({
      name: 'Course Student',
      email: 'student@example.com',
      password: 'password123', // Plain text: Pre-save hook hashes it once!
    });
    console.log(`Created User: ${user.name} (${user.email})`);

    // 2. Create Household
    const household = await Household.create({
      name: 'Smart Student Household',
      members: [{ user: user._id, role: 'OWNER' }],
    });
    console.log(`Created Household: ${household.name}`);

    // 3. Create Grocery Catalog Items
    const itemMilk = await Item.create({
      household: household._id,
      name: 'Fresh Milk 1L',
      category: 'Dairy',
      defaultUnit: 'L',
      preferredAisle: 'Dairy & Eggs',
      minStockLevel: 2, // Stock will be 1 (triggers Low Stock Alert)
    });

    const itemBread = await Item.create({
      household: household._id,
      name: 'Whole Wheat Bread',
      category: 'Bakery',
      defaultUnit: 'PIECE',
      preferredAisle: 'Bakery',
      minStockLevel: 2, // Stock will be 3 (sufficient)
    });

    const itemBananas = await Item.create({
      household: household._id,
      name: 'Fresh Bananas',
      category: 'Produce',
      defaultUnit: 'KG',
      preferredAisle: 'Produce Fruit',
      minStockLevel: 1, // Stock will be 0.5 (triggers Low Stock Alert)
    });

    const itemRice = await Item.create({
      household: household._id,
      name: 'Basmati Rice 5kg',
      category: 'Pantry',
      defaultUnit: 'PACK',
      preferredAisle: 'Grains & Pasta',
      minStockLevel: 1, // Stock will be 2 (sufficient)
    });
    console.log('Created 4 Catalog items.');

    // 4. Create Inventory Lots
    const now = new Date();
    
    // Milk Lot: expiring in 1 day (triggers Expiry Warning)
    const milkExpiry = new Date();
    milkExpiry.setDate(now.getDate() + 1);
    await InventoryLot.create({
      item: itemMilk._id,
      qty: 1.0,
      unit: 'L',
      expiryAt: milkExpiry,
      notes: 'Purchased from Target',
    });

    // Bread Lot: expiring in 4 days (safe)
    const breadExpiry = new Date();
    breadExpiry.setDate(now.getDate() + 4);
    await InventoryLot.create({
      item: itemBread._id,
      qty: 3.0,
      unit: 'PIECE',
      expiryAt: breadExpiry,
      notes: 'Local Bakery',
    });

    // Bananas Lot: expired 2 days ago (triggers Expired Alert)
    const bananasExpiry = new Date();
    bananasExpiry.setDate(now.getDate() - 2);
    await InventoryLot.create({
      item: itemBananas._id,
      qty: 0.5,
      unit: 'KG',
      expiryAt: bananasExpiry,
      notes: 'Farmer Market',
    });

    // Rice Lots: stable (no expiry)
    await InventoryLot.create({
      item: itemRice._id,
      qty: 2.0,
      unit: 'PACK',
      expiryAt: null,
      notes: 'Bulk stock',
    });
    console.log('Created 4 Stock Lots (with low-stock and expiry warning conditions).');

    // 5. Create Price History records
    await PriceHistory.create({ item: itemMilk._id, store: 'Target', price: 2.99 });
    await PriceHistory.create({ item: itemMilk._id, store: 'Target', price: 3.29 });
    await PriceHistory.create({ item: itemBread._id, store: 'Local Bakery', price: 3.99 });
    await PriceHistory.create({ item: itemBananas._id, store: 'Farmer Market', price: 1.49 });
    await PriceHistory.create({ item: itemRice._id, store: 'Supermarket', price: 12.99 });
    console.log('Created historical price trace logs.');

    // 6. Create Grocery List
    await GroceryList.create({
      household: household._id,
      title: 'Main List',
      entries: [
        {
          item: itemMilk._id,
          qty: 2.0,
          unit: 'L',
          checked: false,
          source: 'lowstock',
        },
        {
          customText: 'Spinach Bunches',
          qty: 1.0,
          unit: 'PIECE',
          checked: false,
          source: 'manual',
        },
        {
          item: itemBread._id,
          qty: 1.0,
          unit: 'PIECE',
          checked: true,
          source: 'manual',
        }
      ],
    });
    console.log('Created shopping list containing active and checked items.');

    // 7. Create Recipe
    await Recipe.create({
      household: household._id,
      title: 'Banana Pancakes',
      stepsMd: `1. Peel and mash the bananas in a wide bowl until smooth.\n2. Pour in 1 cup of Milk and stir to combine.\n3. Fold in flour (or ground bread crumbs if simulating quick recipe) and mix into a thick batter.\n4. Heat a greased frying pan, pour in pancake batter circular dollops, and cook until bubbles appear.\n5. Flip and cook until golden brown. Serve hot.`,
      ingredients: [
        { item: itemBananas._id, name: 'Fresh Bananas', qty: 1.0, unit: 'KG' },
        { item: itemMilk._id, name: 'Fresh Milk 1L', qty: 0.5, unit: 'L' }
      ]
    });
    console.log('Created Pancake cooking recipe.');

    console.log('Database seeding successfully finished!');
    process.exit(0);
  } catch (error) {
    console.error('Seeding process failed: ', error.message);
    process.exit(1);
  }
};

seed();
