import { z } from 'zod';

export const serviceSchema = z.object({
  title: z.string().min(1, 'Title is required').max(255),
  description: z.string().optional(),
  durationMins: z.number().int().positive().refine(
    (val) => [15, 30, 45, 60, 90].includes(val),
    'Duration must be 15, 30, 45, 60, or 90 minutes'
  ),
  priceCents: z.number().int().nonnegative(),
  currency: z.string().length(3).default('USD'),
  bufferMins: z.number().int().nonnegative().default(15),
  locationType: z.enum(['IN_PERSON', 'ONLINE', 'HYBRID']).default('ONLINE'),
  address: z.string().optional(),
  videoLink: z.string().url().optional().or(z.literal('')),
  isActive: z.boolean().default(true),
});

export const availabilityRuleSchema = z.object({
  dayOfWeek: z.number().int().min(0).max(6),
  startTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Invalid time format (HH:mm)'),
  endTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Invalid time format (HH:mm)'),
}).refine((data) => data.startTime < data.endTime, {
  message: 'End time must be after start time',
  path: ['endTime'],
});

export const availabilityOverrideSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)'),
  isUnavailable: z.boolean().default(false),
  startTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/).optional(),
  endTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/).optional(),
  note: z.string().max(255).optional(),
}).refine((data) => {
  if (data.isUnavailable) return true;
  return data.startTime && data.endTime && data.startTime < data.endTime;
}, {
  message: 'Custom hours require valid start and end times',
  path: ['startTime'],
});

export const coachProfileSchema = z.object({
  headline: z.string().max(255).optional(),
  bio: z.string().optional(),
  cancellationWindowHours: z.number().int().nonnegative().default(24),
  specialties: z.array(z.string()).optional(),
});

export const bookingSchema = z.object({
  serviceId: z.string().uuid(),
  clientName: z.string().min(1, 'Name is required').max(255),
  clientEmail: z.string().email('Invalid email address'),
  clientPhone: z.string().max(50).optional(),
  intakeNotes: z.string().optional(),
  startTimeUtc: z.string().datetime(),
  manageToken: z.string().optional(),
});

export const bookingManagementSchema = z.object({
  manageToken: z.string().min(1),
  action: z.enum(['reschedule', 'cancel']),
  newStartTimeUtc: z.string().datetime().optional(),
  cancellationReason: z.string().optional(),
}).refine((data) => {
  if (data.action === 'reschedule') return !!data.newStartTimeUtc;
  return true;
}, {
  message: 'New start time required for reschedule',
  path: ['newStartTimeUtc'],
});

export const signupSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.enum(['COACH', 'CLIENT']).default('CLIENT'),
});

export type ServiceInput = z.infer<typeof serviceSchema>;
export type AvailabilityRuleInput = z.infer<typeof availabilityRuleSchema>;
export type AvailabilityOverrideInput = z.infer<typeof availabilityOverrideSchema>;
export type CoachProfileInput = z.infer<typeof coachProfileSchema>;
export type BookingInput = z.infer<typeof bookingSchema>;
export type BookingManagementInput = z.infer<typeof bookingManagementSchema>;
export type SignupInput = z.infer<typeof signupSchema>;