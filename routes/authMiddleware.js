const jwt = require("jsonwebtoken");

function isAuth(req, res, next) {
  const token = req.cookies.token;

  if (!token) {
    return res.status(401).json({
      message: "No token provided",
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.user = {
      id: decoded.id,
      username: decoded.username,
      isAdmin: decoded.isAdmin,
    };

    console.log("JWT verified:", decoded);

    next();
  } catch (err) {
    return res.status(401).json({
      message: "Invalid or expired token",
    });
  }
}

function isAdmin(req, res, next) {
  console.log(req.user);
  if (!req.user || !req.user.isAdmin) {
    return res.status(403).json({
      message: "Forbidden: Admin access required",
    });
  }

  next();
}

module.exports = { isAdmin, isAuth };
