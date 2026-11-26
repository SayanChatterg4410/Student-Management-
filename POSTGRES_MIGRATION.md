# Architectural Evaluation & PostgreSQL Migration Guide
## AuraAcademy Student Management System — Scalability Architecture

---

### Executive Summary: SQLite vs. PostgreSQL

| Dimension | SQLite (Current Embedded Engine) | PostgreSQL (Enterprise Cloud Database) |
| :--- | :--- | :--- |
| **Concurrency Model** | Single-writer lock with WAL (Write-Ahead Logging). Fast for read-heavy workloads, but serializes writes across the process. | Multi-Version Concurrency Control (MVCC) with row-level locks. Infinite concurrent writes and non-blocking reads. |
| **Clustering & Deployment** | Tied to a local filesystem disk. Cannot run multiple stateless Docker containers without shared volumes (e.g. NFS/LiteFS). | Network service with connection pooling (PgBouncer), read replicas, and stateless container orchestration (K8s, ECS, GCP Cloud Run). |
| **Data Types & Features** | Dynamic typing (TEXT, INTEGER, REAL, BLOB). JSON stored as text. | Strict types (`TIMESTAMPTZ`, `NUMERIC(10,2)`, `UUID`, native `JSONB` with GIN indexing, Full-Text Search with `tsvector`). |
| **Max Database Size** | Theoretical limit ~281 TB, practical single-node performance up to ~50–100 GB. | Multi-terabyte scale with table partitioning and distributed sharding (Citus). |
| **Ideal Operational Tier** | Dev, single-server staging, embedded edge, and initial production (< 50,000 active students). | High-traffic multi-campus universities, multi-tenant SaaS, and zero-downtime distributed deployments. |

---

### When to Transition to PostgreSQL

You should migrate AuraAcademy to PostgreSQL when:
1. **Multi-Instance Deployments**: You are scaling horizontal web instances behind a load balancer (e.g., NGINX, AWS ALB, Cloudflare).
2. **High-Frequency Concurrent Writes**: Simultaneous exam grading, attendance swiping across thousands of classrooms at 9:00 AM, and real-time bursary payments.
3. **Managed Cloud Infrastructure**: Leveraging AWS RDS, Supabase, Neon Serverless Postgres, or Google Cloud SQL with automated backups, point-in-time recovery (PITR), and high availability (HA).

---

### Step-by-Step PostgreSQL Migration

#### Step 1: Provision your PostgreSQL Database
Create a database instance on Supabase, Neon, AWS RDS, or local Docker:
```bash
# Example local Docker command
docker run --name aura-postgres -e POSTGRES_PASSWORD=AuraSecret2026! -e POSTGRES_DB=aura_academy -p 5432:5432 -d postgres:16-alpine
```

#### Step 2: Configure Environment Variables
In your `.env` file, supply your connection string:
```env
DATABASE_URL=postgresql://postgres:AuraSecret2026!@localhost:5432/aura_academy
PG_MAX_POOL=20
```

#### Step 3: Run the Production Migration Script
Execute the pre-packaged migration runner to provision all 9 relational tables, foreign key cascades, and 18 B-tree indexes:
```bash
npm run migrate:pg
```

#### Step 4: Verify Schema and Seed Admin
Run the verification check:
```bash
node -e "
import { getPostgresPool } from './server/postgres-adapter.js';
const pool = getPostgresPool();
const res = await pool.query('SELECT table_name FROM information_schema.tables WHERE table_schema = \'public\'');
console.log('Postgres Tables:', res.rows.map(r => r.table_name));
await pool.end();
"
```

---

### Performance Index Optimization Summary

The following 18 B-Tree indexes have been created to eliminate table scans:

1. `idx_students_email` — Instant student authentication and credential lookup
2. `idx_students_department` — Sub-millisecond faculty cohort filtering
3. `idx_students_year` — Academic cohort filtering
4. `idx_students_status` — Instant "At Risk" and "Probation" scholar queries
5. `idx_students_gpa` — Dean's list and academic distinction range scans
6. `idx_students_attendance` — Attendance rate sorting and threshold alert queries
7. `idx_students_created_at` — Chronological sorting for student enrollment lists
8. `idx_grades_student_id` — O(1) transcript lookup eliminating N+1 grade queries
9. `idx_grades_created_at` — Term evaluation ordering
10. `idx_attendance_date` — Daily roll-call lookups
11. `idx_attendance_student_id` — Individual student biometric attendance history
12. `idx_course_enrollments_student` — Scholar timetable retrieval
13. `idx_course_enrollments_course` — Instant course capacity meter queries
14. `idx_invoices_student_id` — Bursary ledger lookups per student
15. `idx_invoices_status` — Fiscal settlement aggregation (`Paid`, `Pending`, `Overdue`)
16. `idx_users_email` — Fast user login lookups
17. `idx_courses_code` — Course code resolution (e.g. `CS101`, `QC401`)
18. `idx_courses_department` — Curriculum catalog filtering by department
