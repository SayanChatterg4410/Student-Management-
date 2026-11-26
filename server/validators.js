import { z } from 'zod';

/**
 * Reusable Express middleware to validate request payload with Zod schemas
 * @param {z.ZodSchema} schema - Zod schema to validate against
 * @param {'body' | 'query' | 'params'} [source='body'] - Request property to validate
 */
export function validate(schema, source = 'body') {
  return (req, res, next) => {
    try {
      const parsed = schema.parse(req[source]);
      req[source] = parsed;
      next();
    } catch (err) {
      next(err);
    }
  };
}

// -------------------------------------------------------------
// Authentication Schemas
// -------------------------------------------------------------
export const loginSchema = z.object({
  email: z.string().trim().email('Valid institutional email address is required.'),
  password: z.string().min(1, 'Password is required.')
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(100),
  email: z.string().trim().email('Valid institutional email address is required.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
  role: z.string().optional().default('Scholar'),
  facultyCode: z.string().trim().optional()
});

export const createTeacherSchema = z.object({
  name: z.string().trim().min(2, 'Faculty name must be at least 2 characters.').max(100),
  email: z.string().trim().email('Valid institutional email address is required.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
  role: z.string().trim().optional().default('Faculty')
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Valid institutional email address is required.')
});

export const resetPasswordSchema = z.object({
  email: z.string().trim().email('Valid institutional email address is required.'),
  code: z.string().trim().min(4, 'Verification code is required.').max(32),
  newPassword: z.string().min(6, 'New password must be at least 6 characters.').max(128)
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters.').max(128)
});

export const updateAvatarSchema = z.object({
  avatar: z
    .string()
    .trim()
    .min(1, 'Avatar value is required.')
    .max(2_000_000, 'Avatar payload exceeds maximum 2MB size.')
    .refine(
      (val) =>
        val.startsWith('https://') ||
        val.startsWith('http://') ||
        /^data:image\/(png|jpeg|jpg|gif|webp|svg\+xml)[;,]/i.test(val),
      'Avatar must be a valid HTTP(S) URL or supported image data URI.'
    )
});

// -------------------------------------------------------------
// Student Record Schemas
// -------------------------------------------------------------
const guardianSchema = z.object({
  name: z.string().trim().optional().default(''),
  relation: z.string().trim().optional().default('Parent'),
  phone: z.string().trim().optional().default('')
}).optional();

export const createStudentSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(100),
  email: z.string().trim().email('Valid student email is required.'),
  phone: z.string().trim().optional().default(''),
  department: z.string().trim().min(2, 'Academic department is required.').default('Computer Science'),
  year: z.enum(['1st Year', '2nd Year', '3rd Year', '4th Year', 'Graduate']).optional().default('1st Year'),
  semester: z.string().trim().optional().default('Spring 2026'),
  gpa: z.number().min(0).max(4.0).optional().default(0.0),
  attendance: z.number().min(0).max(100).optional().default(100),
  status: z.enum(['Active', 'At Risk', 'Probation', 'Graduated', 'Suspended']).optional().default('Active'),
  tuitionStatus: z.enum(['Paid', 'Pending', 'Overdue']).optional().default('Paid'),
  avatar: z.string().url('Avatar must be a valid URL.').optional().or(z.literal('')),
  bio: z.string().max(1000).optional().default(''),
  guardian: guardianSchema
});

export const updateStudentSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  email: z.string().trim().email().optional(),
  phone: z.string().trim().optional(),
  department: z.string().trim().min(2).optional(),
  year: z.enum(['1st Year', '2nd Year', '3rd Year', '4th Year', 'Graduate']).optional(),
  semester: z.string().trim().optional(),
  gpa: z.number().min(0).max(4.0).optional(),
  attendance: z.number().min(0).max(100).optional(),
  status: z.enum(['Active', 'At Risk', 'Probation', 'Graduated', 'Suspended']).optional(),
  tuitionStatus: z.enum(['Paid', 'Pending', 'Overdue']).optional(),
  tuition_status: z.enum(['Paid', 'Pending', 'Overdue']).optional(),
  avatar: z.string().url().optional().or(z.literal('')),
  bio: z.string().max(1000).optional(),
  guardian: guardianSchema
});

export const importStudentsSchema = z.object({
  students: z.array(createStudentSchema).min(1, 'Import payload must contain at least one student record.')
});

// -------------------------------------------------------------
// Grade Evaluation Schemas
// -------------------------------------------------------------
export const createGradeSchema = z.object({
  code: z.string().trim().min(1).max(20).optional(),
  courseCode: z.string().trim().min(1).max(20).optional(),
  title: z.string().trim().min(1).max(150).optional(),
  courseTitle: z.string().trim().min(1).max(150).optional(),
  score: z.number().min(0, 'Score cannot be negative.').max(100, 'Score cannot exceed 100.'),
  semester: z.string().trim().optional().default('Spring 2026')
}).refine(data => !!(data.code || data.courseCode), {
  message: 'Course code is required.',
  path: ['courseCode']
}).refine(data => !!(data.title || data.courseTitle), {
  message: 'Course title is required.',
  path: ['courseTitle']
});

export const updateGradeSchema = z.object({
  score: z.union([z.number(), z.string()])
    .transform(v => Number(v))
    .refine(v => !Number.isNaN(v) && v >= 0 && v <= 100, 'Score must be between 0 and 100.')
});

