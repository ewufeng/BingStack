import type { Request, Response } from "express";
import { getAllCourses } from "../models/course.js";

export async function listCourses(_req: Request, res: Response): Promise<void> {
    res.set("Cache-Control", "no-store");
    try {
        res.json({ courses: await getAllCourses() });
    } catch (error) {
        console.error("Unable to load courses:", error);
        res.status(500).json({ error: "Unable to load courses." });
    }
}
