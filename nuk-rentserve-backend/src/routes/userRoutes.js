const router = require("express").Router();
const controller = require("../controllers/userController");
const { authenticate } = require("../middleware/authMiddleware");
const { uploadRegistrationFiles } = require("../middleware/identityUploadMiddleware");

router.get("/me", authenticate, controller.getMe);
router.patch("/me", authenticate, uploadRegistrationFiles, controller.updateMe);
router.post("/me/photo", authenticate, uploadRegistrationFiles, controller.updateProfilePhoto);
router.get("/me/favourites", authenticate, controller.listFavourites);
router.post("/me/favourites/:propertyId", authenticate, controller.toggleFavourite);
router.delete("/me/favourites/:propertyId", authenticate, controller.removeFavourite);
router.delete("/me", authenticate, controller.deleteAccount);
router.post("/me/delete-request", authenticate, controller.deleteAccount);

module.exports = router;
