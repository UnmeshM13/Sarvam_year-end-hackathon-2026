const { rateLimit } = require("express-rate-limit");

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many authentication attempts. Please try again later." },
});

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: (req) => (req.user?.isDemo ? 10 : 30),
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    const error = req.user?.isDemo
      ? "Demo AI limit reached (10 requests/min). Please wait a moment or create a free account."
      : "Too many AI requests. Please wait a moment and try again.";
    return res.status(429).json({ error });
  },
});

const demoResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Demo reset limit reached. Please wait a few minutes before resetting again." },
});

const feedbackLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many feedback submissions. Please try again later." },
});

module.exports = {
  authLimiter,
  aiLimiter,
  demoResetLimiter,
  feedbackLimiter,
};
