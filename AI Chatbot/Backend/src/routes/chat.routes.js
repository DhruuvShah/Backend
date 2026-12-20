const router = require("express").Router();
const { create, list, history } = require("../controllers/chat.controller");
router.post("/", create);
router.get("/", list);
router.get("/messages/:id", history);
module.exports = router;