// -------------------------------------------------------------
// Attendance Roll Call Schemas
// -------------------------------------------------------------
export const markAttendanceSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be formatted as YYYY-MM-DD.'),
  studentId: z.string().trim().min(1).optional(),
  status: z.enum(['Present', 'Absent', 'Late', 'Excused']).optional(),
  records: z.record(z.string(), z.string()).optional()
}).refine(data => !!(data.records || (data.studentId && data.status)), {
  message: 'Either studentId and status, or records object must be provided.'
});

export const bulkAttendanceSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be formatted as YYYY-MM-DD.'),
  studentIds: z.array(z.string().trim().min(1)).min(1, 'At least one student ID is required.'),
  status: z.enum(['Present', 'Absent', 'Late', 'Excused']).default('Present')
});

// -------------------------------------------------------------
// Academic Course Schemas
// -------------------------------------------------------------
export const createCourseSchema = z.object({
  code: z.string().trim().min(2, 'Course code is required.').max(20),
  title: z.string().trim().min(2, 'Course title is required.').max(150),
  department: z.string().trim().min(2, 'Department is required.').default('Computer Science'),
  credits: z.number().int().min(1).max(8).optional().default(3),
  instructor: z.string().trim().min(2, 'Instructor name is required.'),
  capacity: z.number().int().min(1).max(500).optional().default(40),
  schedule: z.string().trim().optional().default('Mon/Wed 10:00 AM')
});

// -------------------------------------------------------------
// Bulletin Notice Schemas
// -------------------------------------------------------------
export const createNoticeSchema = z.object({
  title: z.string().trim().min(2, 'Notice title is required.').max(200),
  content: z.string().trim().min(2, 'Notice content is required.'),
  category: z.string().trim().optional().default('Academic'),
  priority: z.enum(['Low', 'Normal', 'Urgent', 'High']).optional().default('Normal'),
  author: z.string().trim().optional().default('Institutional Administration')
});

// -------------------------------------------------------------
// Financial Invoice Schemas
// -------------------------------------------------------------
export const createInvoiceSchema = z.object({
  studentId: z.string().trim().min(1).optional(),
  student_id: z.string().trim().min(1).optional(),
  studentName: z.string().trim().optional(),
  student_name: z.string().trim().optional(),
  amount: z.union([z.number(), z.string()]).transform(v => Number(v)).refine(v => !isNaN(v) && v > 0, 'Invoice amount must be greater than zero.'),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Due date must be YYYY-MM-DD').optional(),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Due date must be YYYY-MM-DD').optional(),
  term: z.string().trim().optional(),
  description: z.string().trim().optional(),
  status: z.enum(['Paid', 'Pending', 'Overdue']).optional().default('Pending')
}).refine(data => !!(data.studentId || data.student_id), {
  message: 'Student ID is required for invoice creation.',
  path: ['studentId']
});

export const payInvoiceSchema = z.object({
  paymentMethod: z.string().trim().min(1).optional().default('Credit Card'),
  cardNumber: z.string().optional(),
  expDate: z.string().optional(),
  cvc: z.string().optional(),
  cardholderName: z.string().optional(),
  notes: z.string().optional(),
  amount: z.union([z.number(), z.string()]).optional().transform(v => v ? Number(v) : undefined)
});

// -------------------------------------------------------------
// Phase 5: Settings, Warnings, Roster Schemas
// -------------------------------------------------------------
export const updateSettingsSchema = z.record(z.string(), z.string());

export const dispatchAttendanceWarningSchema = z.object({
  studentId: z.string().trim().min(1, 'Student ID is required.'),
  threshold: z.number().min(10).max(100).optional().default(75),
  customMessage: z.string().optional()
});

export const enrollStudentSchema = z.object({
  studentId: z.string().trim().min(1, 'Student ID is required.')
});

export const updateSectionAttendanceSchema = z.object({
  exam_roll_no: z.string().trim().min(1).max(40).optional(),
  student_name: z.string().trim().min(2).max(120).optional(),
  is_flagged_name: z.union([z.boolean(), z.number().int().min(0).max(1)]).optional(),
  ca301: z.number().int().min(0).max(200).nullable().optional(),
  ca302: z.number().int().min(0).max(200).nullable().optional(),
  ca303: z.number().int().min(0).max(200).nullable().optional(),
  ca304: z.number().int().min(0).max(200).nullable().optional(),
  ca305: z.number().int().min(0).max(200).nullable().optional(),
  ca391: z.number().int().min(0).max(200).nullable().optional(),
  total_attended: z.number().int().min(0).max(1000).optional(),
  percentage: z.number().int().min(0).max(100).optional()
});

export const updateSectionMetaSchema = z.object({
  ca301_total: z.number().int().min(0).max(200).nullable().optional(),
  ca302_total: z.number().int().min(0).max(200).nullable().optional(),
  ca303_total: z.number().int().min(0).max(200).nullable().optional(),
  ca304_total: z.number().int().min(0).max(200).nullable().optional(),
  ca305_total: z.number().int().min(0).max(200).nullable().optional(),
  ca391_total: z.number().int().min(0).max(200).nullable().optional(),
  total_classes: z.number().int().min(1).max(1000).optional()
});

