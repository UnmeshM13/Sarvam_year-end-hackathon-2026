const mongoose = require("mongoose");
const multer = require("multer");

function notFoundHandler(_req, res) {
  return res.status(404).json({ error: "Route not found" });
}

function errorHandler(err, _req, res, _next) {
  if (err instanceof multer.MulterError) {
    const status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    return res.status(status).json({ error: err.code === "LIMIT_FILE_SIZE" ? "File too large" : "Invalid file upload" });
  }

  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ error: "Invalid JSON body" });
  }

  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({ error: "Invalid identifier" });
  }

  if (err instanceof mongoose.Error.ValidationError) {
    return res.status(400).json({ error: "Validation failed" });
  }

  if (err && err.code === 11000) {
    return res.status(409).json({ error: "Resource already exists" });
  }

  const status = err && Number.isInteger(err.status) && err.status >= 400 && err.status < 600
    ? err.status
    : 500;

  if (status >= 500) {
    // Do not log secrets, tokens, passwords, connection URIs, audio, or health messages.
    const safeName = err && err.name ? err.name : "Error";
    const safeCode = err && err.code ? ` (${err.code})` : "";
    console.error(`Server error: ${safeName}${safeCode}`);
  }

  return res.status(status).json({
    error: status >= 500 ? "Internal server error" : (err.publicMessage || "Request failed"),
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
