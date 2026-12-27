import { beforeEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  ARCHIVE_LIMIT,
  clearArchived,
  isArchived,
  listArchived,
  setArchived,
} from "../src/lib/chatArchive";

beforeEach(() => { localStorage.clear(); });

describe("archived chats: a view on this device, never a deletion", () => {
  it("starts empty and archives one thread at a time, newest first", () => {
    expect(listArchived("u1")).toEqual([]);
    setArchived("u1", "t1", true);
    setArchived("u1", "t2", true);
    expect(listArchived("u1")).toEqual(["t2", "t1"]);
    expect(isArchived("u1", "t1")).toBe(true);
  });

  it("unarchives without touching anything else", () => {
    setArchived("u1", "t1", true);
    setArchived("u1", "t2", true);
    expect(setArchived("u1", "t1", false)).toEqual(["t2"]);
    expect(isArchived("u1", "t1")).toBe(false);
    expect(isArchived("u1", "t2")).toBe(true);
  });

  it("is per account, so signing out never shows another account's archive", () => {
    setArchived("u1", "t1", true);
    expect(listArchived("u2")).toEqual([]);
    expect(isArchived("u2", "t1")).toBe(false);
  });

  it("ignores empty or oversized ids instead of writing them", () => {
    expect(setArchived("u1", "", true)).toEqual([]);
    expect(setArchived("u1", null, true)).toEqual([]);
    expect(setArchived("u1", "x".repeat(200), true)).toEqual([]);
    expect(listArchived("u1")).toEqual([]);
  });

  it("caps the list so a long archive cannot grow without bound", () => {
    for (let i = 0; i < ARCHIVE_LIMIT + 5; i++) setArchived("u1", `t${i}`, true);
    const list = listArchived("u1");
    expect(list).toHaveLength(ARCHIVE_LIMIT);
    expect(list[0]).toBe(`t${ARCHIVE_LIMIT + 4}`);
  });

  it("survives a broken stored value instead of throwing", () => {
    localStorage.setItem("gymak_chat_archived_v1:u1", "{not json");
    expect(listArchived("u1")).toEqual([]);
    localStorage.setItem("gymak_chat_archived_v1:u1", JSON.stringify([1, null, "ok"]));
    expect(listArchived("u1")).toEqual(["ok"]);
  });

  it("clears the whole archive on request", () => {
    setArchived("u1", "t1", true);
    expect(clearArchived("u1")).toEqual([]);
    expect(listArchived("u1")).toEqual([]);
  });

  it("does nothing for a missing account", () => {
    expect(listArchived(null)).toEqual([]);
    expect(setArchived(null, "t1", true)).toEqual([]);
    expect(isArchived(null, "t1")).toBe(false);
  });
});

describe("the inbox shows archived threads under their own row", () => {
  const jsx = readFileSync("src/pages/PrivateChat/PrivateChat.jsx", "utf8");
  const css = readFileSync("src/pages/PrivateChat/inbox25.css", "utf8");

  it("splits the list instead of dropping the rows", () => {
    expect(jsx).toContain("const visibleRows = listRows.filter((r) => !archived.includes(r.id));");
    expect(jsx).toContain("const archivedRows = listRows.filter((r) => archived.includes(r.id));");
    expect(jsx).toContain("{visibleRows.map(rowNode)}");
    expect(jsx).toContain("{archivedRows.map(rowNode)}");
  });

  it("offers archive and unarchive from the long-press sheet, next to delete", () => {
    expect(jsx).toContain('archived.includes(rowSheet.id)?tx("إلغاء الأرشفة"):tx("أرشفة المحادثة")');
    expect(jsx).toContain('onClick={()=>setRowConfirm(true)}>{tx("امسح المحادثة")}</button></>');
  });

  it("keeps the unread count visible on the archived row", () => {
    expect(jsx).toContain("const archivedUnread = archivedRows.reduce((n, r) => n + Number(r.unread || 0), 0);");
    expect(css).toContain(".inbox-archive-head");
  });

  it("loads the archive for the signed-in account only", () => {
    expect(jsx).toContain("useEffect(() => { setArchived(listArchived(user?.id)); }, [user?.id]);");
  });
});
