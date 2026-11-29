INSERT INTO instructors (id, institutional_id, password_hash, display_name)
VALUES (
  '11111111-1111-4111-8111-111111111111',
  'prof.kabir',
  'campusguard-demo-salt-2026:1c10c2ffe6a2b181b41d58b3c064482646d02d24c098028d06e8174532de2bd3dfe7dbdbc6e8f36ec9e05d310b5dea2c7e33e1ad9c1448d809d88570f3f0ac38',
  'Prof. Kabir'
)
ON CONFLICT (id) DO UPDATE
SET institutional_id = EXCLUDED.institutional_id, password_hash = EXCLUDED.password_hash, display_name = EXCLUDED.display_name;

INSERT INTO students (id, student_number, display_name)
VALUES ('22222222-2222-4222-8222-222222222222', 'DEMO001', 'Demo Student')
ON CONFLICT (student_number) DO UPDATE
SET display_name = EXCLUDED.display_name;

INSERT INTO courses (id, course_code, title, instructor_id)
VALUES (
  '33333333-3333-4333-8333-333333333333',
  'CSE3206',
  'Software Engineering Sessional',
  (SELECT id FROM instructors WHERE institutional_id = 'prof.kabir')
)
ON CONFLICT (course_code) DO UPDATE
SET title = EXCLUDED.title, instructor_id = EXCLUDED.instructor_id;

INSERT INTO enrollments (course_id, student_id)
SELECT c.id, s.id
FROM courses c
CROSS JOIN students s
WHERE c.course_code = 'CSE3206' AND s.student_number = 'DEMO001'
ON CONFLICT DO NOTHING;
