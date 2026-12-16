import { z } from 'zod';

export const singleLeadSchema = z.object({
  firstName: z.string().min(1, 'First Name is required'),
  lastName: z.string().optional(),
  gender: z.string().optional(),
  dateOfBirth: z.string().optional(),
  mobile: z
    .string()
    .min(1, 'Mobile number is required')
    .refine((val) => val.replace(/\D/g, '').length >= 10, {
      message: 'Mobile number must be at least 10 digits',
    }),
  whatsapp: z.string().optional(),
  email: z
    .string()
    .optional()
    .refine((val) => !val || val.trim() === '' || z.string().email().safeParse(val).success, {
      message: 'Invalid email address format',
    }),
  fatherName: z.string().optional(),
  motherName: z.string().optional(),
  guardianMobile: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  pincode: z.string().optional(),
  qualification: z.string().optional(),
  passingYear: z.string().optional(),
  percentage: z.string().optional(),
  interestedCourse: z.string().min(1, 'Interested Course is required'),
  preferredBranch: z.string().optional(),
  preferredBatch: z.string().optional(),
  remarks: z.string().optional(),
});

export type SingleLeadFormValues = z.infer<typeof singleLeadSchema>;

export const leadEntryUserSchema = z
  .object({
    institutionName: z.string().optional(),
    contactPersonName: z.string().min(1, 'Contact Person Name is required'),
    mobile: z.string().min(10, 'Mobile number must be at least 10 digits'),
    email: z.string().email('Invalid email address'),
    username: z.string().min(3, 'Username must be at least 3 characters'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string().min(6, 'Confirm Password is required'),
    status: z.enum(['ACTIVE', 'INACTIVE']).default('ACTIVE'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ['confirmPassword'],
  });

export type LeadEntryUserFormValues = z.infer<typeof leadEntryUserSchema>;
