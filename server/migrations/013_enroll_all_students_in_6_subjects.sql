-- Migration 013: Enroll all 86 active (3rd Sem) students into all 6 subjects (CA-301..CA-391)
INSERT OR IGNORE INTO course_enrollments (id, student_id, course_id)
SELECT
  'ENR-' || s.id || '-' || c.code,
  s.id,
  c.id
FROM students s
CROSS JOIN courses c
WHERE s.semester LIKE '3rd Sem%'
  AND c.id IN ('CRS-CA301', 'CRS-CA302', 'CRS-CA303', 'CRS-CA304', 'CRS-CA305', 'CRS-CA391');

-- Keep denormalized courses.enrolled count synchronized
UPDATE courses
SET enrolled = (
  SELECT COUNT(*)
  FROM course_enrollments ce
  WHERE ce.course_id = courses.id
);

