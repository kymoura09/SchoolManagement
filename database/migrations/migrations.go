package migrations

import "go.laravel.com/db"

var All = []db.Migration{
	{Name: "0001_01_01_000000_create_users_table", Run: createUsersTable},
	{Name: "0001_01_01_000001_create_sessions_table", Run: createSessionsTable},
	{Name: "0001_01_01_000002_create_cache_table", Run: createCacheTable},
	{Name: "0001_01_01_000003_create_jobs_table", Run: createJobsTable},
	{Name: "0001_01_01_000010_create_school_units_table", Run: createSchoolUnitsTable},
	{Name: "0001_01_01_000011_add_sims_columns_to_users_table", Run: addSimsColumnsToUsersTable},
	{Name: "0001_01_01_000012_create_academic_tables", Run: createAcademicTables},
	{Name: "0001_01_01_000013_create_students_table", Run: createStudentsTable},
	{Name: "0001_01_01_000014_create_spmb_tables", Run: createSpmbTables},
	{Name: "0001_01_01_000015_create_kesiswaan_tables", Run: createKesiswaanTables},
	{Name: "0001_01_01_000016_create_erapor_tables", Run: createEraporTables},
	{Name: "0001_01_01_000017_create_finance_wa_tables", Run: createFinanceWaTables},
	{Name: "0001_01_01_000018_create_personal_access_tokens_table", Run: createPersonalAccessTokensTable},
	{Name: "0001_01_01_000019_create_rbac_tables", Run: createRbacTables},
	{Name: "0001_01_01_000020_add_account_pack", Run: addAccountPack},
}
