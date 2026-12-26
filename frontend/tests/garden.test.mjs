import { test } from "node:test";
import assert from "node:assert/strict";
import {
  calendarGrid, shiftMonth, validDate, returnTab, repeatLabel, creationTime,
} from "../src/lib/gardenDates.ts";

test("表示は日曜始まりの週単位。うるう年と6週にまたがる月", () => {
  const leap = calendarGrid("2028-02");
  assert.equal(leap.filter(Boolean).length, 29);
  assert.equal(leap.indexOf("2028-02-01"), 2);
  assert.equal(leap.length % 7, 0);
  assert.equal(calendarGrid("2026-08").length, 42);
  assert.equal(calendarGrid("2027-02").filter(Boolean).length, 28);
});

test("年をまたいでも前月・翌月に移動できる", () => {
  assert.equal(shiftMonth("2026-12", 1), "2027-01");
  assert.equal(shiftMonth("2027-01", -1), "2026-12");
  assert.equal(shiftMonth("9999-12", 1), "9999-12");
});

test("日付を変更して保存しても、キャンセルでも、出発した月が戻り先", () => {
  const href = "/plants/plants?tab=calender&month=2027-01";
  assert.equal(returnTab("calendar", "2027-01", "2027-02-04").href, href);
  assert.equal(returnTab("calendar", "2027-01", "").href, href);
  assert.equal(returnTab("calendar", "", "2027-01-05").href, href);
  assert.equal(returnTab("todo", "", "").href, "/plants/plants?tab=todo");
  assert.equal(returnTab("diaries", "", "").href, "/plants/plants?tab=diaries");
  assert.equal(returnTab("https://example.com", "", ""), undefined);
});

test("存在しない日付は自動入力しない", () => {
  for (const value of ["2026-02-29", "2027-04-31", "2027-00-01", "2027-13-01", null]) {
    assert.equal(validDate(value), "");
  }
  assert.equal(validDate("2028-02-29"), "2028-02-29");
});

test("日記の登録時刻は日本時間。繰り返しの間隔を日本語で表示", () => {
  assert.equal(creationTime("2026-12-26T15:05:00Z"), "00:05");
  assert.deepEqual([null, 1, 3, 7, 10].map(repeatLabel), ["", "毎日", "3日ごと", "毎週", "10日ごと"]);
});
