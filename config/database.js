const bcrypt = require('bcryptjs');

// Seed data with plaintext passwords initially
const users = [
  {
    id: 101,
    username: 'SuperAdmin',
    email: 'admin@neuralvault.io',
    password: 'NVAdmin#2024',
    role: 'Admin',
    createdAt: new Date('2024-01-01T00:00:00.000Z').toISOString()
  },
  {
    id: 102,
    username: 'PremiumAlex',
    email: 'alex@neuralvault.io',
    password: 'NVPremium#2024',
    role: 'Premium_User',
    createdAt: new Date('2024-01-02T00:00:00.000Z').toISOString()
  },
  {
    id: 103,
    username: 'FreeJordan',
    email: 'jordan@neuralvault.io',
    password: 'NVFree#2024',
    role: 'Free_User',
    createdAt: new Date('2024-01-03T00:00:00.000Z').toISOString()
  }
];

// Refresh token whitelist store
const refreshTokenStore = new Set();

// Function to seed database by hashing plaintext passwords
async function seedDatabase() {
  for (const user of users) {
    // Only hash if it's not already hashed (prevent double hashing if called multiple times)
    // bcrypt hashes typically start with $2a$ or $2b$
    if (!user.password.startsWith('$2a$') && !user.password.startsWith('$2b$')) {
      user.password = await bcrypt.hash(user.password, 10);
    }
  }
}

// Helper function to find user by email
function getUserByEmail(email) {
  if (!email) return undefined;
  return users.find(user => user.email.toLowerCase() === email.toLowerCase());
}

// Helper function to find user by ID
function getUserById(id) {
  if (!id) return undefined;
  return users.find(user => user.id === Number(id));
}

module.exports = {
  users,
  refreshTokenStore,
  seedDatabase,
  getUserByEmail,
  getUserById
};
