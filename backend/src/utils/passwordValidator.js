/**
 * Password validation utilities for Gym Buddy
 *
 * These functions ensure password security before storing or accepting passwords
 */

const PASSWORD_REQUIREMENTS = {
  minLength: 8,
  maxLength: 128,
  requiresUpperCase: true,
  requiresLowerCase: true,
  requiresDigit: true,
  requiresSpecialChar: false,
};

/**
 * Validate password strength according to security requirements
 * @param {string} password - The password to validate
 * @returns {{ valid: boolean, reasons: string[] }}
 */
function validatePasswordStrength(password) {
  const errors = [];

  // Check minimum length
  if (password.length < PASSWORD_REQUIREMENTS.minLength) {
    errors.push(`Password must be at least ${PASSWORD_REQUIREMENTS.minLength} characters long`);
  }

  // Check maximum length
  if (password.length > PASSWORD_REQUIREMENTS.maxLength) {
    errors.push(`Password cannot exceed ${PASSWORD_REQUIREMENTS.maxLength} characters`);
  }

  // Check for uppercase letter
  if (!/^(?=.*[a-z])/.test(password) && PASSWORD_REQUIREMENTS.requiresUpperCase) {
    errors.push("Password must contain at least one lowercase letter");
  }

  // Check for lowercase letter
  if (!/^(?=.*[A-Z])/.test(password) && PASSWORD_REQUIREMENTS.requiresLowerCase) {
    errors.push("Password must contain at least one uppercase letter");
  }

  // Check for digit
  if (!/^(?=.*\d)/.test(password) && PASSWORD_REQUIREMENTS.requiresDigit) {
    errors.push("Password must contain at least one digit");
  }

  return {
    valid: errors.length === 0,
    reasons: errors,
  };
}

/**
 * Hash password using bcrypt
 * @param {string} plainPassword - The plain text password to hash
 * @returns {Promise<string>} - The hashed password
 */
async function hashPassword(plainPassword) {
  const bcrypt = require("bcrypt");
  const BCRYPT_ROUNDS = 12;

  try {
    // Validate password strength before hashing
    const validation = validatePasswordStrength(plainPassword);
    if (!validation.valid) {
      throw new Error(validation.reasons.join(", "));
    }

    // Generate salt and hash
    const saltRounds = BCRYPT_ROUNDS;
    const hash = await bcrypt.hash(plainPassword, saltRounds);

    return hash;
  } catch (error) {
    console.error("Password hashing error:", error.message);
    throw new Error(`Failed to hash password: ${error.message}`);
  }
}

/**
 * Compare a plain text password against a hashed password stored in database
 * @param {string} plainPassword - The plain text password provided by user
 * @param {string} passwordHash - The hashed password from database
 * @returns {Promise<boolean>} - True if passwords match
 */
async function comparePasswords(plainPassword, passwordHash) {
  const bcrypt = require("bcrypt");

  try {
    // Return false immediately if hash is missing or invalid format
    if (!passwordHash || typeof passwordHash !== "string" || !passwordHash.startsWith("$2b$")) {
      console.warn("Invalid password hash format - authentication failed");
      return false;
    }

    const result = await bcrypt.compare(plainPassword, passwordHash);
    return result;
  } catch (error) {
    // Silently fail on hash comparison errors (e.g., corrupted hash)
    console.error("Password comparison error:", error.message);
    return false;
  }
}

module.exports = {
  validatePasswordStrength,
  hashPassword,
  comparePasswords,
  PASSWORD_REQUIREMENTS,
};
