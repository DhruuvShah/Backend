const router = require("express").Router();
const { credentials, register, login, logout } = require("../controllers/auth.controller");
const { authenticate } = require("../middlewares/auth.middleware");
router.post("/register", credentials, register);
router.post("/login", credentials, login);
router.get("/me", authenticate, (req, res) => res.json({ user: req.user }));
router.post("/logout", logout);
module.exports = router;
