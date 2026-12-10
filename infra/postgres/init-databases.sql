-- Database-per-Service initialization on a shared PostgreSQL instance (ideal for single-namespace K8s)
CREATE DATABASE auth_db;
CREATE DATABASE catalog_db;
CREATE DATABASE order_db;
