import { z } from "zod";

export const adminLoginSchema = z.object({
  username: z.string().trim().min(1, "Enter your admin username."),
  password: z.string().min(1, "Enter your password."),
});
export type AdminLoginFormValues = z.infer<typeof adminLoginSchema>;

export const questionSchema = z.object({
  title: z.string().trim().min(1, "Give this checkpoint a label."),
  prompt: z.string().trim().min(1, "Enter the mathematical challenge."),
  option_a: z.string().trim().min(1, "Option A is required."),
  option_b: z.string().trim().min(1, "Option B is required."),
  option_c: z.string().trim().min(1, "Option C is required."),
  option_d: z.string().trim().min(1, "Option D is required."),
  correct_option: z.enum(["A", "B", "C", "D"]),
  timer_seconds: z.coerce
    .number({ invalid_type_error: "Enter the timer in seconds." })
    .int("Timer must be a whole number of seconds.")
    .min(5, "Timer must be at least 5 seconds.")
    .max(3600, "Timer cannot exceed 3600 seconds."),
  points: z.coerce
    .number({ invalid_type_error: "Enter the points value." })
    .int("Points must be a whole number.")
    .min(0, "Points cannot be negative.")
    .max(10000, "Points cannot exceed 10000."),
});
export type QuestionFormValues = z.infer<typeof questionSchema>;

export const settingsSchema = z
  .object({
    event_open: z.boolean(),
    require_fullscreen: z.boolean(),
    lock_on_tab_switch: z.boolean(),
    geofence_enabled: z.boolean(),
    latitude: z.union([z.coerce.number(), z.literal("")]).nullable(),
    longitude: z.union([z.coerce.number(), z.literal("")]).nullable(),
    radius_meters: z.coerce.number().int().min(50).max(5000),
  })
  .refine((v) => !v.geofence_enabled || (v.latitude !== "" && v.longitude !== ""), {
    message: "Campus latitude and longitude are required when geofencing is on.",
    path: ["latitude"],
  });
export type SettingsFormValues = z.infer<typeof settingsSchema>;
