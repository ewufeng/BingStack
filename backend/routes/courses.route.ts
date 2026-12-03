import { Router } from "express";
import { getAllCourses } from "../models/course.js";

const coursesRouter = Router();

coursesRouter.get("/", async (_req, res) => {
    res.set("Cache-Control", "no-store");
    try {
        res.json({ courses: await getAllCourses() });
    } catch (error) {
        console.error("Unable to load courses:", error);
        res.status(500).json({ error: "Unable to load courses." });
    }
});

export default coursesRouter;
