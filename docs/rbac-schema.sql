-- ============================================================================
-- SIMS RBAC + ABAC Schema (PostgreSQL 15+)
-- Covers: roles, permissions, role_permissions, user_role_assignments, audit_logs
-- ============================================================================

CREATE TABLE IF NOT EXISTS roles (
    id           BIGSERIAL PRIMARY KEY,
    code         VARCHAR(64)  NOT NULL UNIQUE,
    name         VARCHAR(120) NOT NULL,
    description  TEXT,
    is_system    BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS permissions (
    id           BIGSERIAL PRIMARY KEY,
    code         VARCHAR(128) NOT NULL UNIQUE,   -- e.g. e_rapor_intra.approve
    module       VARCHAR(64)  NOT NULL,
    action       VARCHAR(24)  NOT NULL,          -- create|read|update|delete|approve|lock|export
    description  TEXT,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT permissions_action_check
        CHECK (action IN ('create','read','update','delete','approve','lock','export'))
);
CREATE INDEX IF NOT EXISTS permissions_module_action_idx ON permissions (module, action);

CREATE TABLE IF NOT EXISTS role_permissions (
    id             BIGSERIAL PRIMARY KEY,
    role_id        BIGINT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id  BIGINT NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (role_id, permission_id)
);

-- ABAC assignment: user x role x unit (+ optional academic year / SK validity)
CREATE TABLE IF NOT EXISTS user_role_assignments (
    id               BIGSERIAL PRIMARY KEY,
    user_id          BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id          BIGINT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    unit_id          BIGINT NOT NULL REFERENCES school_units(id) ON DELETE CASCADE,
    scope_json       JSONB  NOT NULL DEFAULT '{}'::jsonb,  -- {academic_year_id, rombel_id, major_id, mapel_id, student_id}
    sk_number        VARCHAR(120),
    sk_document_url  TEXT,
    academic_year_id BIGINT REFERENCES academic_years(id) ON DELETE SET NULL,
    valid_from       DATE,
    valid_until      DATE,
    is_active        BOOLEAN NOT NULL DEFAULT TRUE,
    assigned_by      BIGINT REFERENCES users(id) ON DELETE SET NULL,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, role_id, unit_id, academic_year_id)
);
CREATE INDEX IF NOT EXISTS ura_user_unit_active_idx ON user_role_assignments (user_id, unit_id, is_active);
CREATE INDEX IF NOT EXISTS ura_scope_gin_idx ON user_role_assignments USING GIN (scope_json);

