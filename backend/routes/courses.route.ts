import { Router } from "express";
import { listCourses } from "../services/courses.service.js";

const coursesRouter = Router();

coursesRouter.get("/", listCourses);

export default coursesRouter;
