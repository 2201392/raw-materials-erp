create extension if not exists "pgcrypto";
create extension if not exists "uuid-ossp";

create type document_status as enum ('draft','pending_approval','approved','cancelled');
create type payroll_status as enum ('draft','approved','paid');
create type party_status as enum ('active','inactive');