-- Audit trail for every sensitive action (state transition, payment verify, role grant, unlock request)
CREATE TABLE IF NOT EXISTS audit_logs (
    id           BIGSERIAL PRIMARY KEY,
    unit_id      BIGINT REFERENCES school_units(id) ON DELETE SET NULL,
    user_id      BIGINT REFERENCES users(id) ON DELETE SET NULL,
    role_code    VARCHAR(64),
    action       VARCHAR(24) NOT NULL,
    module       VARCHAR(64) NOT NULL,
    entity_type  VARCHAR(80) NOT NULL,
    entity_id    BIGINT,
    summary      TEXT,
    before_json  JSONB NOT NULL DEFAULT '{}'::jsonb,
    after_json   JSONB NOT NULL DEFAULT '{}'::jsonb,
    ip_address   INET,
    user_agent   TEXT,
    request_id   VARCHAR(64),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS audit_logs_unit_module_created_idx ON audit_logs (unit_id, module, created_at DESC);
CREATE INDEX IF NOT EXISTS audit_logs_entity_idx ON audit_logs (entity_type, entity_id);

-- OTP for parent WhatsApp number change
CREATE TABLE IF NOT EXISTS otp_verifications (
    id           BIGSERIAL PRIMARY KEY,
    user_id      BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    unit_id      BIGINT REFERENCES school_units(id) ON DELETE SET NULL,
    purpose      VARCHAR(48) NOT NULL,          -- whatsapp_phone_change
    target       VARCHAR(32) NOT NULL,          -- normalized 628...
    code_hash    VARCHAR(255) NOT NULL,
    expires_at   TIMESTAMPTZ NOT NULL,
    verified_at  TIMESTAMPTZ,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS otp_user_purpose_idx ON otp_verifications (user_id, purpose);

-- ----------------------------------------------------------------------------
-- Seed the 15 roles
-- ----------------------------------------------------------------------------
INSERT INTO roles (code, name) VALUES
    ('super_admin_yayasan',  'Super Admin Yayasan'),
    ('kepala_sekolah',       'Kepala Sekolah'),
    ('waka_kurikulum',       'Waka Kurikulum'),
    ('waka_kesiswaan',       'Waka Kesiswaan'),
    ('waka_sarpras',         'Waka Sarana & Prasarana'),
    ('waka_humas',           'Waka Humas & HUBIN / PKL / BKK'),
    ('ktu_operator',         'Kepala TU / Operator Unit'),
    ('bendahara',            'Bendahara / Keuangan SPP'),
    ('wali_kelas',           'Wali Kelas'),
    ('guru_mapel',           'Guru Mata Pelajaran'),
    ('koordinator_kokurikuler', 'Koordinator Kokurikuler / Projek'),
    ('guru_bk',              'Guru BK'),
    ('kepala_lab_perpus',    'Kepala Lab / Bengkel / Perpustakaan'),
    ('murid',                'Murid'),
    ('orang_tua',            'Orang Tua / Wali Murid')
ON CONFLICT (code) DO NOTHING;

-- ----------------------------------------------------------------------------
-- Parent-side equivalent: Prisma schema
-- ----------------------------------------------------------------------------
-- model Role {
--   id          BigInt            @id @default(autoincrement())
--   code        String            @unique
--   name        String
--   description String?
--   isSystem    Boolean           @default(true)
--   permissions RolePermission[]
--   assignments UserRoleAssignment[]
--   @@map("roles")
-- }
--
-- model Permission {
--   id      BigInt           @id @default(autoincrement())
--   code    String           @unique
--   module  String
--   action  String
--   roles   RolePermission[]
--   @@index([module, action])
--   @@map("permissions")
-- }
--
-- model RolePermission {
--   id           BigInt @id @default(autoincrement())
--   roleId       BigInt
--   permissionId BigInt
--   role         Role       @relation(fields: [roleId], references: [id], onDelete: Cascade)
--   permission   Permission @relation(fields: [permissionId], references: [id], onDelete: Cascade)
--   @@unique([roleId, permissionId])
--   @@map("role_permissions")
-- }
--
-- model UserRoleAssignment {
--   id             BigInt   @id @default(autoincrement())
--   userId         BigInt
--   roleId         BigInt
--   unitId         BigInt
--   scopeJson      Json     @default("{}")
--   skNumber       String?
--   skDocumentUrl  String?
--   academicYearId BigInt?
--   validFrom      DateTime?
--   validUntil     DateTime?
--   isActive       Boolean  @default(true)
--   assignedBy     BigInt?
--   @@unique([userId, roleId, unitId, academicYearId])
--   @@index([userId, unitId, isActive])
--   @@map("user_role_assignments")
-- }
--
-- model AuditLog {
--   id         BigInt    @id @default(autoincrement())
--   unitId     BigInt?
--   userId     BigInt?
--   roleCode   String?
--   action     String
--   module     String
--   entityType String
--   entityId   BigInt?
--   summary    String?
--   beforeJson Json      @default("{}")
--   afterJson  Json      @default("{}")
--   ipAddress  String?
--   userAgent  String?
--   requestId  String?
--   createdAt  DateTime  @default(now())
--   @@index([unitId, module, createdAt])
--   @@map("audit_logs")
-- }