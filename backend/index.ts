import express from "express";

process.loadEnvFile()

const app = express()
const PORT = process.env.PORT || 3000

app.use(express.json())

app.listen(PORT, () => {
    console.log(`[server]: server is running at http://localhost:${PORT}`)
})