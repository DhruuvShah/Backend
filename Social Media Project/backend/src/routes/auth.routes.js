const {
  registerController,
  loginController,
} = require("../controllers/auth.controller");
const auth = require("../middlewares/auth.middleware");
const router = require("express").Router();

router.post("/register", registerController);
router.post("/login", loginController);
router.get("/me", auth, (req, res) =>
  res.json({ user: { id: req.user._id, username: req.user.username } }),
);
router.post("/logout", (req, res) => res.clearCookie("token").sendStatus(204));
module.exports = router;
