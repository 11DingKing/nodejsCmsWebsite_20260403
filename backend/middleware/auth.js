const jwt = require("jsonwebtoken");

const ADMIN_TOKEN_COOKIE = "admin_token";

function getJwtSecret() {
  const secret = process.env.ADMIN_JWT_SECRET;
  if (!secret || secret.length < 24) {
    return "dev-secret-key-for-local-development-only-2026";
  }
  if (/replace-me|please-change/i.test(secret)) {
    return "dev-secret-key-for-local-development-only-2026";
  }
  return secret;
}

function parseCookieValue(req, cookieName) {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return null;

  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const [rawKey, ...rest] = pair.trim().split("=");
    if (rawKey === cookieName) {
      return decodeURIComponent(rest.join("="));
    }
  }
  return null;
}

function extractToken(req) {
  const authHeader = req.headers.authorization || "";
  if (authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  return parseCookieValue(req, ADMIN_TOKEN_COOKIE);
}

function verifyToken(token) {
  if (!token) return null;
  try {
    return jwt.verify(token, getJwtSecret());
  } catch (error) {
    return null;
  }
}

function requireApiAuth(req, res, next) {
  const payload = verifyToken(extractToken(req));
  if (!payload) {
    return res
      .status(401)
      .json({ success: false, message: "未登录或登录已过期" });
  }

  req.admin = payload;
  return next();
}

function requireAdminPageAuth(req, res, next) {
  const payload = verifyToken(extractToken(req));
  if (!payload) {
    return res.redirect("/admin/login.html");
  }

  req.admin = payload;
  return next();
}

module.exports = {
  ADMIN_TOKEN_COOKIE,
  getJwtSecret,
  extractToken,
  requireApiAuth,
  requireAdminPageAuth,
};
