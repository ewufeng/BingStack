import express from "express";
import { initDb } from "./models/index.js";
import authRouter from "./routes/auth.route.js";

const app = express()
const PORT = process.env.PORT || 8080

app.use("/auth", authRouter)

await initDb()
app.listen(PORT, () => {
    console.log(`[server]: server is running at http://localhost:${PORT}`)
})
