import { z } from "zod";

export const createWatchSchema = z.object({
  name: z.string().min(1, "Názov je povinný").max(100),
  category: z.string().min(2).max(4),
  keywords: z.array(z.string()).default([]),
  minPrice: z.number().int().min(0).nullable().optional(),
  maxPrice: z.number().int().min(0).nullable().optional(),
});

export const updateWatchSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  category: z.string().min(2).max(4).optional(),
  keywords: z.array(z.string()).optional(),
  minPrice: z.number().int().min(0).nullable().optional(),
  maxPrice: z.number().int().min(0).nullable().optional(),
  isActive: z.boolean().optional(),
});

export const pushSubscribeSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string(),
    auth: z.string(),
  }),
});
