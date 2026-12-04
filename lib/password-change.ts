import { z } from "zod";

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(12, "Паролата трябва да е поне 12 символа.")
      .max(128, "Паролата е прекалено дълга."),
    newPassword: z
      .string()
      .min(12, "Паролата трябва да е поне 12 символа.")
      .max(128, "Паролата е прекалено дълга."),
  })
  .strict()
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "Новата парола трябва да е различна от текущата.",
    path: ["newPassword"],
  });
