const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '../.env') });

const schemaPath = path.join(__dirname, 'schema.sql');

async function initializeDatabase() {
  const host = process.env.DB_HOST || '127.0.0.1';
  const port = process.env.DB_PORT || 3306;
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || '';
  const dbName = process.env.DB_NAME || 'ewlos';

  console.log(`Connecting to MySQL at ${host}:${port} as ${user}...`);

  // Step 1: Create Database if not exists (temporary connection without DB selected)
  const initConnection = await mysql.createConnection({ host, port, user, password });
  await initConnection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\`;`);
  await initConnection.end();
  console.log(`Database "${dbName}" checked/created.`);

  // Step 2: Connect to the specific database
  const connection = await mysql.createConnection({ host, port, user, password, database: dbName });
  console.log('Connected to target database.');

  // Disable foreign key checks to drop/truncate easily
  await connection.query('SET FOREIGN_KEY_CHECKS = 0;');

  // Read schema SQL and clean comments
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  
  // Replace line comments (starting with --) and clean statement blocks
  const cleanedSql = schemaSql.replace(/--.*$/gm, '');
  
  // Split statements by semicolon and run them
  const statements = cleanedSql
    .split(';')
    .map(stmt => stmt.trim())
    .filter(stmt => stmt.length > 0);

  console.log(`Running ${statements.length} table creation queries...`);
  for (const statement of statements) {
    try {
      await connection.query(statement);
    } catch (err) {
      console.error('Error executing statement:', statement);
      console.error(err);
      throw err;
    }
  }
  console.log('Tables created successfully.');

  // Re-enable foreign key checks
  await connection.query('SET FOREIGN_KEY_CHECKS = 1;');

  // Step 3: Seed Data
  console.log('Seeding initial data...');

  // Seed Branches
  const [branchRows] = await connection.query('SELECT COUNT(*) as count FROM branches');
  if (branchRows[0].count === 0) {
    await connection.query(`
      INSERT INTO branches (name, branch_code, address) VALUES
      ('Main Branch', 'MB001', '100 Financial Center, Corporate District'),
      ('North Branch', 'NB002', '50 Commercial Plaza, North Sector'),
      ('South Branch', 'SB003', '75 Trade Boulevard, South Sector');
    `);
    console.log('Branches seeded.');
  }

  // Seed Roles
  const [roleRows] = await connection.query('SELECT COUNT(*) as count FROM roles');
  if (roleRows[0].count === 0) {
    await connection.query(`
      INSERT INTO roles (name, description) VALUES
      ('Admin', 'System administrator with full system controls'),
      ('Manager', 'Branch manager with approval authority and analytics access'),
      ('Loan Officer', 'Loan officer responsible for document verification and reviews'),
      ('Customer', 'Client seeking loan application, profile tracking, and EMIs');
    `);
    console.log('Roles seeded.');
  }

  // Get branches and roles to map ids correctly
  const [[branchMain]] = await connection.query("SELECT id FROM branches WHERE branch_code = 'MB001'");
  const [[roleAdmin]] = await connection.query("SELECT id FROM roles WHERE name = 'Admin'");
  const [[roleManager]] = await connection.query("SELECT id FROM roles WHERE name = 'Manager'");
  const [[roleOfficer]] = await connection.query("SELECT id FROM roles WHERE name = 'Loan Officer'");
  const [[roleCustomer]] = await connection.query("SELECT id FROM roles WHERE name = 'Customer'");

  // Seed Users & Customer details
  const [userRows] = await connection.query('SELECT COUNT(*) as count FROM users');
  if (userRows[0].count === 0) {
    const passwordHash = await bcrypt.hash('Password123', 10);

    // Insert Admin
    await connection.query(`
      INSERT INTO users (name, email, password_hash, role_id, branch_id, status)
      VALUES ('System Admin', 'admin@ewlos.com', ?, ?, ?, 'Active')
    `, [passwordHash, roleAdmin.id, branchMain.id]);

    // Insert Manager
    await connection.query(`
      INSERT INTO users (name, email, password_hash, role_id, branch_id, status)
      VALUES ('Branch Manager', 'manager@ewlos.com', ?, ?, ?, 'Active')
    `, [passwordHash, roleManager.id, branchMain.id]);

    // Insert Loan Officer
    await connection.query(`
      INSERT INTO users (name, email, password_hash, role_id, branch_id, status)
      VALUES ('Loan Officer One', 'officer@ewlos.com', ?, ?, ?, 'Active')
    `, [passwordHash, roleOfficer.id, branchMain.id]);

    // Insert Customer User
    const [custUserResult] = await connection.query(`
      INSERT INTO users (name, email, password_hash, role_id, branch_id, status)
      VALUES ('John Doe', 'customer@ewlos.com', ?, ?, NULL, 'Active')
    `, [passwordHash, roleCustomer.id]);

    // Insert Customer profile
    const customerUserId = custUserResult.insertId;
    await connection.query(`
      INSERT INTO customers (user_id, phone, address, pan_number, aadhaar_number, date_of_birth, employment_status, monthly_income, monthly_expenses)
      VALUES (?, '1234567890', '123 Main St, Tech City', 'ABCDE1234F', '123456789012', '1990-01-01', 'Salaried', 75000.00, 25000.00)
    `, [customerUserId]);

    console.log('Default users seeded (Passwords are "Password123").');
  }

  // Seed Loan Types
  const [loanTypeRows] = await connection.query('SELECT COUNT(*) as count FROM loan_types');
  if (loanTypeRows[0].count === 0) {
    await connection.query(`
      INSERT INTO loan_types (name, description, interest_rate, max_tenure_months, min_amount, max_amount) VALUES
      ('Home Loan', 'Long-term financing for residential properties', 8.50, 360, 500000.00, 10000000.00),
      ('Personal Loan', 'Unsecured credit for personal, medical, or family needs', 12.00, 60, 50000.00, 1500000.00),
      ('Auto Loan', 'Vehicle financing for new or used cars', 9.50, 84, 100000.00, 5000000.00),
      ('Education Loan', 'Low-interest loans for higher education and studies', 7.50, 120, 100000.00, 3000000.00);
    `);
    console.log('Loan Types seeded.');
  }

  await connection.end();
  console.log('Database initialization complete!');
}

initializeDatabase().catch(err => {
  console.error('Database initialization failed:', err);
  process.exit(1);
});
