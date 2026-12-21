import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name."),
  usn: z
    .string()
    .trim()
    .min(3, "Enter your USN.")
    .transform((v) => v.toUpperCase()),
  phone: z
    .string()
    .trim()
    .regex(/^\d{10}$/, "Enter a valid 10-digit mobile number."),
});

export type RegisterFormValues = z.infer<typeof registerSchema>;
