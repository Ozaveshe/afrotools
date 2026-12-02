"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { parseExplicitPages } = require("../scripts/lib/i18n-explicit-pages");
const { createPlan } = require(process.env.SOLAR_PLAN_OWNER || "../scripts/build-reviewed-solar-inputs");
const dataset = require("../data/energy/solar-roi-country-dataset");
const options = { lang: "fr", overwriteExisting: true, all: false, validate: false };
const args = pages => ["--lang", "fr", ...pages.flatMap(page => ["--page", page]), "--overwrite-existing"];
test("single explicit pages retain existing normalization and locale behavior", () => {
  assert.deepEqual(parseExplicitPages(["--page", "/kenya/ke-paye/"], {lang:"sw"}), ["kenya/ke-paye"]);
  assert.deepEqual(parseExplicitPages([], {}), []);
});
test("multiple explicit French pages preserve exact order", () => {
  const pages = ["tools/solar-roi/kenya", "tools/solar-roi/algeria"];
  assert.deepEqual(parseExplicitPages(args(pages), options), pages);
});
test("missing page values fail rather than selecting a broad build", () => {
  for (const values of [["--page"], ["--page", "--overwrite-existing"]])
    assert.throws(() => parseExplicitPages(values, options), /requires a page path/);
});
test("unsafe or normalized duplicate batch pages fail closed", () => {
  for (const bad of ["../kenya", "tools/../kenya", "C:/other", "tools\\solar", "tools/x?y=1", "", "tools/x#fragment"]) {
    assert.throws(() => parseExplicitPages(args(["tools/solar-roi/kenya",bad]), options), /safe relative/);
  }
  assert.throws(() => parseExplicitPages(args(["/tools/solar-roi/kenya/","tools/solar-roi/kenya"]), options), /unique/);
});
test("batch mode cannot activate all, validation, refresh or implicit overwrite", () => {
  const values = args(["tools/solar-roi/kenya","tools/solar-roi/benin"]);
  for (const bad of [{lang:"sw"},{overwriteExisting:false},{all:true},{validate:true}])
    assert.throws(() => parseExplicitPages(values,{...options,...bad}), /Multiple explicit pages require/);
  assert.throws(() => parseExplicitPages([...values,"--refresh-kenya-restore"],options), /Multiple explicit pages require/);
});
test("Solar plan uses one French invocation for the exact existing 54-country cohort", () => {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), "afro-solar-batch-plan-"));
  assert.equal(path.dirname(fixture),path.resolve(os.tmpdir()));
  try {
    const dataPath=path.join(fixture,"data/energy/solar-roi-country-dataset.js");
    fs.mkdirSync(path.dirname(dataPath),{recursive:true});
    fs.copyFileSync(path.join(__dirname,"../data/energy/solar-roi-country-dataset.js"),dataPath);
    const outputs=["tools/solar-roi/index.html",...Object.values(dataset.countries).flatMap(c=>["tools/solar-roi/"+c.slug+"/index.html","fr/tools/roi-solaire/"+c.slug+"/index.html"])];
    for(const file of outputs){const p=path.join(fixture,file);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,"");}
    const plan=createPlan(fixture);
    assert.equal(plan.commands.length,3);
    assert.deepEqual(plan.commands.slice(0,2),[["scripts/generate-energy-x54.js","--tool","solar-roi","--countries-only"],["scripts/generate-energy-x54.js","--solar-root-selection-only"]]);
    const pages=parseExplicitPages(plan.commands[2].slice(1),options);
    assert.deepEqual(pages,Object.values(dataset.countries).map(c=>"tools/solar-roi/"+c.slug).sort((a,b)=>a.localeCompare(b)));
    assert.equal(pages.length,54);assert.equal(new Set(pages).size,54);
    assert.deepEqual(new Set(plan.outputs),new Set(outputs));
    fs.unlinkSync(path.join(fixture,outputs[1]));
    assert.throws(()=>createPlan(fixture), /ENOENT|Missing existing Solar/);
  } finally { fs.rmSync(fixture,{recursive:true}); }
});
