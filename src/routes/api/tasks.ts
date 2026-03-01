import { Router } from "express";
import {
  createTask,
  getTasks,
  getTask,
  updateTask,
  deleteTask,
  uploadAttachment,
} from "../../controllers/taskController";
import { validate } from "../../middleware/validate";
import {
  createTaskSchema,
  updateTaskSchema,
  getTasksSchema,
  userParamSchema,
} from "../../validators/taskValidator";
import { verifyJWT } from "../../middleware/verifyJWT";
import { upload } from "../../utils/uploadConfig";
import { dynamicRateLimiter } from "../../middleware/rateLimiter";
const router = Router();

router.use(verifyJWT);
router.use(dynamicRateLimiter);

router
  .route("/")
  .get(validate(getTasksSchema), getTasks)
  .post(validate(createTaskSchema), createTask);
router
  .route("/:id")
  .get(validate(userParamSchema), getTask)
  .patch(validate(updateTaskSchema), updateTask)
  .delete(validate(userParamSchema), deleteTask);
router.post(
  "/:id/upload",
  validate(userParamSchema),
  upload.single("attachment"),
  uploadAttachment,
);

export default router;
