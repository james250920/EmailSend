import { Request, Response } from "express";
import {
  TransactionalEmailsApi,
  SendSmtpEmail,
  TransactionalEmailsApiApiKeys
} from "@getbrevo/brevo";

/**
 * Envía un email transaccional usando Brevo API.
 * Soporta texto plano o HTML, incluyendo headers, replyTo y adjuntos.
 * Acepta tanto formato simplificado como formato Brevo API.
 */
export const sendEmail = async (req: Request, res: Response): Promise<void> => {
  try {
    // Soporta ambos formatos: simplificado y formato Brevo API
    const {
      // Formato simplificado
      toEmail,
      toName,
      senderName,
      senderEmail,
      // Formato Brevo API
      sender,
      to,
      // Campos comunes
      subject,
      textContent,
      htmlContent,
      replyTo,
      replyToEmail,
      replyToName,
      headers,
      attachments,
      attachment
    } = req.body;

    // -------- Normaliza datos (acepta ambos formatos) --------
    let finalSender;
    if (sender) {
      finalSender = sender;
    } else {
      finalSender = {
        name: senderName || "Remitente",
        email: senderEmail || process.env.SENDER_EMAIL || ""
      };
    }

    let finalTo;
    if (to && Array.isArray(to)) {
      finalTo = to;
    } else if (toEmail) {
      finalTo = [{ email: toEmail, name: toName || "" }];
    } else {
      finalTo = null;
    }

    // -------- Validaciones --------
    if (!finalTo || finalTo.length === 0) {
      res.status(400).json({
        success: false,
        error: "Falta el campo requerido: to (array) o toEmail (string)"
      });
      return;
    }

    if (!subject) {
      res.status(400).json({
        success: false,
        error: "Falta el campo requerido: subject"
      });
      return;
    }

    if (!textContent && !htmlContent) {
      res.status(400).json({
        success: false,
        error: "Debes proporcionar al menos textContent o htmlContent"
      });
      return;
    }

    if (!process.env.BREVO_API_KEY) {
      res.status(500).json({
        success: false,
        error: "API key de Brevo no configurada"
      });
      return;
    }

    // -------- Configura la API de Brevo --------
    const api = new TransactionalEmailsApi();
    api.setApiKey(TransactionalEmailsApiApiKeys.apiKey, process.env.BREVO_API_KEY);

    // -------- Construye el email --------
    const email = new SendSmtpEmail();
    email.subject = subject;
    email.sender = finalSender;
    email.to = finalTo;

    // Opcionales - replyTo (soporta ambos formatos)
    if (replyTo) {
      email.replyTo = replyTo;
    } else if (replyToEmail) {
      email.replyTo = { email: replyToEmail, name: replyToName || "" };
    }

    // Headers
    if (headers && typeof headers === "object") {
      email.headers = headers;
    }

    // Adjuntos (soporta ambos formatos)
    const finalAttachments = attachment || attachments;
    if (finalAttachments && Array.isArray(finalAttachments)) {
      email.attachment = finalAttachments;
    }

    // Prioriza HTML si se provee, sino texto
    if (htmlContent) {
      email.htmlContent = htmlContent;
    } else {
      email.textContent = textContent!;
    }

    // -------- Envía el email --------
    const result = await api.sendTransacEmail(email);

    res.status(201).json({
      success: true,
      message: "Email enviado correctamente",
      messageId: result.body?.messageId,
      raw: result.body
    });
  } catch (err: any) {
    console.error("Error enviando email:", err);

    // Extrae posible body de la respuesta de Brevo
    const brevoErr = err.response?.body || {};
    const message = brevoErr.message || err.message || "Error desconocido al enviar email";
    const code = brevoErr.code || err.code || "UNKNOWN_ERROR";

    res.status(err.status || 500).json({
      success: false,
      error: message,
      code,
      details: brevoErr
    });
  }
};
