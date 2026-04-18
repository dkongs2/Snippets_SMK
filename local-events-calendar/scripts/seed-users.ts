import bcrypt from "bcrypt";
import postgres from "postgres";

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error("DATABASE_URL is required");
  process.exit(1);
}

const sql = postgres(DATABASE_URL);

async function seed() {
  const users = [
    {
      email: "dean@local.events",
      password: "changeme123",
      name: "Dean",
    },
    {
      email: "wife@local.events",
      password: "changeme123",
      name: "Partner",
    },
  ];

  for (const user of users) {
    const hashedPassword = await bcrypt.hash(user.password, 12);
    await sql`
      INSERT INTO users (email, hashed_password, name)
      VALUES (${user.email}, ${hashedPassword}, ${user.name})
      ON CONFLICT (email) DO UPDATE SET
        hashed_password = ${hashedPassword},
        name = ${user.name}
    `;
    console.log(`Seeded user: ${user.email}`);
  }

  console.log("\nDone! Update passwords after first login.");
  console.log("Default credentials:");
  for (const user of users) {
    console.log(`  ${user.email} / ${user.password}`);
  }

  await sql.end();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
