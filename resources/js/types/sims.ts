export interface AuthUser {
    id: number;
    name: string;
    email: string;
    role: string;
    roleLabel: string;
}

/** Sidebar entry filtered server-side by RBAC permission + jenjang gates. */
export interface MenuItem {
    href: string;
    label: string;
    module: string;
}

export type AbilityMap = Record<string, boolean>;

export interface ConfigFlags {
    fases: string[];
    jurusan_enabled: boolean;
    pkl_enabled: boolean;
    bkk_enabled: boolean;
    peminatan_enabled: boolean;
    pilihan_mapel_enabled: boolean;
    spmb_no_calistung: boolean;
}

export interface SchoolUnit {
    id: number;
    name: string;
    npsn: string;
    jenjang: string;
    config_flags: ConfigFlags;
    onboarding_completed_at: string | null;
    created_at: string;
    updated_at: string;
}

export interface AcademicYear {
    id: number;
    unit_id: number;
    name: string;
    starts_on: string;
    ends_on: string;
    semester: string;
    is_active: boolean;
}

export interface Major {
    id: number;
    unit_id: number;
    code: string;
    name: string;
    program_type: string;
}

export interface Classroom {
    id: number;
    unit_id: number;
    academic_year_id: number;
    major_id: number | null;
    name: string;
    phase: string;
    grade: string;
    major?: Major | null;
}

export interface Subject {
    id: number;
    unit_id: number;
    code: string;
    name: string;
    phase: string;
    hours_per_week: number;
}

export interface Teacher {
    id: number;
    name: string;
    nip: string | null;
    position: string;
    phone: string | null;
}

export interface Student {
    id: number;
    unit_id: number;
    classroom_id: number | null;
    name: string;
    nisn: string | null;
    nipd: string | null;
    gender: string;
    phone: string | null;
    status: string;
    classroom?: Classroom | null;
}

export interface SpmbQuota {
    id: number;
    academic_year_id: number;
    jalur: string;
    jenjang: string;
    quota: number;
}

export interface SpmbRegistration {
    id: number;
    academic_year_id: number;
    registration_number: string;
    full_name: string;
    nisn: string | null;
    jalur: string;
    target_grade: string;
    phone: string | null;
    address: string | null;
    document_status: string;
    status: string;
    notes: string | null;
}

export interface Attendance {
    id: number;
    student_id: number;
    classroom_id: number | null;
    date: string;
    status: string;
    method: string;
}

export interface TeachingJournal {
    id: number;
    classroom_id: number | null;
    subject_id: number | null;
    teacher_id: number | null;
    date: string;
    topic: string;
}

export interface LearningObjective {
    id: number;
    subject_id: number;
    phase: string;
    code: string;
    description: string;
}

export interface AssessmentScore {
    id: number;
    student_id: number;
    learning_objective_id: number;
    subject_id: number;
    formative: number;
    summative: number;
    final_score: number;
}

export interface CocurricularRecord {
    id: number;
    student_id: number;
    theme: string;
    project_name: string;
    dimensions: string;
    strengths: string | null;
    improvement_areas: string | null;
    narrative: string;
}

export interface ReportCard {
    id: number;
    student_id: number;
    classroom_id: number | null;
    academic_year_id: number;
    semester: string;
    homeroom_note: string | null;
    status: string;
    sick_days: number;
    permission_days: number;
    absent_days: number;
}

export interface Invoice {
    id: number;
    student_id: number;
    invoice_number: string;
    title: string;
    amount: number;
    paid_amount: number;
    due_date: string;
    status: string;
}

export interface Payment {
    id: number;
    invoice_id: number;
    amount: number;
    method: string;
    reference: string | null;
    proof_url: string | null;
    status: string;
    invoice?: Invoice | null;
}

export interface WAGatewayConfig {
    id: number;
    unit_id: number;
    provider: string;
    phone_number_id: string | null;
    is_active: boolean;
}

export interface WAMessageTemplate {
    id: number;
    event_type: string;
    name: string;
    language: string;
    body: string;
}

export interface WAMessageLog {
    id: number;
    idempotency_key: string;
    event_type: string;
    recipient: string;
    masked_recipient: string;
    message: string;
    provider: string;
    status: string;
    attempts: number;
    last_error: string | null;
    sent_at: string | null;
    delivered_at: string | null;
    read_at: string | null;
}

export interface PklPlacement {
    id: number;
    student_id: number;
    major_id: number | null;
    company_name: string;
    company_address: string | null;
    supervisor_name: string | null;
    starts_on: string | null;
    ends_on: string | null;
    status: string;
}

export interface StaffAccount {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    role: string;
    unit_id: number | null;
    must_change_password: boolean;
    is_active: boolean;
    token_version: number;
    last_login_at: string | null;
}

export interface RoleAssignment {
    id: number;
    user_id: number;
    role_id: number;
    unit_id: number;
    scope_json: {
        academic_year_id?: number;
        rombel_id?: number;
        major_id?: number;
        mapel_id?: number;
        student_id?: number;
    };
    sk_number: string | null;
    valid_from: string | null;
    valid_until: string | null;
    is_active: boolean;
    role?: { code: string; name: string } | null;
}
