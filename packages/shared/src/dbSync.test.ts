import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  APP_ROLES,
  CONTENT_REPORT_REASONS,
  CONSENT_TYPES,
  BUDGET_CATEGORIES,
  PLACE_PRICE_KINDS,
  ALERT_SEVERITIES,
  INTERESTS,
  LANGUAGE_CODES,
  PLACE_REPORT_REASONS,
  PROFILE_ACCENTS,
  ROUTE_MODES,
  ROUTE_STOP_TYPES,
  PLACE_REPORT_STATUSES,
  RESERVED_USERNAME_PARTS,
  RESERVED_USERNAMES,
  SKILLS,
  TRAVEL_STYLES,
} from "./constants";

/** Guards against drift between packages/shared constants and SQL migrations. */
const migrationsDir = join(__dirname, "../../../supabase/migrations");
const sql = readdirSync(migrationsDir)
  .filter((f) => f.endsWith(".sql"))
  .sort()
  .map((f) => readFileSync(join(migrationsDir, f), "utf8"))
  .join("\n");

const quoted = (fragment: string) =>
  [...fragment.matchAll(/'([a-z_0-9]+)'/g)].map((m) => m[1]);

const enumValues = (name: string) => {
  const m = sql.match(
    new RegExp(`create type public\\.${name} as enum \\(([^;]+)\\);`),
  );
  if (!m?.[1]) throw new Error(`enum ${name} not found`);
  // Values added later with `alter type … add value` come after, in migration order.
  const added = [
    ...sql.matchAll(
      new RegExp(
        `alter type public\\.${name} add value (?:if not exists )?'([a-z_0-9]+)'`,
        "g",
      ),
    ),
  ].map((a) => a[1]);
  return [...quoted(m[1]), ...added];
};

const arrayAfter = (marker: string) => {
  const start = sql.indexOf(marker);
  if (start < 0) throw new Error(`marker not found: ${marker}`);
  const open = sql.indexOf("array[", start);
  const close = sql.indexOf("]", open);
  return quoted(sql.slice(open, close));
};

describe("DB ↔ shared constants", () => {
  it("enums match", () => {
    expect(enumValues("app_role")).toEqual([...APP_ROLES]);
    expect(enumValues("travel_style")).toEqual([...TRAVEL_STYLES]);
    expect(enumValues("consent_type")).toEqual([...CONSENT_TYPES]);
    expect(enumValues("place_report_reason")).toEqual([
      ...PLACE_REPORT_REASONS,
    ]);
    expect(enumValues("place_report_status")).toEqual([
      ...PLACE_REPORT_STATUSES,
    ]);
    expect(enumValues("route_mode")).toEqual([...ROUTE_MODES]);
    expect(enumValues("route_stop_type")).toEqual([...ROUTE_STOP_TYPES]);
    expect(enumValues("content_report_reason")).toEqual([
      ...CONTENT_REPORT_REASONS,
    ]);
    expect(enumValues("alert_severity")).toEqual([...ALERT_SEVERITIES]);
    expect(enumValues("budget_category")).toEqual([...BUDGET_CATEGORIES]);
    expect(enumValues("place_price_kind")).toEqual([...PLACE_PRICE_KINDS]);
  });
  it("allowed languages, interests and reserved usernames match", () => {
    expect(arrayAfter("constraint profiles_languages_allowed")).toEqual([
      ...LANGUAGE_CODES,
    ]);
    expect(arrayAfter("constraint profiles_interests_allowed")).toEqual([
      ...INTERESTS,
    ]);
    expect(arrayAfter("constraint profiles_skills_allowed")).toEqual([
      ...SKILLS,
    ]);
    expect(arrayAfter("function private.is_reserved_username")).toEqual([
      ...RESERVED_USERNAMES,
    ]);
  });
});

describe("reserved username parts", () => {
  it("match the database function", () => {
    expect(
      arrayAfter("create or replace function private.is_reserved_username_v2"),
    ).toEqual([...RESERVED_USERNAME_PARTS]);
  });
});

describe("profile accents", () => {
  it("match the database check", () => {
    const m = sql.match(/check \(accent in \(([^)]+)\)\)/);
    expect(m?.[1] ? quoted(m[1]) : null).toEqual([...PROFILE_ACCENTS]);
  });
});
