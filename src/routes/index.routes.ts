import { Router } from "express";
import { sendEmail } from "../controllers/sendEmail";
import { createContact } from "../controllers/createContact";

const router = Router();

// Rutas de email
router.post("/send-email", sendEmail);

// Rutas de contactos
router.post("/create-contact", createContact);

export default router;
