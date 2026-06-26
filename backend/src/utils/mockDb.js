import bcrypt from 'bcryptjs';
import logger from './logger.js';

// In-memory collection storage
const users = new Map();
const otps = new Map();

export const mockUserDb = {
  findOne: (query) => {
    const promise = (async () => {
      if (query.email) {
        const email = query.email.toLowerCase();
        return Array.from(users.values()).find((u) => u.email === email) || null;
      }
      if (query.passwordResetToken) {
        return Array.from(users.values()).find((u) => u.passwordResetToken === query.passwordResetToken && u.passwordResetExpires > new Date()) || null;
      }
      return null;
    })();
    promise.select = () => promise;
    return promise;
  },

  findById: (id) => {
    const promise = (async () => {
      return users.get(id.toString()) || null;
    })();
    promise.select = () => promise;
    return promise;
  },

  create: async (data) => {
    const id = 'mock_user_' + Math.random().toString(36).substring(2, 9);
    let hashedPassword = undefined;
    if (data.password) {
      hashedPassword = await bcrypt.hash(data.password, 12);
    }
    const newUser = {
      _id: id,
      id,
      email: data.email.toLowerCase(),
      isVerified: data.isVerified || false,
      password: hashedPassword,
      passwordResetToken: undefined,
      passwordResetExpires: undefined,
      profile: {
        name: '',
        title: '',
        bio: '',
        skills: [],
        experience: [],
        preferredRoles: [],
        preferredLocations: [],
        salaryExpectations: { currency: 'USD', min: 0, max: 0 },
        companyPreferences: [],
        linkedinUrl: '',
        githubUrl: '',
        portfolioUrl: '',
        ...data.profile,
      },
      createdAt: new Date(),
      correctPassword: async function (candidatePassword) {
        if (!this.password) return false;
        return await bcrypt.compare(candidatePassword, this.password);
      },
      save: async function () {
        if (this.password && !this.password.startsWith('$2a$') && !this.password.startsWith('$2b$')) {
          this.password = await bcrypt.hash(this.password, 12);
        }
        users.set(this._id, this);
        logger.info(`[MOCK DB] Saved profile for user: ${this.email}`);
        return this;
      },
    };
    users.set(id, newUser);
    logger.info(`[MOCK DB] Created user: ${newUser.email}`);
    return newUser;
  },
};

export const mockOtpDb = {
  deleteMany: async (query) => {
    if (query.email) {
      otps.delete(query.email.toLowerCase());
      logger.info(`[MOCK DB] Cleared OTP records for: ${query.email}`);
    }
  },

  create: async (data) => {
    const record = {
      _id: 'mock_otp_' + Math.random().toString(36).substring(2, 9),
      email: data.email.toLowerCase(),
      otp: data.otp,
      createdAt: new Date(),
    };
    otps.set(data.email.toLowerCase(), record);
    logger.info(`[MOCK DB] Created OTP record for: ${record.email}`);
    return record;
  },

  findOne: async (query) => {
    if (query.email) {
      return otps.get(query.email.toLowerCase()) || null;
    }
    return null;
  },

  deleteOne: async (query) => {
    if (query._id) {
      for (const [email, record] of otps.entries()) {
        if (record._id === query._id) {
          otps.delete(email);
          logger.info(`[MOCK DB] Consumed OTP for: ${email}`);
          break;
        }
      }
    }
  },
};
