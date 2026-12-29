import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { htmlToPlainText } from "../src/shared/lib/html-text.ts";

test("unit pages show only the introduction; mission and vision belong to the College", () => {
  for (const file of ["cet/components/CetFaculty.tsx", "department/components/DepartmentRecord.tsx"]) {
    const source = readFileSync(new URL(`../src/features/${file}`, import.meta.url), "utf8");
    assert.match(source, /department\.description/);
    assert.doesNotMatch(source, /department\.(mission|vision)|Sứ m|Tầm nhìn/, file);
  }
});

test("cards and search previews turn a formatted introduction into readable text", () => {
  const html = "<h3>Giới thiệu</h3><p>Khoa&nbsp;Điện &amp; Tự động hóa</p><img src='a.png'><ul><li>Một</li></ul>";
  assert.equal(htmlToPlainText(html), "Giới thiệu Khoa Điện & Tự động hóa Một");
  for (const file of ["department/components/FacultiesList.tsx", "about/components/AboutDepartments.tsx"]) {
    const source = readFileSync(new URL(`../src/features/${file}`, import.meta.url), "utf8");
    assert.match(source, /htmlToPlainText\(/, file);
  }
});

test("only the leadership page shows mission and vision", () => {
  const read = (file) => readFileSync(new URL(`../src/features/${file}`, import.meta.url), "utf8");
  const leadership = read("cet/components/CetLeadership.tsx");
  assert.match(leadership, /sanitizeRichHtml\(department\.mission/);
  assert.match(leadership, /sanitizeRichHtml\(department\.vision/);
  assert.ok(leadership.indexOf('id="cet-mission-title"') < leadership.indexOf('id="cet-board-title"'));
  assert.doesNotMatch(leadership, /Cơ cấu tổ chức/);
  assert.match(read("department/components/DepartmentRecord.tsx"), /isLeadership && <DepartmentMission/);
});
