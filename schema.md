# Database schema (MongoDB, Mongoose)

All collections use `timestamps: true`. Nothing has been created yet.

| Collection | Fields |
|---|---|
| users | email (unique, lowercase), passwordHash (`select: false`), role: `user` or `admin` (default `user`), profile: isAdult, goal, language, dietPref, equipment[], hideCalories, beginnerMode |
| workouts | userId (ref), minutesAvailable (min 1), plan, status: planned, active, paused, abandoned, done, stopped; currentExerciseId, exerciseState, restEndsAt, completedAt, equipmentUnavailable[{equipment, expiresAt}] |
| setlogs | userId (ref), workoutId (ref), exerciseId, setNo, weightKg (min 0), reps (min 1), rpe (1-10, optional), rir (0-10, optional), restSecondsActual, clientEventId |
| exercises | slug (unique), name, muscles[], equipment[], compound, restSeconds, cues[] |

## Indexes
- users: unique email
- workouts: {userId, createdAt: -1}
- setlogs: unique {userId, clientEventId}; {userId, exerciseId, createdAt: -1}; {workoutId}

## Access rules (enforced in Express; MongoDB does not do this for you)
- Always filter by `userId` from the JWT. Never accept it from the request body.
- Check the workout belongs to the user before adding a set.
- Ignore expired equipment entries when planning.
- Only admin can change exercises. Admins are set by hand in the database.
- Deleting an account deletes its workouts and set logs.

`data/exercises.json` is the seed file for the exercises collection.
