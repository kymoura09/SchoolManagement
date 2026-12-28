-- Demo data for UI review (idempotent). Run: psql -f database/demo_seed.sql
BEGIN;

DO $$
DECLARE
  uid bigint;
  yid bigint;
  cid bigint;
  subj bigint;
  obj1 bigint;
  obj2 bigint;
  st1 bigint;
  st2 bigint;
  st3 bigint;
  inv bigint;
BEGIN
  SELECT id INTO uid FROM school_units ORDER BY id LIMIT 1;
  IF uid IS NULL THEN RAISE NOTICE 'no unit'; RETURN; END IF;

  SELECT id INTO yid FROM academic_years WHERE unit_id = uid LIMIT 1;
  IF yid IS NULL THEN
    INSERT INTO academic_years (unit_id, name, starts_on, ends_on, semester, is_active, created_at, updated_at)
    VALUES (uid, '2025/2026', '2025-07-01', '2026-06-30', 'ganjil', true, now(), now()) RETURNING id INTO yid;
  END IF;

  INSERT INTO majors (unit_id, code, name, program_type, created_at, updated_at)
  SELECT uid, 'TKJ', 'Teknik Komputer & Jaringan', 'kompetensi_keahlian', now(), now()
  WHERE NOT EXISTS (SELECT 1 FROM majors WHERE unit_id = uid AND code = 'TKJ');

  SELECT id INTO cid FROM classrooms WHERE unit_id = uid AND name = 'X TKJ 1' LIMIT 1;
  IF cid IS NULL THEN
    INSERT INTO classrooms (unit_id, academic_year_id, name, phase, grade, created_at, updated_at)
    VALUES (uid, yid, 'X TKJ 1', 'E', '10', now(), now()) RETURNING id INTO cid;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM classrooms WHERE unit_id = uid AND name = 'XI TKJ 1') THEN
    INSERT INTO classrooms (unit_id, academic_year_id, name, phase, grade, created_at, updated_at)
    VALUES (uid, yid, 'XI TKJ 1', 'F', '11', now(), now());
  END IF;

  SELECT id INTO subj FROM subjects WHERE unit_id = uid AND code = 'MTK' LIMIT 1;
  IF subj IS NULL THEN
    INSERT INTO subjects (unit_id, code, name, phase, hours_per_week, created_at, updated_at)
    VALUES (uid, 'MTK', 'Matematika', 'E', 4, now(), now()) RETURNING id INTO subj;
  END IF;
  INSERT INTO subjects (unit_id, code, name, phase, hours_per_week, created_at, updated_at)
  SELECT uid, 'BIND', 'Bahasa Indonesia', 'E', 4, now(), now()
  WHERE NOT EXISTS (SELECT 1 FROM subjects WHERE unit_id = uid AND code = 'BIND');

  INSERT INTO teachers (unit_id, name, nip, position, phone, created_at, updated_at)
  SELECT uid, 'Budi Santoso, S.Pd', '198501012010011001', 'guru', '081234567001', now(), now()
  WHERE NOT EXISTS (SELECT 1 FROM teachers WHERE unit_id = uid);

  INSERT INTO students (unit_id, classroom_id, name, nisn, nipd, gender, phone, status, created_at, updated_at)
  SELECT uid, cid, 'Ahmad Fauzi', '0012345678', '2025001', 'L', '081234567801', 'active', now(), now()
  WHERE NOT EXISTS (SELECT 1 FROM students WHERE unit_id = uid AND nisn = '0012345678');
  INSERT INTO students (unit_id, classroom_id, name, nisn, nipd, gender, phone, status, created_at, updated_at)
  SELECT uid, cid, 'Siti Nurhaliza', '0012345679', '2025002', 'P', '081234567802', 'active', now(), now()
  WHERE NOT EXISTS (SELECT 1 FROM students WHERE unit_id = uid AND nisn = '0012345679');
  INSERT INTO students (unit_id, classroom_id, name, nisn, nipd, gender, phone, status, created_at, updated_at)
  SELECT uid, cid, 'Rizky Pratama', '0012345680', '2025003', 'L', '081234567803', 'active', now(), now()
  WHERE NOT EXISTS (SELECT 1 FROM students WHERE unit_id = uid AND nisn = '0012345680');

  SELECT id INTO st1 FROM students WHERE unit_id = uid AND nisn = '0012345678';
  SELECT id INTO st2 FROM students WHERE unit_id = uid AND nisn = '0012345679';
  SELECT id INTO st3 FROM students WHERE unit_id = uid AND nisn = '0012345680';

  SELECT id INTO obj1 FROM learning_objectives WHERE unit_id = uid AND code = 'TP-01' LIMIT 1;
  IF obj1 IS NULL THEN
    INSERT INTO learning_objectives (unit_id, subject_id, phase, code, description, created_at, updated_at)
    VALUES (uid, subj, 'E', 'TP-01', 'Menyelesaikan persamaan linear satu variabel', now(), now()) RETURNING id INTO obj1;
  END IF;
  SELECT id INTO obj2 FROM learning_objectives WHERE unit_id = uid AND code = 'TP-02' LIMIT 1;
  IF obj2 IS NULL THEN
    INSERT INTO learning_objectives (unit_id, subject_id, phase, code, description, created_at, updated_at)
    VALUES (uid, subj, 'E', 'TP-02', 'Menganalisis sistem persamaan linear dua variabel', now(), now()) RETURNING id INTO obj2;
  END IF;

  INSERT INTO assessment_scores (unit_id, student_id, learning_objective_id, subject_id, formative, summative, final_score, created_at, updated_at)
  VALUES
    (uid, st1, obj1, subj, 82, 88, 85, now(), now()),
    (uid, st1, obj2, subj, 70, 72, 71, now(), now()),
    (uid, st2, obj1, subj, 90, 92, 91, now(), now()),
    (uid, st2, obj2, subj, 86, 88, 87, now(), now())
  ON CONFLICT (student_id, learning_objective_id) DO NOTHING;

  IF NOT EXISTS (SELECT 1 FROM report_cards WHERE unit_id = uid) THEN
    INSERT INTO report_cards (unit_id, student_id, classroom_id, academic_year_id, semester, status, sick_days, permission_days, absent_days, created_at, updated_at)
    VALUES
      (uid, st1, cid, yid, 'ganjil', 'draft', 1, 0, 0, now(), now()),
      (uid, st2, cid, yid, 'ganjil', 'submitted', 0, 1, 0, now(), now()),
      (uid, st3, cid, yid, 'ganjil', 'verified', 0, 0, 1, now(), now());
  END IF;

  IF NOT EXISTS (SELECT 1 FROM invoices WHERE unit_id = uid) THEN
    INSERT INTO invoices (unit_id, student_id, invoice_number, title, amount, paid_amount, due_date, status, created_at, updated_at)
    VALUES
      (uid, st1, 'INV-202512-' || st1, 'SPP Desember 2025', 350000, 0, current_date + 3, 'unpaid', now(), now()),
      (uid, st2, 'INV-202512-' || st2, 'SPP Desember 2025', 350000, 350000, current_date - 5, 'paid', now(), now()),
      (uid, st3, 'INV-202512-' || st3, 'SPP Desember 2025', 350000, 0, current_date - 2, 'unpaid', now(), now());

    SELECT id INTO inv FROM invoices WHERE unit_id = uid AND status = 'unpaid' LIMIT 1;
    INSERT INTO payments (unit_id, invoice_id, amount, method, reference, status, created_at, updated_at)
    VALUES (uid, inv, 350000, 'transfer', 'BCA-20251220-001', 'pending', now(), now());
  END IF;

  INSERT INTO spmb_registrations (unit_id, academic_year_id, registration_number, full_name, nisn, jalur, target_grade, phone, document_status, status, created_at, updated_at)
  SELECT uid, yid, 'SPMB-' || uid || '-0001', 'Dewi Lestari', '0012345690', 'domisili', '1', '081234567899', 'pending', 'submitted', now(), now()
  WHERE NOT EXISTS (SELECT 1 FROM spmb_registrations WHERE unit_id = uid AND registration_number = 'SPMB-' || uid || '-0001');
  INSERT INTO spmb_registrations (unit_id, academic_year_id, registration_number, full_name, nisn, jalur, target_grade, phone, document_status, status, created_at, updated_at)
  SELECT uid, yid, 'SPMB-' || uid || '-0002', 'Bayu Prakoso', '0012345691', 'prestasi', '1', '081234567898', 'verified', 'submitted', now(), now()
  WHERE NOT EXISTS (SELECT 1 FROM spmb_registrations WHERE unit_id = uid AND registration_number = 'SPMB-' || uid || '-0002');

  INSERT INTO attendances (unit_id, student_id, classroom_id, date, status, method, created_at, updated_at)
  VALUES (uid, st1, cid, current_date, 'hadir', 'qr', now(), now())
  ON CONFLICT (student_id, date) DO NOTHING;

  INSERT INTO wa_message_logs (unit_id, idempotency_key, event_type, recipient, message, provider, status, attempts, created_at, updated_at)
  VALUES
    (uid, 'spp:' || uid || ':demo:invoice_created', 'invoice_created', '6281234567899', 'Tagihan SPP Desember jatuh tempo.', 'official_cloud_api', 'delivered', 1, now(), now()),
    (uid, 'spp:' || uid || ':demo:invoice_due_soon', 'invoice_due_soon', '6281234567898', 'Pengingat jatuh tempo SPP.', 'official_cloud_api', 'failed', 3, now(), now())
  ON CONFLICT (idempotency_key) DO NOTHING;
END $$;

COMMIT;
