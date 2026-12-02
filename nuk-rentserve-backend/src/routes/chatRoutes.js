const router = require("express").Router();
const controller = require("../controllers/chatController");
const { authenticate } = require("../middleware/authMiddleware");
const { uploadRegistrationFiles } = require("../middleware/identityUploadMiddleware");

// All chat endpoints strictly require authentication
router.use(authenticate);

router.post("/conversation", controller.getOrCreateConversation);
router.get("/conversations", controller.getConversations);
router.get("/unread-count", controller.getUnreadCount);
router.get("/:bookingId/messages", controller.getMessages);
router.post("/:bookingId/messages", uploadRegistrationFiles, controller.sendMessage);
router.patch("/:bookingId/read", controller.markThreadRead);

module.exports = router;
