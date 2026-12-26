import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import routes from "./routes/index.routes";

dotenv.config();

const app = express();

// Behind the Coolify proxy: read the visitor's IP for the rate limit
app.set("trust proxy", 1);

const allowedOrigins = (
  process.env.ALLOWED_ORIGINS || "https://portafolio.menfroyt-dev.com,http://localhost:9000"
)
  .split(",")
  .map((origin) => origin.trim());

// Middlewares
app.use(cors({ origin: allowedOrigins, methods: ["POST"] }));
app.use(express.json({ limit: "20kb" }));

// Rutas
app.get("/", (req, res) => {
  res.json({ message: "API de contacto del portafolio funcionando" });
});

app.use(routes);

export default app;
