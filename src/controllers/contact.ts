import { Request, Response } from "express";
import { SendSmtpEmail, TransactionalEmailsApi, TransactionalEmailsApiApiKeys } from "@getbrevo/brevo";

// The recipient lives only on the server: callers can never choose where mail goes
const CONTACT_TO_EMAIL = process.env.CONTACT_TO_EMAIL || "jamesfrankmendozarios@gmail.com";
const SENDER_EMAIL = process.env.SENDER_EMAIL || CONTACT_TO_EMAIL;

const LIMITS = { name: 100, email: 254, subject: 120, message: 5000 };
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface ContactForm {
  name: string;
  email: string;
  subject: string;
  message: string;
}

const escapeHtml = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

// Single-line fields end up in mail headers: drop line breaks
const singleLine = (text: string) => text.replace(/[\r\n]+/g, " ").trim();

function parseForm(body: unknown): ContactForm | string {
  const data = (body ?? {}) as Record<string, unknown>;
  const field = (key: keyof ContactForm) => (typeof data[key] === "string" ? (data[key] as string) : "");

  const form: ContactForm = {
    name: singleLine(field("name")),
    email: singleLine(field("email")),
    subject: singleLine(field("subject")),
    message: field("message").trim(),
  };

  for (const key of Object.keys(LIMITS) as (keyof ContactForm)[]) {
    if (!form[key]) return `Falta el campo: ${key}`;
    if (form[key].length > LIMITS[key]) return `El campo ${key} supera ${LIMITS[key]} caracteres`;
  }
  if (!EMAIL_PATTERN.test(form.email)) return "El email no es válido";
  return form;
}

function buildHtml({ name, email, subject, message }: ContactForm): string {
  const safe = {
    name: escapeHtml(name),
    email: escapeHtml(email),
    subject: escapeHtml(subject),
    message: escapeHtml(message).replace(/\n/g, "<br>"),
  };
  return `
<div style="font-family: Arial, Helvetica, sans-serif; color: #333; line-height: 1.6;">
  <h2 style="color: #2c3e50; border-bottom: 2px solid #eaeaea; padding-bottom: 8px;">Nuevo mensaje de contacto</h2>
  <table width="100%" cellpadding="6" cellspacing="0" style="border-collapse: collapse; margin-top: 10px;">
    <tr><td style="font-weight: bold; width: 90px;">De:</td><td>${safe.name}</td></tr>
    <tr><td style="font-weight: bold;">Email:</td><td>${safe.email}</td></tr>
    <tr><td style="font-weight: bold;">Asunto:</td><td>${safe.subject}</td></tr>
  </table>
  <hr style="border: none; border-top: 1px solid #eaeaea; margin: 20px 0;">
  <h3 style="margin-bottom: 8px; color: #2c3e50;">Mensaje</h3>
  <div style="background-color: #f9f9f9; padding: 12px; border-radius: 6px;">${safe.message}</div>
  <p style="margin-top: 20px; font-size: 12px; color: #777;">Enviado desde el formulario de contacto del portafolio.</p>
</div>`;
}

export const contact = async (req: Request, res: Response): Promise<void> => {
  // Honeypot: real visitors never see this field, bots fill it in. Pretend success.
  if (typeof req.body?.website === "string" && req.body.website.trim() !== "") {
    res.status(201).json({ success: true });
    return;
  }

  const form = parseForm(req.body);
  if (typeof form === "string") {
    res.status(400).json({ success: false, error: form });
    return;
  }

  if (!process.env.BREVO_API_KEY) {
    console.error("BREVO_API_KEY no está configurada");
    res.status(500).json({ success: false, error: "No se pudo enviar el mensaje" });
    return;
  }

  try {
    const api = new TransactionalEmailsApi();
    api.setApiKey(TransactionalEmailsApiApiKeys.apiKey, process.env.BREVO_API_KEY);

    const email = new SendSmtpEmail();
    email.sender = { name: "Portafolio", email: SENDER_EMAIL };
    email.to = [{ email: CONTACT_TO_EMAIL }];
    email.replyTo = { email: form.email, name: form.name };
    email.subject = `[Portafolio] ${form.subject}`;
    email.htmlContent = buildHtml(form);
    email.textContent = `De: ${form.name} <${form.email}>\nAsunto: ${form.subject}\n\n${form.message}`;

    await api.sendTransacEmail(email);
    res.status(201).json({ success: true });
  } catch (err) {
    // Log the provider's details, but never send them to the browser
    console.error("Error enviando email:", err);
    res.status(502).json({ success: false, error: "No se pudo enviar el mensaje" });
  }
};
