"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const {localizeContractPage} = require("../scripts/lib/french-contract-documents");
const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root,file),"utf8");
const context = vm.createContext({window:{}});
for(const file of ["data/legal/tenancy-data.js","data/legal/employment-contract-data.js","engines/tenancy-agreement-engine.js","engines/employment-contract-engine.js","assets/js/pages/fr-contract-documents.js","assets/js/pages/senegal-contract-terms.js"]){
  vm.runInContext(read(file),context);
}
for (const [hub,kind,en,engineName,title] of [
  ["contrat-bail","lease","tenancy-agreement","TenancyAgreementEngine","CONTRAT DE BAIL"],
  ["contrat-travail","employment","employment-contract","EmploymentContractEngine","CONTRAT DE TRAVAIL"]
]) {
  test(hub+" has a French template and native return link for every country",()=>{
    const api=context.window.AfroTools;
    const dir=path.join(root,"fr/tools",hub);
    const countries=fs.readdirSync(dir).filter(f=>f.endsWith(".html")&&f!=="index.html");
    assert.equal(countries.length,54);
    for(const file of countries){
      const html=read("fr/tools/"+hub+"/"+file);
      assert.equal(localizeContractPage(html,kind),html,file);
      assert.ok(html.includes('href="/fr/tools/'+hub+'/"'),file);
      assert.ok(!html.includes('href="/fr/tools/'+en+'/"'),file);
      assert.ok(html.includes('documents.generate("'+kind+'",E,CC,form)'),file);
      const code=html.match(/var CC='([A-Z]{2})'/)[1];
      const values={empName:"The Employee",tenName:"The Tenant",salary:345600,rent:125000,startDate:"2026-12-15"};
      const generated=api.FrenchContractDocuments.generate(kind,api[engineName],code,values);
      assert.ok(generated.html.includes("<h1>"+title+"</h1>"),file);
      assert.ok(generated.html.includes("15 décembre 2026"),file);
      assert.ok(generated.html.includes(kind==="lease"?"The Tenant":"The Employee"),file);
    }
  });
}
