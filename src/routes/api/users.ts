import { Router } from "express";
import { verifyJWT } from "../../middleware/verifyJWT";
import { verifyRole } from "../../middleware/verifyRole";
import {
  getUsersSchema,
  updateUserSchema,
  updateUserRolesSchema,
  userParamSchema,
} from "../../validators/userValidator";
import { validate } from "../../middleware/validate";
import {
  getAllUsers,
  getUser,
  deleteUser,
  updateUser,
  updateUserRole,
  uploadProfilePicture,
  deleteProfilePicture
} from "../../controllers/usersController";
import { dynamicRateLimiter } from "../../middleware/rateLimiter";
import { uploadProfilePicture as upload } from '../../utils/profilePictureConfig';

const router = Router();

router.use(verifyJWT);
router.use(dynamicRateLimiter);

router.get("/", validate(getUsersSchema), verifyRole, getAllUsers); // Admin only
router.post(
  "/profile-picture",
  upload.single("profilePicture"),
  uploadProfilePicture,
);
router.delete("/profile-picture", deleteProfilePicture);

router
  .route("/:id")
    .get(validate(userParamSchema), getUser) // Own profile or admin
    .patch(validate(updateUserSchema), updateUser) // Own profile or admin
    .delete(validate(userParamSchema), verifyRole, deleteUser); // Admin only

router.patch(
  "/:id/role",
  validate(updateUserRolesSchema),
  verifyRole,
  updateUserRole,
); // Admin only

export default router;
