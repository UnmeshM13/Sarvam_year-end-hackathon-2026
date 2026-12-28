const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const User = require("../src/models/User");
const Workout = require("../src/models/Workout");
const Exercise = require("../src/models/Exercise");
const { requireAdult } = require("../src/middleware/auth");
const { applySwap } = require("../src/controllers/planController");
const { getDietFoods, generateBudgetDietPlan } = require("../src/controllers/dietController");

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    },
  };
}

describe("18+ gate, persisted exercise swaps, and saved diet plans", () => {
  it("requireAdult returns 403 ADULT_REQUIRED for non-adult user and calls next() for adult user", async () => {
    const origFindById = User.findById;
    try {
      // Non-adult
      User.findById = () => ({
        select: () => ({
          lean: async () => ({ _id: "u1", profile: { isAdult: false } }),
        }),
      });
      const res1 = createMockRes();
      let calledNext1 = false;
      await requireAdult({ user: { id: "u1" } }, res1, () => {
        calledNext1 = true;
      });
      assert.equal(calledNext1, false);
      assert.equal(res1.statusCode, 403);
      assert.equal(res1.body.code, "ADULT_REQUIRED");

      // Adult
      User.findById = () => ({
        select: () => ({
          lean: async () => ({ _id: "u2", profile: { isAdult: true } }),
        }),
      });
      const res2 = createMockRes();
      let calledNext2 = false;
      await requireAdult({ user: { id: "u2" } }, res2, () => {
        calledNext2 = true;
      });
      assert.equal(calledNext2, true);
      assert.equal(res2.statusCode, 200);
    } finally {
      User.findById = origFindById;
    }
  });

  it("applySwap persists an allowed swap, strips old progression fields, and calls markModified('plan')", async () => {
    const origWorkoutFindOne = Workout.findOne;
    const origUserFindById = User.findById;
    const origExerciseFind = Exercise.find;

    let saved = false;
    const modifiedPaths = [];
    const workoutDoc = {
      _id: "w1",
      userId: "u1",
      mode: "gym",
      status: "active",
      currentExerciseId: "barbell-bench-press",
      equipmentUnavailable: [],
      plan: {
        mode: "gym",
        exercises: [
          {
            exerciseId: "barbell-bench-press",
            name: "Barbell Bench Press",
            equipment: ["barbell", "bench"],
            muscles: ["chest", "triceps"],
            movement: "push",
            compound: true,
            sets: 3,
            repRange: { min: 6, max: 10 },
            restSeconds: 120,
            cues: ["Keep feet flat"],
            suggestedWeightKg: 50,
            lastWeightKg: 47.5,
            progressionAction: "increase",
            progressionReason: "Hit top of range",
          },
        ],
      },
      markModified(p) {
        modifiedPaths.push(p);
      },
      async save() {
        saved = true;
      },
    };

    try {
      Workout.findOne = async (query) => {
        if (query._id === "w1" && query.userId === "u1") return workoutDoc;
        return null;
      };
      User.findById = () => ({
        lean: async () => ({
          _id: "u1",
          profile: {
            isAdult: true,
            mode: "gym",
            equipment: ["bodyweight", "dumbbells", "barbell", "bench"],
            physioRestrictions: [],
          },
        }),
      });
      Exercise.find = () => ({
        lean: async () => [
          {
            slug: "barbell-bench-press",
            name: "Barbell Bench Press",
            equipment: ["barbell", "bench"],
            muscles: ["chest", "triceps"],
            movement: "push",
            compound: true,
            restSeconds: 120,
            cues: ["Keep feet flat"],
          },
          {
            slug: "dumbbell-bench-press",
            name: "Dumbbell Bench Press",
            equipment: ["dumbbells", "bench"],
            muscles: ["chest", "triceps"],
            movement: "push",
            compound: true,
            restSeconds: 90,
            cues: ["Control the descent"],
          },
        ],
      });

      const res = createMockRes();
      await applySwap(
        {
          user: { id: "u1" },
          params: { id: "w1" },
          body: {
            fromExerciseId: "barbell-bench-press",
            toExerciseId: "dumbbell-bench-press",
          },
        },
        res,
        (err) => {
          throw err;
        }
      );

      assert.equal(res.statusCode, 200);
      assert.equal(saved, true);
      assert.ok(modifiedPaths.includes("plan"));
      assert.equal(workoutDoc.currentExerciseId, "dumbbell-bench-press");
      const ex = workoutDoc.plan.exercises[0];
      assert.equal(ex.exerciseId, "dumbbell-bench-press");
      assert.equal(ex.suggestedWeightKg, undefined);
      assert.equal(ex.progressionAction, undefined);
      assert.equal(ex.progressionReason, undefined);
      assert.equal(ex.lastWeightKg, undefined);
    } finally {
      Workout.findOne = origWorkoutFindOne;
      User.findById = origUserFindById;
      Exercise.find = origExerciseFind;
    }
  });

  it("applySwap rejects invalid swaps and stopped/done workouts", async () => {
    const origWorkoutFindOne = Workout.findOne;
    const origUserFindById = User.findById;
    const origExerciseFind = Exercise.find;

    try {
      // Stopped workout
      Workout.findOne = async () => ({
        _id: "w-stopped",
        userId: "u1",
        status: "stopped",
        plan: { exercises: [{ exerciseId: "barbell-bench-press" }] },
      });
      const resStopped = createMockRes();
      await applySwap(
        {
          user: { id: "u1" },
          params: { id: "w-stopped" },
          body: { fromExerciseId: "barbell-bench-press", toExerciseId: "push-up" },
        },
        resStopped,
        (err) => {
          throw err;
        }
      );
      assert.equal(resStopped.statusCode, 409);

      // Disallowed swap (user lacks barbell/cable or not in allowed list)
      let savedInvalid = false;
      Workout.findOne = async () => ({
        _id: "w-active",
        userId: "u1",
        mode: "home",
        status: "active",
        equipmentUnavailable: [],
        plan: { exercises: [{ exerciseId: "push-up", equipment: ["bodyweight"] }] },
        markModified() {},
        async save() {
          savedInvalid = true;
        },
      });
      User.findById = () => ({
        lean: async () => ({
          _id: "u1",
          profile: { isAdult: true, mode: "home", homeEquipment: ["bodyweight"], physioRestrictions: [] },
        }),
      });
      Exercise.find = () => ({
        lean: async () => [
          { slug: "push-up", name: "Push-Up", equipment: ["bodyweight"], muscles: ["chest"], movement: "push" },
          { slug: "cable-fly", name: "Cable Fly", equipment: ["cable"], muscles: ["chest"], movement: "push" },
        ],
      });
      const resInvalid = createMockRes();
      await applySwap(
        {
          user: { id: "u1" },
          params: { id: "w-active" },
          body: { fromExerciseId: "push-up", toExerciseId: "cable-fly" },
        },
        resInvalid,
        (err) => {
          throw err;
        }
      );
      assert.equal(resInvalid.statusCode, 400);
      assert.equal(savedInvalid, false);
    } finally {
      Workout.findOne = origWorkoutFindOne;
      User.findById = origUserFindById;
      Exercise.find = origExerciseFind;
    }
  });

  it("saves diet plan to owner, isolates from other users, hides calories, and clears on requiresProfessional", async () => {
    const origFindById = User.findById;
    const users = {
      owner: {
        _id: "owner",
        profile: {
          isAdult: true,
          goal: "general",
          dietPref: "veg",
          language: "en",
          hideCalories: false,
          localFoodPrices: {},
        },
        savedDietPlan: null,
        markModified() {},
        async save() {},
      },
      other: {
        _id: "other",
        profile: {
          isAdult: true,
          goal: "general",
          dietPref: "veg",
          hideCalories: false,
          localFoodPrices: {},
        },
        savedDietPlan: null,
      },
    };

    try {
      User.findById = (id) => {
        const doc = users[id];
        return {
          lean: async () => (doc ? JSON.parse(JSON.stringify(doc)) : null),
          then: (resolve, reject) => Promise.resolve(doc).then(resolve, reject),
        };
      };

      // Generate and save for owner
      const genRes = createMockRes();
      await generateBudgetDietPlan(
        {
          user: { id: "owner" },
          body: { monthlyBudgetInr: 4000, dietPref: "veg", goal: "muscle", bodyWeightKg: 70 },
        },
        genRes,
        (err) => {
          throw err;
        }
      );
      assert.equal(genRes.statusCode, 200);
      assert.equal(genRes.body.requiresProfessional, false);
      assert.ok(users.owner.savedDietPlan?.plan);
      assert.ok(users.owner.savedDietPlan?.savedAt);

      // Owner sees saved plan
      const ownerFoods = createMockRes();
      await getDietFoods({ user: { id: "owner" } }, ownerFoods, (err) => {
        throw err;
      });
      assert.ok(ownerFoods.body.savedDietPlan?.plan);

      // Another user does NOT see owner's plan
      const otherFoods = createMockRes();
      await getDietFoods({ user: { id: "other" } }, otherFoods, (err) => {
        throw err;
      });
      assert.equal(otherFoods.body.savedDietPlan, null);

      // hideCalories scrubs calories from savedDietPlan
      users.owner.profile.hideCalories = true;
      const hiddenFoods = createMockRes();
      await getDietFoods({ user: { id: "owner" } }, hiddenFoods, (err) => {
        throw err;
      });
      assert.equal(hiddenFoods.body.savedDietPlan.plan.dailyCalories, null);
      assert.equal(hiddenFoods.body.savedDietPlan.plan.hideCalories, true);
      for (const item of hiddenFoods.body.savedDietPlan.plan.items) {
        assert.equal(item.calories, undefined);
      }

      // requiresProfessional clears savedDietPlan
      const profRes = createMockRes();
      await generateBudgetDietPlan(
        {
          user: { id: "owner" },
          body: {
            monthlyBudgetInr: 4000,
            dietPref: "veg",
            medicalOrEatingConcern: true,
          },
        },
        profRes,
        (err) => {
          throw err;
        }
      );
      assert.equal(profRes.body.requiresProfessional, true);
      assert.equal(users.owner.savedDietPlan, null);
    } finally {
      User.findById = origFindById;
    }
  });
});
