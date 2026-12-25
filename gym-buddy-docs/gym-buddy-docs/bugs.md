# Bug log

## BUG-000: title
- Status: open / fixed
- Device and browser:
- Steps to reproduce:
- Expected / actual:
- Console or server error (no keys or personal data):
- Sarvam request_id:
- Affected files:
- Root cause and fix:

## Known design risks (no code bugs yet)
- R1, open: safety keywords need more Hindi and regional phrases, plus handling of speech-to-text mistakes.
- R2, open: offline safety covers typed or tapped reports; Saaras voice needs internet.
- R3, open: progression defaults need review by a qualified trainer.
- R4, open: Bulbul v4 Pro access unconfirmed.

## BUG-001: Next.js 16 Turbopack build fails due to `"type": "commonjs"` from `npm init -y`
- Status: fixed
- Device and browser: Windows / Node v24.22.1 / npm 11.19.1
- Steps to reproduce: Run `npx next build` in `frontend/` after `npm init -y`.
- Expected / actual: Expected clean production build; actual failed with 19 errors saying `Specified module format (CommonJs) is not matching the module format of the source code (EcmaScript Modules)`.
- Console or server error (no keys or personal data): `Error: Specified module format (CommonJs) is not matching the module format of the source code (EcmaScript Modules)`
- Sarvam request_id: n/a
- Affected files: `frontend/package.json`
- Root cause and fix: npm 11 writes `"type": "commonjs"` by default on `npm init -y`. Switched `frontend/package.json` to `"type": "module"` using `npm pkg set type=module`.

## BUG-002: `base.test.js` timed out on `POST /api/plan` after adding real `SetLog` history lookup
- Status: fixed
- Device and browser: Windows / Node v24.22.1
- Steps to reproduce: Run `node --test tests/base.test.js tests/progression.test.js` in `backend/`.
- Expected / actual: Expected `POST /api/plan` to return 200; actual returned 500 after 10s Mongoose buffering timeout on `setlogs.find()`.
- Console or server error (no keys or personal data): `MongooseError: Operation setlogs.find() buffering timed out after 10000ms`
- Sarvam request_id: n/a
- Affected files: `backend/tests/base.test.js`
- Root cause and fix: `planController.generatePlan` now queries `SetLog.find` for real progression history, but the in-memory stub in `base.test.js` only stubbed `SetLog.findOne` and `SetLog.create`. Adding `SetLog.find` to the stub and restoring it in `finally`.
