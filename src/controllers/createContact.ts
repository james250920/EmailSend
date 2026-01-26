import { Request, Response } from "express";
import { ContactsApi, CreateContact } from "@getbrevo/brevo";

export const createContact = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, firstName, lastName, attributes } = req.body;

    // Validaciones
    if (!email) {
      res.status(400).json({ 
        success: false, 
        error: "El campo email es requerido" 
      });
      return;
    }

    // Configura la API key
    const contactAPI = new ContactsApi();
    contactAPI.setApiKey(0, process.env.BREVO_API_KEY || "");

    const contact = new CreateContact();
    contact.email = email;
    contact.attributes = {
      FIRSTNAME: firstName || "",
      LASTNAME: lastName || "",
      ...attributes,      // Atributos opcionales adicionales
    };

    const response = await contactAPI.createContact(contact);
    res.json({ success: true, data: response.body });
  } catch (error: any) {
    console.error("Error creando contacto:", error);
    res.status(500).json({ success: false, error: error.message || "Error al crear contacto" });
  }
};
