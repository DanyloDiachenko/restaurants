import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { config } from 'dotenv';

config();

const ds = new DataSource({
  type: 'postgres',
  host: process.env.DATABASE_HOST ?? 'localhost',
  port: parseInt(process.env.DATABASE_PORT ?? '5432', 10),
  username: process.env.DATABASE_USER ?? 'postgres',
  password: process.env.DATABASE_PASSWORD ?? 'postgres',
  database: process.env.DATABASE_NAME ?? 'restaurant',
});

async function seed() {
  await ds.initialize();
  const qr = ds.createQueryRunner();

  console.log('Seeding database...');

  const managerPass = await bcrypt.hash('manager123', 10);
  const waiterPass = await bcrypt.hash('waiter123', 10);
  const waiterPin = await bcrypt.hash('1111', 10);
  const waiterPin2 = await bcrypt.hash('2222', 10);

  // Users
  const users = await qr.query(`
    INSERT INTO users (name, email, "passwordHash", "pinHash", role, "isActive", "failedLoginAttempts")
    VALUES
      ('Admin Manager', 'admin@restaurant.com', $1, NULL, 'manager', true, 0),
      ('Ivan Waiter', 'ivan@restaurant.com', $2, $3, 'waiter', true, 0),
      ('Olena Waiter', 'olena@restaurant.com', $2, $4, 'waiter', true, 0)
    ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
    RETURNING id, name
  `, [managerPass, waiterPass, waiterPin, waiterPin2]);
  console.log('Users:', users.map((u: any) => u.name));

  // Suppliers
  const suppliers = await qr.query(`
    INSERT INTO suppliers (name, "contactInfo", address)
    VALUES
      ('FreshFarm', '+380501234567', 'Kyiv, Khreshchatyk 1'),
      ('MeatHouse', '+380509876543', 'Kyiv, Podil 15'),
      ('DairyPro', '+380507654321', 'Lviv, Rynok 3')
    ON CONFLICT DO NOTHING
    RETURNING id, name
  `);
  const supMap = Object.fromEntries(suppliers.map((s: any) => [s.name, s.id]));
  console.log('Suppliers:', Object.keys(supMap));

  // Categories
  const cats = await qr.query(`
    INSERT INTO categories (name, "sortOrder")
    VALUES
      ('Appetizers', 1),
      ('Main Courses', 2),
      ('Desserts', 3),
      ('Drinks', 4)
    ON CONFLICT (name) DO UPDATE SET "sortOrder" = EXCLUDED."sortOrder"
    RETURNING id, name
  `);
  const catMap = Object.fromEntries(cats.map((c: any) => [c.name, c.id]));
  console.log('Categories:', Object.keys(catMap));

  // Ingredients
  const ingredients = await qr.query(`
    INSERT INTO ingredients (name, unit, "pricePerUnit", "currentStock", "minThreshold", "supplierId")
    VALUES
      ('Chicken Breast', 'kg', 180.00, 25.000, 5.000, $1),
      ('Pasta', 'kg', 45.00, 30.000, 10.000, $2),
      ('Tomatoes', 'kg', 65.00, 20.000, 5.000, $2),
      ('Mozzarella', 'kg', 350.00, 10.000, 3.000, $3),
      ('Olive Oil', 'l', 220.00, 15.000, 3.000, $2),
      ('Cream', 'l', 120.00, 12.000, 3.000, $3),
      ('Sugar', 'kg', 32.00, 20.000, 5.000, $2),
      ('Chocolate', 'kg', 280.00, 8.000, 2.000, $2)
    ON CONFLICT DO NOTHING
    RETURNING id, name
  `, [supMap['MeatHouse'], supMap['FreshFarm'], supMap['DairyPro']]);
  const ingMap = Object.fromEntries(ingredients.map((i: any) => [i.name, i.id]));
  console.log('Ingredients:', Object.keys(ingMap));

  // Dishes
  const dishes = await qr.query(`
    INSERT INTO dishes (name, description, "categoryId", price, status, "foodCost", "foodCostPct")
    VALUES
      ('Caesar Salad', 'Classic Caesar with chicken', $1, 245.00, 'active', 72.50, 29.59),
      ('Pasta Carbonara', 'Creamy pasta with bacon', $2, 285.00, 'active', 85.00, 29.82),
      ('Grilled Chicken', 'Chicken breast with vegetables', $2, 320.00, 'active', 95.00, 29.69),
      ('Chocolate Fondant', 'Warm chocolate cake', $3, 185.00, 'active', 55.00, 29.73),
      ('Caprese', 'Tomatoes with mozzarella', $1, 195.00, 'active', 62.00, 31.79)
    ON CONFLICT (name) DO UPDATE SET description = EXCLUDED.description
    RETURNING id, name
  `, [catMap['Appetizers'], catMap['Main Courses'], catMap['Desserts']]);
  const dishMap = Object.fromEntries(dishes.map((d: any) => [d.name, d.id]));
  console.log('Dishes:', Object.keys(dishMap));

  // Recipe Items
  await qr.query(`DELETE FROM recipe_items`);
  const recipeData = [
    [dishMap['Caesar Salad'], ingMap['Chicken Breast'], 0.200, 0.180],
    [dishMap['Caesar Salad'], ingMap['Olive Oil'], 0.030, 0.030],
    [dishMap['Pasta Carbonara'], ingMap['Pasta'], 0.200, 0.200],
    [dishMap['Pasta Carbonara'], ingMap['Cream'], 0.100, 0.100],
    [dishMap['Grilled Chicken'], ingMap['Chicken Breast'], 0.300, 0.250],
    [dishMap['Grilled Chicken'], ingMap['Olive Oil'], 0.020, 0.020],
    [dishMap['Chocolate Fondant'], ingMap['Chocolate'], 0.120, 0.100],
    [dishMap['Chocolate Fondant'], ingMap['Cream'], 0.080, 0.080],
    [dishMap['Chocolate Fondant'], ingMap['Sugar'], 0.050, 0.050],
    [dishMap['Caprese'], ingMap['Tomatoes'], 0.250, 0.200],
    [dishMap['Caprese'], ingMap['Mozzarella'], 0.150, 0.150],
  ];
  for (const [dishId, ingredientId, wg, wn] of recipeData) {
    await qr.query(
      `INSERT INTO recipe_items ("dishId", "ingredientId", "weightGross", "weightNet") VALUES ($1, $2, $3, $4)`,
      [dishId, ingredientId, wg, wn],
    );
  }
  console.log('Recipe items:', recipeData.length);

  // Tables
  await qr.query(`
    INSERT INTO tables (number, capacity, status)
    VALUES (1, 4, 'free'), (2, 4, 'free'), (3, 6, 'free'), (4, 2, 'free'), (5, 8, 'free')
    ON CONFLICT (number) DO NOTHING
  `);
  console.log('Tables: 5');

  console.log('Seed complete.');
  await ds.destroy();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
