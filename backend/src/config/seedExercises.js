const fs = require("fs");
const path = require("path");
const Exercise = require("../models/Exercise");

async function seedExercisesFromFile() {
  const filePath = path.resolve(__dirname, "../../data/exercises.json");
  const raw = fs.readFileSync(filePath, "utf8");
  const items = JSON.parse(raw);

  const ops = items.map((item) => ({
    updateOne: {
      filter: { slug: item.slug.toLowerCase() },
      update: {
        $set: {
          slug: item.slug.toLowerCase(),
          name: item.name,
          muscles: item.muscles,
          equipment: item.equipment,
          movement: item.movement || "general",
          compound: Boolean(item.compound),
          restSeconds: item.restSeconds,
          cues: item.cues || [],
        },
      },
      upsert: true,
    },
  }));

  await Exercise.bulkWrite(ops);
  return items.length;
}

if (require.main === module) {
  const { loadConfig } = require("./env");
  const { connectDb, disconnectDb } = require("./db");

  (async () => {
    const config = loadConfig();
    await connectDb(config.mongoUri);
    const count = await seedExercisesFromFile();
    console.log(`Seeded ${count} exercises.`);
    await disconnectDb();
  })().catch((err) => {
    console.error("Seed failed:", err.message);
    process.exit(1);
  });
}

module.exports = { seedExercisesFromFile };
