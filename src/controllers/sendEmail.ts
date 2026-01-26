import { Request, Response } from "express";
import { TransactionalEmailsApi, SendSmtpEmail } from "@getbrevo/brevo";

/**
 * Envía un email transaccional usando Brevo API
 * Soporta tanto texto plano (textContent) como HTML (htmlContent)
 */
export const sendEmail = async (req: Request, res: Response): Promise<void> => {
  try {
    const { 
      toEmail, 
      toName, 
      subject, 
      textContent, 
      htmlContent,
      senderName,
      senderEmail,
    } = req.body;

    // Validaciones
    if (!toEmail || !subject) {
      res.status(400).json({ 
        success: false, 
        error: "Faltan campos requeridos: toEmail, subject" 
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

    // Configura la API de Brevo
    const apiInstance = new TransactionalEmailsApi();
    apiInstance.setApiKey(0, process.env.BREVO_API_KEY || "");

    // Construye el email
    const sendSmtpEmail = new SendSmtpEmail();
    sendSmtpEmail.subject = subject;
    sendSmtpEmail.sender = { 
      name: senderName, 
      email: senderEmail 
    };
    sendSmtpEmail.to = [{ 
      email: toEmail, 
      name: toName || "" 
    }];

    // Asigna contenido (prioridad a HTML si ambos están presentes)
    if (htmlContent) {
      sendSmtpEmail.htmlContent = htmlContent;
    }
    if (textContent) {
      sendSmtpEmail.textContent = textContent;
    }

    // Envía el email
    const result = await apiInstance.sendTransacEmail(sendSmtpEmail);
    
    console.log("Email enviado exitosamente:", result.body);
    
    res.json({ 
      success: true, 
      message: "Email enviado correctamente",
      data: result.body,
      messageId: result.body.messageId
    });
  } catch (error: any) {
    console.error("Error enviando email:", error);
    
    // Manejo específico de errores de Brevo
    const errorMessage = error.response?.body?.message || error.message || "Error al enviar email";
    const errorCode = error.response?.body?.code || error.code;
    
    res.status(error.status || 500).json({ 
      success: false, 
      error: errorMessage,
      code: errorCode
    });
  }
};



