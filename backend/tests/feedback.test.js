const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const Feedback = require("../src/models/Feedback");
const { submitFeedback } = require("../src/controllers/feedbackController");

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

describe("POST /api/feedback", () => {
  it("rejects demo accounts, validates length, and saves feedback for authenticated users", async () => {
    const origCreate = Feedback.create;
    const savedDocs = [];
    Feedback.create = async (doc) => {
      savedDocs.push(doc);
      return { _id: "fb1", ...doc };
    };

    try {
      // Demo account rejected
      const demoRes = createMockRes();
      await submitFeedback(
        { user: { id: "demo-1", isDemo: true }, body: { text: "Nice app" } },
        demoRes,
        (err) => { throw err; }
      );
      assert.equal(demoRes.statusCode, 403);
      assert.equal(savedDocs.length, 0);

      // Empty text rejected
      const emptyRes = createMockRes();
      await submitFeedback(
        { user: { id: "u1", isDemo: false }, body: { text: "   " } },
        emptyRes,
        (err) => { throw err; }
      );
      assert.equal(emptyRes.statusCode, 400);

      // Over 500 chars rejected
      const longRes = createMockRes();
      await submitFeedback(
        { user: { id: "u1", isDemo: false }, body: { text: "a".repeat(501) } },
        longRes,
        (err) => { throw err; }
      );
      assert.equal(longRes.statusCode, 400);

      // Valid feedback saved
      const okRes = createMockRes();
      await submitFeedback(
        { user: { id: "u1", isDemo: false }, body: { text: "  Timer beep is too quiet  " } },
        okRes,
        (err) => { throw err; }
      );
      assert.equal(okRes.statusCode, 201);
      assert.equal(okRes.body.ok, true);
      assert.equal(savedDocs.length, 1);
      assert.deepEqual(savedDocs[0], {
        userId: "u1",
        text: "Timer beep is too quiet",
      });
    } finally {
      Feedback.create = origCreate;
    }
  });
});
