import { outboxKey, useOutbox, type Pending } from "../outbox";

const msg = (id: string, state: Pending["state"] = "failed"): Pending => ({
  id,
  created_at: "2026-12-03T10:00:00Z",
  state,
  kind: "text",
  body: id,
});

describe("outbox", () => {
  beforeEach(() => useOutbox.setState({ byChat: {} }));

  it("keeps unsent messages per chat after the chat screen is gone", () => {
    useOutbox.getState().update("c1", (all) => [...all, msg("a")]);
    useOutbox.getState().update("c2", [msg("b")]);
    expect(useOutbox.getState().byChat.c1?.map((p) => p.id)).toEqual(["a"]);
    expect(useOutbox.getState().byChat.c2?.map((p) => p.id)).toEqual(["b"]);
  });

  it("moves a new chat’s messages under its id once it exists", () => {
    const key = outboxKey(undefined, "u1");
    expect(key).toBe("to:u1");
    useOutbox.getState().update(key, [msg("a")]);
    useOutbox.getState().rename(key, "c9");
    expect(useOutbox.getState().byChat[key]).toBeUndefined();
    expect(useOutbox.getState().byChat.c9?.map((p) => p.id)).toEqual(["a"]);
  });
});
