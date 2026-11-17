import express from "express";
import { initDb } from "./models/index.js";

process.loadEnvFile()

const app = express()
const PORT = process.env.PORT || 3000

app.use(express.json())

await initDb()
app.listen(PORT, () => {
    console.log(`[server]: server is running at http://localhost:${PORT}`)
})