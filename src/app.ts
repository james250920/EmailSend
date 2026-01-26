import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import routes from "./routes/index.routes";

dotenv.config();

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Rutas
app.get("/", (req, res) => {
  res.json({ message: "Express + Brevo API Backend funcionando" });
});

app.use(routes);

export default app;
