const crypto = require("crypto");
const User = require("../models/User");
const Workout = require("../models/Workout");
const SetLog = require("../models/SetLog");
const { hashPassword } = require("../utils/passwordValidator");

const DEMO_EMAIL = "demo@gymbuddy.app";

const DEMO_DEFAULT_PROFILE = {
  isAdult: true,
  mode: "gym",
  goal: "strength",
  language: "en",
  dietPref: "any",
  equipment: ["bodyweight", "dumbbells", "barbell", "bench", "cable", "machine"],
  homeEquipment: ["bodyweight", "dumbbells", "resistance_bands"],
  hideCalories: false,
  beginnerMode: false,
};

async function seedDemoHistory(userId) {
  await SetLog.deleteMany({ userId });
  await Workout.deleteMany({ userId });

  const now = Date.now();
  const fourDaysAgo = new Date(now - 4 * 24 * 60 * 60 * 1000);
  const twoDaysAgo = new Date(now - 2 * 24 * 60 * 60 * 1000);

  const gymWorkout = await Workout.create({
    userId,
    mode: "gym",
    minutesAvailable: 40,
    status: "completed",
    startedAt: fourDaysAgo,
    completedAt: new Date(fourDaysAgo.getTime() + 34 * 60 * 1000),
    createdAt: fourDaysAgo,
    updatedAt: fourDaysAgo,
    plan: {
      mode: "gym",
      summary: "Sample Gym Strength session (demo history)",
      totalMinutes: 40,
      exercises: [
        { exerciseId: "goblet-squat", name: "Goblet Squat", sets: 2, repRange: "8-12", targetReps: 10 },
        { exerciseId: "barbell-bench-press", name: "Barbell Bench Press", sets: 2, repRange: "6-10", targetReps: 8 },
      ],
    },
  });

  const homeWorkout = await Workout.create({
    userId,
    mode: "home",
    minutesAvailable: 25,
    status: "completed",
    startedAt: twoDaysAgo,
    completedAt: new Date(twoDaysAgo.getTime() + 22 * 60 * 1000),
    createdAt: twoDaysAgo,
    updatedAt: twoDaysAgo,
    plan: {
      mode: "home",
      summary: "Sample Home Quick Session (demo history)",
      totalMinutes: 25,
      exercises: [
        { exerciseId: "push-up", name: "Push-Up", sets: 2, repRange: "8-15", targetReps: 12 },
        { exerciseId: "dumbbell-row", name: "Dumbbell Row", sets: 2, repRange: "8-12", targetReps: 10 },
        { exerciseId: "plank", name: "Plank", sets: 1, repRange: "20-45s", targetDurationSeconds: 35 },
      ],
    },
  });

  const sampleSets = [
    {
      workoutId: gymWorkout._id,
      userId,
      exerciseId: "goblet-squat",
      setNo: 1,
      weightKg: 20,
      reps: 10,
      rir: 2,
      rpe: 8,
      clientEventId: `demo-gym-1-${now}`,
      createdAt: fourDaysAgo,
    },
    {
      workoutId: gymWorkout._id,
      userId,
      exerciseId: "goblet-squat",
      setNo: 2,
      weightKg: 20,
      reps: 10,
      rir: 2,
      rpe: 8,
      clientEventId: `demo-gym-2-${now}`,
      createdAt: fourDaysAgo,
    },
    {
      workoutId: gymWorkout._id,
      userId,
      exerciseId: "barbell-bench-press",
      setNo: 1,
      weightKg: 40,
      reps: 8,
      rir: 2,
      rpe: 8,
      clientEventId: `demo-gym-3-${now}`,
      createdAt: fourDaysAgo,
    },
    {
      workoutId: gymWorkout._id,
      userId,
      exerciseId: "barbell-bench-press",
      setNo: 2,
      weightKg: 40,
      reps: 8,
      rir: 2,
      rpe: 8,
      clientEventId: `demo-gym-4-${now}`,
      createdAt: fourDaysAgo,
    },
    {
      workoutId: homeWorkout._id,
      userId,
      exerciseId: "push-up",
      setNo: 1,
      weightKg: 0,
      reps: 12,
      rir: 2,
      rpe: 7,
      clientEventId: `demo-home-1-${now}`,
      createdAt: twoDaysAgo,
    },
    {
      workoutId: homeWorkout._id,
      userId,
      exerciseId: "push-up",
      setNo: 2,
      weightKg: 0,
      reps: 12,
      rir: 2,
      rpe: 8,
      clientEventId: `demo-home-2-${now}`,
      createdAt: twoDaysAgo,
    },
    {
      workoutId: homeWorkout._id,
      userId,
      exerciseId: "dumbbell-row",
      setNo: 1,
      weightKg: 12.5,
      reps: 10,
      rir: 2,
      rpe: 8,
      clientEventId: `demo-home-3-${now}`,
      createdAt: twoDaysAgo,
    },
    {
      workoutId: homeWorkout._id,
      userId,
      exerciseId: "plank",
      setNo: 1,
      weightKg: 0,
      reps: 0,
      durationSeconds: 35,
      rir: 2,
      rpe: 7,
      clientEventId: `demo-home-4-${now}`,
      createdAt: twoDaysAgo,
    },
  ];

  await SetLog.insertMany(sampleSets);
  return { workoutsCreated: 2, setsCreated: sampleSets.length };
}

async function ensureDemoUser() {
  let user = await User.findOne({ email: DEMO_EMAIL });
  if (!user) {
    const randomPass = `Demo!${crypto.randomBytes(16).toString("hex")}A1`;
    const passwordHash = await hashPassword(randomPass);
    user = await User.create({
      email: DEMO_EMAIL,
      passwordHash,
      role: "user",
      isDemo: true,
      profile: { ...DEMO_DEFAULT_PROFILE },
    });
  } else if (!user.isDemo) {
    user.isDemo = true;
    await user.save();
  }

  const existingWorkouts = await Workout.countDocuments({ userId: user._id });
  if (existingWorkouts === 0) {
    await seedDemoHistory(user._id);
  }
  return user;
}

async function resetDemoUser(userId) {
  const user = await User.findByIdAndUpdate(
    userId,
    { $set: { profile: { ...DEMO_DEFAULT_PROFILE } } },
    { new: true }
  );
  if (!user) return null;
  const seeded = await seedDemoHistory(user._id);
  return { user, seeded };
}

module.exports = {
  DEMO_EMAIL,
  DEMO_DEFAULT_PROFILE,
  seedDemoHistory,
  ensureDemoUser,
  resetDemoUser,
};
