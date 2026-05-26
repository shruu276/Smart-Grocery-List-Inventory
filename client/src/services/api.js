const API_URL = 'http://localhost:3001/api';

// Get headers with JWT authorization attached
const getHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const handleResponse = async (res) => {
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || 'Something went wrong');
  }
  return data;
};

export const api = {
  // Auth Services
  register: async (name, email, password) => {
    const res = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });
    const data = await handleResponse(res);
    if (data.token) {
      localStorage.setItem('token', data.token);
      if (data.household) {
        localStorage.setItem('activeHouseholdId', data.household.id);
        localStorage.setItem('activeHouseholdName', data.household.name);
      }
    }
    return data;
  },

  login: async (email, password) => {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await handleResponse(res);
    if (data.token) {
      localStorage.setItem('token', data.token);
      if (data.households && data.households.length > 0) {
        localStorage.setItem('activeHouseholdId', data.households[0].id);
        localStorage.setItem('activeHouseholdName', data.households[0].name);
      }
    }
    return data;
  },

  getMe: async () => {
    const res = await fetch(`${API_URL}/auth/me`, {
      method: 'GET',
      headers: getHeaders(),
    });
    return await handleResponse(res);
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('activeHouseholdId');
    localStorage.removeItem('activeHouseholdName');
  },

  // Household Services
  createHousehold: async (name) => {
    const res = await fetch(`${API_URL}/households`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ name }),
    });
    return await handleResponse(res);
  },

  inviteMember: async (householdId, email) => {
    const res = await fetch(`${API_URL}/households/${householdId}/invite`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ email }),
    });
    return await handleResponse(res);
  },

  getMembers: async (householdId) => {
    const res = await fetch(`${API_URL}/households/${householdId}/members`, {
      method: 'GET',
      headers: getHeaders(),
    });
    return await handleResponse(res);
  },

  // Inventory & Items Services
  getItems: async (householdId) => {
    const res = await fetch(`${API_URL}/inventory/items/${householdId}`, {
      method: 'GET',
      headers: getHeaders(),
    });
    return await handleResponse(res);
  },

  createItem: async (itemData) => {
    const res = await fetch(`${API_URL}/inventory/items`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(itemData),
    });
    return await handleResponse(res);
  },

  deleteItem: async (itemId) => {
    const res = await fetch(`${API_URL}/inventory/items/${itemId}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    return await handleResponse(res);
  },

  addLot: async (lotData) => {
    const res = await fetch(`${API_URL}/inventory/lots`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(lotData),
    });
    return await handleResponse(res);
  },

  consumeStock: async (lotId, qty) => {
    const res = await fetch(`${API_URL}/inventory/consume`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ lotId, qty }),
    });
    return await handleResponse(res);
  },

  getInventoryOverview: async (householdId) => {
    const res = await fetch(`${API_URL}/inventory/overview/${householdId}`, {
      method: 'GET',
      headers: getHeaders(),
    });
    return await handleResponse(res);
  },

  getPriceHistory: async (itemId) => {
    const res = await fetch(`${API_URL}/inventory/items/${itemId}/prices`, {
      method: 'GET',
      headers: getHeaders(),
    });
    return await handleResponse(res);
  },

  // Grocery List Services
  getList: async (householdId) => {
    const res = await fetch(`${API_URL}/list/${householdId}`, {
      method: 'GET',
      headers: getHeaders(),
    });
    return await handleResponse(res);
  },

  addListEntry: async (householdId, entryData) => {
    const res = await fetch(`${API_URL}/list/${householdId}/add`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(entryData),
    });
    return await handleResponse(res);
  },

  toggleListEntry: async (entryId, checked) => {
    const res = await fetch(`${API_URL}/list/entry/${entryId}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify({ checked }),
    });
    return await handleResponse(res);
  },

  deleteListEntry: async (entryId) => {
    const res = await fetch(`${API_URL}/list/entry/${entryId}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    return await handleResponse(res);
  },

  clearChecked: async (householdId) => {
    const res = await fetch(`${API_URL}/list/${householdId}/clear-checked`, {
      method: 'POST',
      headers: getHeaders(),
    });
    return await handleResponse(res);
  },

  // Suggestions Services
  getSuggestions: async (householdId) => {
    const res = await fetch(`${API_URL}/suggest/${householdId}`, {
      method: 'GET',
      headers: getHeaders(),
    });
    return await handleResponse(res);
  },

  applySuggestions: async (householdId, itemsToRestock) => {
    const res = await fetch(`${API_URL}/suggest/${householdId}/apply`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ itemsToRestock }),
    });
    return await handleResponse(res);
  },

  // Recipes Services
  getRecipes: async (householdId) => {
    const res = await fetch(`${API_URL}/recipes/${householdId}`, {
      method: 'GET',
      headers: getHeaders(),
    });
    return await handleResponse(res);
  },

  createRecipe: async (recipeData) => {
    const res = await fetch(`${API_URL}/recipes`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(recipeData),
    });
    return await handleResponse(res);
  },

  addRecipeIngredientsToList: async (recipeId, householdId) => {
    const res = await fetch(`${API_URL}/recipes/${recipeId}/add-to-list`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ householdId }),
    });
    return await handleResponse(res);
  },

  // Ingestion Services (OCR upload & Barcode scan mockup)
  importReceipt: async (householdId, file, store = 'Supermarket') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('householdId', householdId);
    formData.append('store', store);

    const token = localStorage.getItem('token');
    const res = await fetch(`${API_URL}/import/receipt`, {
      method: 'POST',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: formData,
    });
    return await handleResponse(res);
  },

  lookupBarcode: async (code) => {
    const res = await fetch(`${API_URL}/import/barcode/${code}`, {
      method: 'GET',
      headers: getHeaders(),
    });
    return await handleResponse(res);
  },
};
