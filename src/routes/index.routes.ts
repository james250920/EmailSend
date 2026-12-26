import { Router } from "express";
import { contact } from "../controllers/contact";
import { rateLimit } from "../middleware/rateLimit";

const router = Router();

// Portfolio contact form: 5 messages per visitor every 15 minutes
router.post("/contact", rateLimit({ max: 5, windowMs: 15 * 60 * 1000 }), contact);

export default router;
