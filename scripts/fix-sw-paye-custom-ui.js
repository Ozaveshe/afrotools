const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

function read(filePath) {
  return fs.readFileSync(filePath, 'utf8');
}

function write(filePath, content) {
  fs.writeFileSync(filePath, content, 'utf8');
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchOne(content, regex) {
  const match = content.match(regex);
  return match ? match[1].trim() : '';
}

function applyExactMap(content, replacements) {
  let result = content;
  for (const [from, to] of replacements) {
    result = result.split(from).join(to);
  }
  return result;
}

function applyRegexMap(content, replacements) {
  let result = content;
  for (const [pattern, to] of replacements) {
    result = result.replace(pattern, to);
  }
  return result;
}

function upsertMeta(content, attr, value, anchors = []) {
  const tag = `<meta ${attr} content="${value}">`;
  const metaRegex = new RegExp(`<meta\\s+${escapeRegExp(attr)}\\s+content="[^"]*"\\s*\\/?>`);

  if (metaRegex.test(content)) {
    return content.replace(metaRegex, tag);
  }

  for (const anchor of anchors) {
    if (anchor.test(content)) {
      return content.replace(anchor, `$&\n${tag}`);
    }
  }

  return content.replace(/<\/head>/i, `${tag}\n</head>`);
}

function inferSwLocale(content) {
  const enHref = matchOne(content, /<link rel="alternate" hreflang="en" href="([^"]+)"/);
  const codeMatch = enHref.match(/\/([a-z]{2})-(?:paye|salary-tax)(?:\.html)?\/?$/i);
  return codeMatch ? `sw_${codeMatch[1].toUpperCase()}` : 'sw_KE';
}

function normalizeHeadMeta(content) {
  const canonical = matchOne(content, /<link rel="canonical" href="([^"]+)"\s*\/?>/);
  if (!canonical) return content;

  let result = content;
  result = upsertMeta(result, 'property="og:url"', canonical, [
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    /<link rel="canonical" href="[^"]+"\s*\/?>/i,
  ]);
  result = upsertMeta(result, 'property="og:locale"', inferSwLocale(result), [
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
  ]);
  return result;
}

function collectSwPayeFiles() {
  const files = [];
  const root = path.join(ROOT, 'sw');

  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const abs = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(abs);
        continue;
      }
      if (
        entry.isFile() &&
        entry.name === 'index.html' &&
        abs.includes(`${path.sep}kikokotoo-kodi-mshahara${path.sep}`)
      ) {
        files.push(abs);
      }
    }
  }

  walk(root);
  return files.sort();
}

const globalExact = [
  ['Home', 'Mwanzo'],
  ['Use the tool', 'Tumia zana'],
  ['Related guides', 'Miongozo inayohusiana'],
  ['Related tools', 'Zana zinazohusiana'],
  ['Quick answer', 'Jibu la haraka'],
  ['aria-label="Helpful next steps"', 'aria-label="Hatua zinazofuata zenye msaada"'],
  ['href="/salary-tax/"', 'href="/sw/mshahara-na-kodi/paye/"'],
  ['"name": "Comoros Kikokotoo cha PAYE 2025/26",', '"name": "Kikokotoo cha PAYE cha Komoro 2025/26",'],
  ['"url": "https://afrotools.com/comoros/km-paye",', '"url": "https://afrotools.com/sw/comoros/kikokotoo-kodi-mshahara/",'],
  ['"description": "Calculate Comoros mshahara halisi using 2025/26 DGI PAYE rates and CNPS contributions.",', '"description": "Kokotoa mshahara halisi wa Komoro kwa kutumia viwango vya PAYE vya DGI vya 2025/26 na michango ya CNPS.",'],
  ['"name": "Djibouti Kikokotoo cha PAYE 2026",', '"name": "Kikokotoo cha PAYE cha Jibuti 2026",'],
  ['"url": "https://afrotools.com/djibouti/dj-paye",', '"url": "https://afrotools.com/sw/djibouti/kikokotoo-kodi-mshahara/",'],
  ['"description": "Calculate Djibouti Kodi ya Mapato ya PAYE with accurate tax bands and deductions. Bure online calculator.",', '"description": "Kokotoa kodi ya mapato ya PAYE ya Jibuti kwa mabanda na makato sahihi ya kodi. Kikokotoo cha bure mtandaoni.",'],
  ['"name": "Eritrea Kikokotoo cha PAYE 2025/26",', '"name": "Kikokotoo cha PAYE cha Eritrea 2025/26",'],
  ['"url": "https://afrotools.com/eritrea/er-paye",', '"url": "https://afrotools.com/sw/eritrea/kikokotoo-kodi-mshahara/",'],
  ['"description": "Calculate Eritrea mshahara halisi using 2025/26 progressive income tax and social security contributions.",', '"description": "Kokotoa mshahara halisi wa Eritrea kwa kutumia kodi ya mapato ya hatua ya 2025/26 na michango ya hifadhi ya jamii.",'],
  ['"inLanguage": "en",', '"inLanguage": "sw",'],
  ['Marginal Rate', 'Kiwango cha Ukingo'],
  ['PAYE calculator', 'kikokotoo cha PAYE'],
  ['Progressive systems tax slices of income at different rates, so your blended rate is usually below the top marginal rate.', 'Mifumo ya hatua hutoza sehemu za mapato kwa viwango tofauti, hivyo kiwango chako cha wastani huwa chini ya kiwango cha juu cha ukingo.'],
  ['official Eritrean sources or a qualified tax advisor.', 'vyanzo rasmi vya Eritrea au mshauri wa kodi mwenye sifa.'],
  ['✦ Includes AI Advisor', '✦ Inajumuisha Mshauri wa AI'],
  ['✦ Includes Mshauri wa AI', '✦ Inajumuisha Mshauri wa AI'],
  ['Calculate →', 'Kokotoa →'],
  ['Calculate first →', 'Kokotoa kwanza →'],
  ['Calculate first to unlock', 'Kokotoa kwanza ili kufungua'],
  ['Calculate first to unlock →', 'Kokotoa kwanza ili kufungua →'],
  ['Get My PDF →', 'Pata PDF Yangu →'],
  ['Get My PDF ->', 'Pata PDF Yangu →'],
  ['Get PDF →', 'Pata PDF →'],
  ['Save as PDF', 'Hifadhi kama PDF'],
  ['Enter a valid salary', 'Weka mshahara sahihi'],
  ['Salary Input', 'Ingizo la Mshahara'],
  ['Annual or monthly gross', 'Ghafi ya mwaka au ya mwezi'],
  ['Monthly gross', 'Ghafi ya mwezi'],
  ['Annual gross before deductions', 'Ghafi ya mwaka kabla ya makato'],
  ['Or type exact monthly amount', 'Au andika kiasi halisi cha mwezi'],
  ['Mandatory Contributions', 'Michango ya Lazima'],
  ['Select all that apply', 'Chagua yote yanayokuhusu'],
  ['By Claude', 'Imeendeshwa na Claude'],
  ['by Claude', 'Imeendeshwa na Claude'],
  ['Employment Sector', 'Sekta ya Ajira'],
  ['Determines pension fund type', 'Huamua aina ya mfuko wa pensheni'],
  ['Determines social security fund', 'Huamua mfuko wa hifadhi ya jamii'],
  ['Private Sector', 'Sekta Binafsi'],
  ['Public Sector', 'Sekta ya Umma'],
  ['Pension Fund (7%)', 'Mfuko wa Pensheni (7%)'],
  ['Secondary Employment', 'Ajira ya Pili'],
  ['Secondary Income', 'Mapato ya Pili'],
  ['Flat 15% no deductions', '15% ya moja kwa moja bila makato'],
  ['Employee — tax-deductible', 'Mfanyakazi — inapunguzwa kwenye kodi'],
  ['Full salary included in tax', 'Mshahara wote hujumuishwa kwenye kodi'],
  ['Pension Fund Rates 2025/26', 'Viwango vya Mfuko wa Pensheni 2025/26'],
  ['Employee Pension (all sectors)', 'Pensheni ya Mfanyakazi (sekta zote)'],
  ['Employee Social Security', 'Hifadhi ya Jamii ya Mfanyakazi'],
  ['Employer Social Security', 'Hifadhi ya Jamii ya Mwajiri'],
  ['Active Deductions', 'Makato Yanayotumika'],
  ['Active Makato', 'Makato Yanayotumika'],
  ['Before deductions', 'Kabla ya makato'],
  ['Family Status', 'Hali ya Familia'],
  ['Dependent Children', 'Watoto Wategemezi'],
  ['Monthly Equivalent', 'Sawa na Mwezi'],
  ['Employee NOSI (social ins.)', 'NOSI ya mfanyakazi (bima ya jamii)'],
  ['Progressive 2025/26 Mabanda ya Mwezi', 'Mabanda ya Mwezi ya Hatua 2025/26'],
  ['1% (no cap)', '1% (hakuna kikomo)'],
  ['Calculate My Mshahara Halisi →', 'Kokotoa Mshahara Halisi →'],
  ['Calculate My Mshahara Halisi', 'Kokotoa Mshahara Halisi'],
  ['Analysis complete', 'Uchambuzi umekamilika'],
  ['Try Again', 'Jaribu Tena'],
  ['Ask below ↓', 'Uliza hapa chini ↓'],
  ['Ask a follow-up below ↓', 'Uliza swali la kufuatilia hapa chini ↓'],
  ['Ask a follow-up below &darr;', 'Uliza swali la kufuatilia hapa chini &darr;'],
  ['Unable to generate.', 'Imeshindikana kutengeneza uchambuzi.'],
  ['AI temporarily unavailable.', 'Uchambuzi wa AI haupatikani kwa sasa.'],
  ['Thinking...', 'Inafikiri...'],
  ['No response.', 'Hakuna jibu.'],
  ['Unable to respond right now.', 'Haiwezi kujibu sasa hivi.'],
  ['Get AI Tax Analysis', 'Pata Uchambuzi wa AI'],
  ['Get AI Kodi Analysis →', 'Pata Uchambuzi wa AI →'],
  ['Get AI Kodi Analysis', 'Pata Uchambuzi wa AI'],
  ['Gross Income', 'Mapato Ghafi'],
  ['Annual Gross', 'Ghafi ya Mwaka'],
  ['Monthly Halisi', 'Halisi ya Mwezi'],
  ['Net Pay Summary', 'Muhtasari wa Mshahara Halisi'],
  ['Employee gross salary', 'Mshahara ghafi wa mfanyakazi'],
  ['Section 3 — ', 'Sehemu ya 3 — '],
  ['Section 3 — Monthly Net Pay Summary', 'Sehemu ya 3 — Muhtasari wa Halisi ya Mwezi'],
  ['Section 3 — Annual Net Pay Summary', 'Sehemu ya 3 — Muhtasari wa Halisi ya Mwaka'],
  ['Section 3 — Net Pay Summary', 'Sehemu ya 3 — Muhtasari wa Mshahara Halisi'],
  ['Gross: ', 'Ghafi: '],
  ['Annual gross', 'Ghafi ya mwaka'],
  ['annual gross', 'ghafi ya mwaka'],
  ['ANNUAL GROSS', 'GHAFI YA MWAKA'],
  ['full annual gross', 'jumla ya ghafi ya mwaka'],
  ['Monthly take-home', 'Halisi ya mwezi'],
  ['Annual take-home', 'Halisi ya mwaka'],
  ['take-home pay', 'mshahara halisi'],
  ['take-home', 'halisi'],
  ['Tax: ', 'Kodi: '],
  ['Effective: ', 'Kiwango halisi: '],
  ['AI unavailable.', 'AI haipatikani kwa sasa.'],
  ['Gross monthly salary before tax', 'Mshahara ghafi wa mwezi kabla ya kodi'],
  ['Income tax', 'Kodi ya mapato'],
  ['Taxable income', 'Mapato yanayotozwa kodi'],
  ['Net taxable income', 'Mapato halisi yanayotozwa kodi'],
  ['Salary after CNPS', 'Mshahara baada ya CNPS'],
  ['Professional allowance', 'Posho ya kitaaluma'],
  ['Assessable income for IRPP', 'Mapato yanayokadiriwa kwa IRPP'],
  ['IRPP before CAC', 'IRPP kabla ya CAC'],
  ['Total DGI payroll tax', 'Jumla ya kodi ya mshahara ya DGI'],
  ['What are the DGI tax bands?', 'Mabanda ya kodi ya DGI ni yapi?'],
  ['What are the Gabon IRPP tax bands for 2025/26?', 'Mabanda ya kodi ya IRPP ya Gabon kwa 2025/26 ni yapi?'],
  ['What are the Chad IRPP income tax bands for 2025/26?', 'Mabanda ya kodi ya mapato ya Chad IRPP kwa 2025/26 ni yapi?'],
  ['What are the IRPF tax bands?', 'Mabanda ya kodi ya IRPF ni yapi?'],
  ['What are the São Tomé & Príncipe PAYE tax bands for 2025/26?', 'Mabanda ya PAYE ya São Tomé na Príncipe kwa 2025/26 ni yapi?'],
  ['What is INSS in São Tomé & Príncipe?', 'INSS ni nini katika São Tomé na Príncipe?'],
  ['Understanding Equatorial Guinea IRPF Income Tax', 'Kuelewa Kodi ya Mapato ya IRPF ya Guinea ya Ikweta'],
  ['MUR · Mauritiusn Shilling', 'MUR · Rupia ya Mauritius'],
  ['AI analysis timed out. Your calculation results above are accurate.', 'Uchambuzi wa AI umechelewa. Matokeo yako ya hesabu hapo juu ni sahihi.'],
  ['Uchambuzi wa AI haupatikani kwa sasa. Your calculation results above are accurate.', 'Uchambuzi wa AI haupatikani kwa sasa. Matokeo yako ya hesabu hapo juu ni sahihi.'],
  ['Imeshindikana kutengeneza uchambuzi. Your calculated results above are accurate.', 'Imeshindikana kutengeneza uchambuzi. Matokeo yako ya hesabu hapo juu ni sahihi.'],
  ['Too many requests — try again in a minute.', 'Maombi ni mengi sana — jaribu tena baada ya dakika moja.'],
  ['Too many requests - try again in a minute.', 'Maombi ni mengi sana - jaribu tena baada ya dakika moja.'],
  ['Too many requests - try again in a minute.', 'Maombi ni mengi sana — jaribu tena baada ya dakika moja.'],
  ['Too many requests - please try again in a minute.', 'Maombi ni mengi sana — tafadhali jaribu tena baada ya dakika moja.'],
  ['Toggle to include / exclude', 'Washa au zima'],
  ['<th>Tax Rate</th>', '<th>Kiwango cha Kodi</th>'],
  ['Monthly Gross', 'Ghafi ya Mwezi'],
  ['Monthly Taxable Income', 'Mapato ya Mwezi Yanayotozwa Kodi'],
  ['PAYE Income Tax', 'Kodi ya Mapato ya PAYE'],
  ['PAYE income tax', 'Kodi ya Mapato ya PAYE'],
  ['Employee CNSS', 'CNSS ya Mfanyakazi'],
  ['Employer CNSS', 'CNSS ya Mwajiri'],
  ['CNSS Social Security', 'CNSS ya Hifadhi ya Jamii'],
  ['Social Security Rates 2025', 'Viwango vya Hifadhi ya Jamii 2025'],
  ['Employment Scheme', 'Mpango wa Ajira'],
  ['South African Rand', 'Randi ya Afrika Kusini'],
  ['Medical Aid Members', 'Wanachama wa Bima ya Matibabu'],
  ['Medical Aid', 'Bima ya Matibabu'],
  ['Salary breakdown chart', 'Chati ya muhtasari wa mshahara'],
  ['See what changed', 'Tazama kilichobadilika'],
  ['Payroll Scope', 'Wigo wa Mishahara'],
  ['Standard SPF-covered employment', 'Ajira ya kawaida inayofunikwa na SPF'],
  ['Personal Status', 'Hali ya Kibinafsi'],
  ['Person with Disability', 'Mtu mwenye Ulemavu'],
  ['Voluntary, tax-deductible', 'Hiari, inapunguzwa kwenye kodi'],
  ['SSNIT Tier I + II', 'SSNIT Ngazi ya I + II'],
  ['Tier III Contribution (Annual)', 'Mchango wa Ngazi ya III (kwa mwaka)'],
  ['Personal Reliefs (GRA-registered)', 'Unafuu wa Binafsi (umesajiliwa GRA)'],
  ['Marriage Relief', 'Unafuu wa Ndoa'],
  ['Your email', 'Barua pepe yako'],
  ['placeholder="Email"', 'placeholder="Barua pepe"'],
  ['Ask…', 'Uliza...'],
  ['Calculate first ->', 'Kokotoa kwanza →'],
  ['Entry Period', 'Kipindi cha Kuingiza'],
  ['Employer-dependent', 'Hutegemea mwajiri'],
  ['How to Calculate PAYE in Nigeria', 'Jinsi ya Kukokotoa PAYE nchini Nigeria'],
  ['Nigeria Import Duty Guide', 'Mwongozo wa Ushuru wa Forodha wa Nigeria'],
  ['Source:', 'Chanzo:'],
  ['Informational only.', 'Kwa taarifa tu.'],
  ['Total Gharama ya Mwajiri:', 'Jumla ya Gharama ya Mwajiri:'],
  ['Total Employer Monthly Cost', 'Jumla ya Gharama ya Mwajiri kwa Mwezi'],
  ['Total Annual Makato', 'Jumla ya Makato ya Mwaka'],
  ['Monthly Mshahara Ghafi', 'Mshahara Ghafi wa Mwezi'],
  ['Tax Before Credit', 'Kodi Kabla ya Punguzo'],
  ['Tax Credit (M12,240)', 'Punguzo la Kodi (M12,240)'],
  ['Annual PAYE', 'PAYE ya Mwaka'],
  ['Annual OTR Tax', 'Kodi ya OTR ya Mwaka'],
  ['OTR income tax', 'Kodi ya mapato ya OTR'],
  ['OTR Salary Barème', 'Barème ya Mshahara ya OTR'],
  ['Private (CNSS)', 'Binafsi (CNSS)'],
  ['Public (CNSS)', 'Umma (CNSS)'],
  ['Salary Worker', 'Mfanyakazi wa Mishahara'],
  ['Medical aid tax credit', 'Mkopo wa kodi wa bima ya matibabu'],
  ['Disability Relief', 'Unafuu wa Ulemavu'],
  ['Disability Relief (25%)', 'Unafuu wa Ulemavu (25%)'],
  ['How can I pay less tax?', 'Ninawezaje kulipa kodi kidogo?'],
  ['Understanding Nigeria Tax', 'Kuelewa Kodi ya Nigeria'],
  ['Eligible Dependents', 'Wategemezi Wanaostahili'],
  ['CNPS (all employees)', 'CNPS (wafanyakazi wote)'],
  ['How Senegal Income Tax (DGID) Is Calculated 2025', 'Jinsi Kodi ya Mapato ya Senegal (DGID) Inavyohesabiwa 2025'],
  ['Family Parts (RICF)', 'Sehemu za Familia (RICF)'],
  ['Official monthly family reduction', 'Punguzo rasmi la familia la kila mwezi'],
  ['CNPS Social Security 2025', 'CNPS ya Hifadhi ya Jamii 2025'],
  ['CNPS Social Security', 'CNPS ya Hifadhi ya Jamii'],
  ['CSS Social Security', 'CSS ya Hifadhi ya Jamii'],
  ['CSS Social Security 2025', 'CSS ya Hifadhi ya Jamii 2025'],
  ['Employee CNPS pension', 'Pensheni ya CNPS ya Mfanyakazi'],
  ['Employee CNPS retirement', 'Pensheni ya CNPS ya Mfanyakazi'],
  ['Employee INSS', 'INSS ya Mfanyakazi'],
  ['Employer INSS', 'INSS ya Mwajiri'],
  ['Impôt brut before RICF', 'Impôt brut kabla ya RICF'],
  ['Employee health insurance', 'Bima ya afya ya mfanyakazi'],
  ['Employer health insurance', 'Bima ya afya ya mwajiri'],
  ['Employer health insurance (3.25%, no cap)', 'Bima ya afya ya mwajiri (3.25%, hakuna kikomo)'],
  ['Employer total', 'Jumla ya mwajiri'],
  ['employee — tax-deductible', 'ya mfanyakazi — inapunguzwa kwenye kodi'],
  ['Dependents', 'Wategemezi'],
  ['0 to 6 for family relief', '0 hadi 6 kwa unafuu wa familia'],
  ['Family relief (', 'Unafuu wa familia ('],
  ['Family relief:', 'Unafuu wa familia:'],
  ['family relief', 'unafuu wa familia'],
  ['employer summary', 'muhtasari wa mwajiri'],
  ['Section 1 — Monthly Income &amp; Makato', 'Sehemu ya 1 — Mapato ya Mwezi na Makato'],
  ['Section 2 — Income Tax Computation (2025/26)', 'Sehemu ya 2 — Hesabu ya Kodi ya Mapato (2025/26)'],
  ['Section 2 — DGTF Income Tax Computation (2025/26)', 'Sehemu ya 2 — Hesabu ya Kodi ya Mapato ya DGTF (2025/26)'],
  ['Section 2 — ITS Computation (DGI 2025/26)', 'Sehemu ya 2 — Hesabu ya ITS (DGI 2025/26)'],
  ['Section 3 — Monthly Muhtasari wa Mshahara Halisi', 'Sehemu ya 3 — Muhtasari wa Mshahara Halisi wa Mwezi'],
  ['Section 4 — Gharama ya Mwajiri (Monthly)', 'Sehemu ya 4 — Gharama ya Mwajiri (Mwezi)'],
  ['Section 5 — Legal Basis &amp; Sources', 'Sehemu ya 5 — Msingi wa Kisheria na Vyanzo'],
  ['Income in 0% band — no tax due', 'Mapato katika bendi ya 0% — hakuna kodi inayodaiwa'],
  ['Income in 0% band — no PAYE due', 'Mapato katika bendi ya 0% — hakuna PAYE inayodaiwa'],
  ['Monthly Income Tax', 'Kodi ya mapato ya mwezi'],
  ['Monthly DGTF Tax (annual ÷ 12)', 'Kodi ya DGTF ya mwezi (ya mwaka ÷ 12)'],
  ['Monthly PAYE', 'PAYE ya mwezi'],
  ['DGTF income tax', 'Kodi ya mapato ya DGTF'],
  ['Total Monthly Makato', 'Jumla ya Makato ya Mwezi'],
  ['INSS Rates 2025', 'Viwango vya INSS 2025'],
  ['CNSS Rates 2025', 'Viwango vya CNSS 2025'],
  ['INPS Rates 2025', 'Viwango vya INPS 2025'],
  ['NSSA Rates 2025', 'Viwango vya NSSA 2025'],
  ['Hifadhi ya Jamii Rates 2025', 'Viwango vya Hifadhi ya Jamii 2025'],
  ['INSS (employee)', 'INSS (mfanyakazi)'],
  ['6% of gross (no cap)', '6% ya mshahara ghafi (hakuna kikomo)'],
  ['3% of gross (no cap)', '3% ya mshahara ghafi (hakuna kikomo)'],
  ['11% of gross (no cap)', '11% ya mshahara ghafi (hakuna kikomo)'],
  ['NOSI (social ins.)', 'NOSI (bima ya jamii)'],
  ['11% — tax-deductible', '11% — inapunguzwa kwenye kodi'],
  ['Employee total', 'Jumla ya mfanyakazi'],
  ['Employer NOSI', 'NOSI ya mwajiri'],
  ['Employer NOSI (18.75%, capped EGP 14,500/mo)', 'NOSI ya mwajiri (18.75%, kikomo EGP 14,500/mwezi)'],
  ['capped EGP 14,500/mo', 'kikomo EGP 14,500/mwezi'],
  ['Bima ya afya ya mwajiri (3.25%, no cap)', 'Bima ya afya ya mwajiri (3.25%, hakuna kikomo)'],
  ['4.48% employee — capped MAD 6k/mo', '4.48% ya mfanyakazi — kikomo MAD 6k/mwezi'],
  ['4.5% employee — capped', '4.5% ya mfanyakazi — kikomo kimewekwa'],
  ['USD Table', 'Jedwali la USD'],
  ['Official USD Tax Table', 'Jedwali Rasmi la Kodi la USD'],
  ['AIDS Levy', 'Tozo ya AIDS'],
  ['AIDS levy', 'tozo ya AIDS'],
  ['Employee NSSA', 'NSSA ya mfanyakazi'],
  ['Employer NSSA', 'NSSA ya mwajiri'],
  ['<span class="src">INPS</span>Social Security', '<span class="src">INPS</span>Hifadhi ya Jamii'],
  ['Tax + AIDS Levy', 'Kodi + Tozo ya AIDS'],
  ['Kodi ya mapato before AIDS levy', 'Kodi ya mapato kabla ya tozo ya AIDS'],
  ['Social security employee contribution (3%) is fully unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi kabla ya kodi ya mapato kuhesabiwa. Employer contribution (11%) is a separate cost shown in employer chart.', 'Mchango wa hifadhi ya jamii wa mfanyakazi (3%) unakubaliwa kikamilifu kama punguzo kutoka mapato yanayotozwa kodi kabla ya kodi ya mapato kuhesabiwa. Mchango wa mwajiri (11%) ni gharama tofauti inayoonyeshwa kwenye chati ya mwajiri.'],
  ['Imehesabiwa kwa mwezi kwa mapato yanayotozwa kodi (gross minus social security). Social security employee contribution (3%) is fully deductible from gross before income tax is applied.', 'Imehesabiwa kwa mwezi kwa mapato yanayotozwa kodi (ghafi ukiondoa hifadhi ya jamii). Mchango wa hifadhi ya jamii wa mfanyakazi (3%) hupunguzwa kikamilifu kutoka ghafi kabla ya kodi ya mapato kutumika.'],
  ['Total social security contribution: 14% (3% employee + 11% employer). Employee contribution is unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi kabla ya hesabu ya kodi ya mapato. Paid via employer to government.', 'Jumla ya mchango wa hifadhi ya jamii ni 14% (3% mfanyakazi + 11% mwajiri). Mchango wa mfanyakazi unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi kabla ya hesabu ya kodi ya mapato. Hulipwa kupitia mwajiri kwa serikali.'],
  ['Social security employee (', 'Hifadhi ya jamii ya mfanyakazi ('],
  ['Social security (employee)', 'Hifadhi ya jamii (mfanyakazi)'],
  ['Employer social security (11%)', 'Hifadhi ya jamii ya mwajiri (11%)'],
  ['Progressive income tax with seven monthly bands from 0% to 30% on employment income. Tax calculated on gross minus social security contributions.', 'Kodi ya mapato ya hatua yenye mabanda saba ya kila mwezi kutoka 0% hadi 30% kwenye mapato ya ajira. Kodi hukokotolewa kwa ghafi ukiondoa michango ya hifadhi ya jamii.'],
  ['Mapato yanayotozwa kodi after social security:', 'Mapato yanayotozwa kodi baada ya hifadhi ya jamii:'],
  ['INPS employee 3.6% of gross (deductible before ITS). Employer 12%. Administered by Institut National de Prévoyance Sociale (inps.ml).', 'INPS ya mfanyakazi ni 3.6% ya ghafi (inapunguzwa kabla ya ITS). Mwajiri ni 12%. Inasimamiwa na Institut National de Prévoyance Sociale (inps.ml).'],
  ['NSSA</span>Social Security', 'NSSA</span>Hifadhi ya Jamii'],
  ['4.5% employee + 4.5% employer on pensionable earnings, capped at the USD 700/month ceiling used by this calculator.', '4.5% ya mfanyakazi + 4.5% ya mwajiri kwenye mapato ya pensheni, ikiwa na kikomo cha USD 700/mwezi kinachotumiwa na kikokotoo hiki.'],
  ['Remit by 10th of following month', 'Wasilisha ifikapo tarehe 10 ya mwezi unaofuata'],
  ['What are the Togo OTR progressive tax bands for 2025/26?', 'Mabanda ya kodi ya hatua ya OTR ya Togo kwa 2025/26 ni yapi?'],
  ['Central African Republic Kodi ya PAYE Guide 2025/26', 'Mwongozo wa Kodi ya PAYE ya Jamhuri ya Afrika ya Kati 2025/26'],
  ['São Tomé and Príncipe Kodi ya PAYE Guide 2025/26', 'Mwongozo wa Kodi ya PAYE ya São Tomé na Príncipe 2025/26'],
  ['IRPF Tax', 'Kodi ya IRPF'],
  ['Annual Tax (XAF)', 'Kodi ya Mwaka (XAF)'],
  ['Emp SS', 'Hifadhi ya Jamii ya Mwajiri'],
  ['Employee CSG', 'CSG ya Mfanyakazi'],
  ['Employee NSF', 'NSF ya Mfanyakazi'],
  ['Employer CSG', 'CSG ya Mwajiri'],
  ['Employer NSF + Training Levy', 'NSF ya Mwajiri + Tozo ya Mafunzo'],
  ['Employee CSG + NSF', 'CSG + NSF ya Mfanyakazi'],
  ['Employer CSG + NSF', 'CSG + NSF ya Mwajiri'],
  ['Monthly Chargeable Income (estimate)', 'Mapato ya Mwezi Yanayotozwa Kodi (makadirio)'],
  ['Monthly taxable income before quotient', 'Mapato ya Mwezi Yanayotozwa Kodi kabla ya mgawo wa familia'],
  ['Monthly taxable income', 'Mapato ya Mwezi Yanayotozwa Kodi'],
  ['Chargeable Income', 'Mapato Yanayotozwa Kodi'],
  ['Family quotient', 'Mgawo wa familia'],
  ['Deducted before IRPP in this model', 'Hukatwa kabla ya IRPP katika modeli hii'],
  ['Additional employer cost in this model', 'Gharama ya ziada ya mwajiri katika modeli hii'],
  ['Africa\'s Financial Calculator Platform', 'Jukwaa la Vikokotoo vya Fedha Afrika'],
  ['Flat 30% no deductions', '30% ya moja kwa moja bila makato'],
  ['Updated 6 Aprili 2026 · Informational estimate.', 'Ilisasishwa 6 Aprili 2026 · Makadirio ya taarifa.'],
  ['Updated 6 Aprili 2026 · Source references: DGI (dgi.km), CNPS · Informational estimate.', 'Ilisasishwa 6 Aprili 2026 · Marejeo ya vyanzo: DGI (dgi.km), CNPS · Makadirio ya taarifa.'],
  ['⚠ Secondary employment: flat 30% applied to full gross — no tax-free band, no CNPS deduction for PAYE purposes.', '⚠ Ajira ya pili: 30% ya moja kwa moja imetumika kwenye ghafi yote — hakuna bendi isiyotozwa kodi na hakuna punguzo la CNPS kwa madhumuni ya PAYE.'],
  ['⚠ Secondary employment: flat 30% applied to full gross — no tax-free band.', '⚠ Ajira ya pili: 30% ya moja kwa moja imetumika kwenye ghafi yote — hakuna bendi isiyotozwa kodi.'],
  ['⚠ Secondary employment: flat 30% applied to full gross — no tax-free band, no INPS deduction for ITS purposes.', '⚠ Ajira ya pili: 30% ya moja kwa moja imetumika kwenye ghafi yote — hakuna bendi isiyotozwa kodi na hakuna punguzo la INPS kwa madhumuni ya ITS.'],
  ['strip.innerHTML = `<strong>Jumla ya Gharama ya Mwajiri: ${fmt(RESULT.totalEmployerCostMonthly)}/month</strong><br>Gross + CNSS employer ${fmt(empSocial)}/mo.`;', 'strip.innerHTML = `<strong>Jumla ya Gharama ya Mwajiri: ${fmt(RESULT.totalEmployerCostMonthly)}/mwezi</strong><br>Ghafi + CNSS ya mwajiri ${fmt(empSocial)}/mwezi.`;'],
  ['Salary worker CNSS case', 'Mfano wa CNSS wa mfanyakazi wa mishahara'],
  ['Detached civil servant case', 'Mfano wa mtumishi wa umma aliyepangiwa'],
  ['Income Tax Act', 'Sheria ya Kodi ya Mapato'],
  ['Finance Act', 'Sheria ya Fedha'],
  ['NAPSA Act', 'Sheria ya NAPSA'],
  ['Labour Code', 'Kanuni ya Kazi'],
  ['Angolan Kwanza', 'Kwanza ya Angola'],
  ['Zambian Kwacha', 'Kwacha ya Zambia'],
  ['ERN per month', 'ERN kwa mwezi'],
  ['XOF per year', 'XOF kwa mwaka'],
  ['XAF per year', 'XAF kwa mwaka'],
  ['Private (CNPS)', 'Binafsi (CNPS)'],
  ['Public (CNPS)', 'Umma (CNPS)'],
  ['CNSS pension', 'Pensheni ya CNSS'],
  ['Health Insurance', 'Bima ya Afya'],
  ['Health insurance', 'Bima ya afya'],
  ['NOSI &amp; Health Insurance 2025', 'NOSI na Bima ya Afya 2025'],
  ['Affects personal msamahaion', 'Huathiri msamaha wa binafsi'],
  ['Personal msamahaion', 'Msamaha wa binafsi'],
  ['NOSI social insurance', 'NOSI ya bima ya jamii'],
  ['Net Annual Taxable Income (NATI)', 'Mapato Halisi ya Mwaka Yanayotozwa Kodi (NATI)'],
  ['Bracket exclusion adjustment', 'Marekebisho ya kuondoa bendi'],
  ['Total Income Tax', 'Jumla ya Kodi ya Mapato'],
  ['Annual Taxable Income', 'Mapato ya Mwaka Yanayotozwa Kodi'],
  ['<th>Annual Income (XOF)</th>', '<th>Mapato ya Mwaka (XOF)</th>'],
  ['<th>Annual Income (XAF)</th>', '<th>Mapato ya Mwaka (XAF)</th>'],
  ['<th>Rate</th>', '<th>Kiwango</th>'],
  ['<th>Tax on Band</th>', '<th>Kodi kwa Bendi</th>'],
  ['<th>Cumulative Tax</th>', '<th>Kodi ya Jumla Hadi Hapo</th>'],
  ['Up to XOF ', 'Hadi XOF '],
  ['Up to XAF ', 'Hadi XAF '],
  ['Total tax payable', 'Jumla ya kodi inayolipwa'],
  ['Total Employer Annual Cost', 'Jumla ya Gharama ya Mwajiri kwa Mwaka'],
  ['Employer SPF Pension (5%)', 'Pensheni ya SPF ya mwajiri (5%)'],
  ['Employer NAPSA (5%, capped K20,498.40)', 'NAPSA ya mwajiri (5%, kikomo K20,498.40)'],
  ['NSSA (employee)', 'NSSA ya mfanyakazi'],
  ['Reference', 'Marejeo'],
  ['Summary 2025/26', 'Muhtasari 2025/26'],
  ['Monthly Tax', 'Kodi ya Mwezi'],
  ['Income Tax Proclamation', 'Tangazo la Kodi ya Mapato'],
  ['Pension Regs', 'Kanuni za Pensheni'],
  ['Pending 2025/26', 'Inasubiri 2025/26'],
  ['7% of gross salary', '7% ya mshahara ghafi'],
  ['Total Pension Contribution', 'Jumla ya Mchango wa Pensheni'],
  ['0%a-"20%', '0%–20%'],
  ['Tunisia PAYE (Kiingereza)', 'PAYE ya Tunisia (Kiingereza)'],
  ['<th>Monthly Income (XOF)</th>', '<th>Mapato ya Mwezi (XOF)</th>'],
  ['IUTS Rate', 'Kiwango cha IUTS'],
  ['ITS Rate', 'Kiwango cha ITS'],
  ['IRPP Rate', 'Kiwango cha IRPP'],
  ['Standard SPF payroll', 'Mshahara wa kawaida wa SPF'],
  ['5% employee', '5% ya mfanyakazi'],
  ['Standard payroll case', 'Mfano wa kawaida wa mishahara'],
  ['<p class="ng-sources-foot">This calculator models the standard payroll case under the current published rate structure. Employer-specific deductions can still differ.</p>', '<p class="ng-sources-foot">Kikokotoo hiki kinaonyesha mfano wa kawaida wa mishahara chini ya muundo wa sasa wa viwango vilivyochapishwa. Makato maalum ya mwajiri yanaweza bado kutofautiana.</p>'],
  ['Official IRPS rate table reference used for the progressive monthly tax bands.', 'Marejeo rasmi ya jedwali la viwango vya IRPS linalotumika kwa mabanda ya mwezi ya hatua ya kodi.'],
  ['IRPS FAQ', 'Maswali ya IRPS'],
  ['Budget Speech', 'Hotuba ya Bajeti'],
  ['SARS Budget Tax Guide 2025/26', 'Mwongozo wa Kodi wa Bajeti wa SARS 2025/26'],
  ['Unemployment Insurance Act 63 of 2001', 'Sheria ya Bima ya Ukosefu wa Ajira 63 ya 2001'],
  ['Tax rebate: E8,200/yr applied after tax calculation.', 'Punguzo la kodi: E8,200 kwa mwaka hutumika baada ya hesabu ya kodi.'],
  ['Sheria ya Kodi ya Mapato 58 of 1962', 'Sheria ya Kodi ya Mapato ya 58 ya 1962'],
  ['Sheria ya Kodi ya Mapato 58 of 1962 (as amended)', 'Sheria ya Kodi ya Mapato ya 58 ya 1962 (kama ilivyorekebishwa)'],
  ['IRPP General Tax Code', 'Kanuni ya Jumla ya Kodi ya IRPP'],
  ['General Tax Code', 'Kanuni ya Jumla ya Kodi'],
  ['Tax (XAF)', 'Kodi (XAF)'],
  ['Emp CNSS', 'CNSS ya mwajiri'],
  ['CNPS (employee)', 'CNPS ya mfanyakazi'],
  ['CNPS (employer)', 'CNPS ya mwajiri'],
  ['Emp CNSS (employee)', 'CNSS ya mfanyakazi'],
  ['Emp CNSS (employer)', 'CNSS ya mwajiri'],
  ['Monthly IUTS', 'IUTS ya Mwezi'],
  ['Mchango wa NSSA wa mwajiriwa (3.5%)', 'Mchango wa NSSA wa mfanyakazi (4.5%)'],
  ['mchango wa NSSA wa mwajiriwa (3.5%)', 'mchango wa NSSA wa mfanyakazi (4.5%)'],
  ['Sources', 'Marejeo'],
  ['Sources & Verification', 'Marejeo na Uthibitishaji'],
  ['Marejeo &amp; Verification', 'Marejeo na Uthibitishaji'],
  ['Primary materials used for the current IRPS and INSS model on this page.', 'Nyaraka kuu zilizotumika kwa modeli ya sasa ya IRPS na INSS kwenye ukurasa huu.'],
  ['Administrative guidance on withholding and employment-income handling.', 'Mwongozo wa kiutawala kuhusu ukataji na ushughulikiaji wa mapato ya ajira.'],
  ['Official 3% employee and 4% employer contribution split used in this calculator.', 'Mgawanyo rasmi wa mchango wa 3% kwa mfanyakazi na 4% kwa mwajiri unaotumiwa na kikokotoo hiki.'],
  ['South Africa VAT Calculator', 'Kikokotoo cha VAT cha Afrika Kusini'],
  ['SA Tax Brackets Guide', 'Mwongozo wa Mabanda ya Kodi ya SA'],
  ['Salary After Tax Guide', 'Mwongozo wa Mshahara Baada ya Kodi'],
  ['Monthly amount', 'Kiasi cha mwezi'],
  ['Used for standard ITS relief', 'Hutumika kwa unafuu wa kawaida wa ITS'],
  ['Single', 'Mseja'],
  ['Married', 'Ameoa/Ameolewa'],
  ['Detached Civil Servant', 'Mtumishi wa Umma Aliyepangiwa'],
  ['Employee INPS', 'INPS ya mfanyakazi'],
  ['Employer INPS', 'INPS ya mwajiri'],
  ['Employee NAPSA', 'NAPSA ya mfanyakazi'],
  ['Employer NAPSA', 'NAPSA ya mwajiri'],
  ['Employee CSS', 'CSS ya mfanyakazi'],
  ['Employer CSS', 'CSS ya mwajiri'],
  ['Seychelles Pension Fund (SPF) Rates 2025', 'Viwango vya Seychelles Pension Fund (SPF) 2025'],
  ['Employee pension (SPF)', 'Pensheni ya mfanyakazi (SPF)'],
  ['Employer pension (SPF)', 'Pensheni ya mwajiri (SPF)'],
  ['SPF Pension', 'Pensheni ya SPF'],
  ['Gross + SPF pension', 'Ghafi + pensheni ya SPF'],
  ['5% of gross salary', '5% ya mshahara ghafi'],
  ['Pension contributions administered by the Seychelles Pension Fund (SPF). Seychelles has no SDL or WCF. PAYE due to SRC by 21st of following month. Pension due separately to SPF.', 'Michango ya pensheni inasimamiwa na Seychelles Pension Fund (SPF). Seychelles haina SDL wala WCF. PAYE inapaswa kuwasilishwa kwa SRC ifikapo tarehe 21 ya mwezi unaofuata. Pensheni hulipwa kando kwa SPF.'],
  ['NAPSA Rates 2025', 'Viwango vya NAPSA 2025'],
  ['Calculated annually on gross employment income. NAPSA employee and employer contributions are capped at K1,708.20/month or K20,498.40/year for the rate set used here.', 'Hukokotolewa kwa mwaka kwenye mapato ghafi ya ajira. Michango ya NAPSA ya mfanyakazi na ya mwajiri ina kikomo cha K1,708.20/mwezi au K20,498.40/mwaka kwa seti ya viwango inayotumiwa hapa.'],
  ['5% of gross (capped K1,708.20/mwezi)', '5% ya ghafi (kikomo K1,708.20/mwezi)'],
  ['NAPSA contributions are separate from PAYE. Monthly cap converts to K20,498.40 annually. Employer contribution is not deducted from employee pay but is added to employer cost.', 'Michango ya NAPSA iko kando na PAYE. Kikomo cha mwezi hubadilika kuwa K20,498.40 kwa mwaka. Mchango wa mwajiri haukatwi kutoka malipo ya mfanyakazi bali huongezwa kwenye gharama ya mwajiri.'],
  ['PAYE taxable income', 'Mapato yanayotozwa PAYE'],
  ['Value Added Tax', 'Kodi ya Ongezeko la Thamani'],
  ['Tax Authority', 'Mamlaka ya Kodi'],
  ['Annual Band (XOF)', 'Bendi ya Mwaka (XOF)'],
  ['Over 13,500,000', 'Zaidi ya 13,500,000'],
  ['5.6% of gross (tax-deductible)', '5.6% ya ghafi (inapunguzwa kwenye kodi)'],
  ['9.4% of gross', '9.4% ya ghafi'],
  ['Generated ${dateStr}', 'Imetengenezwa ${dateStr}'],
  ["Generated ' + dateStr + '", "Imetengenezwa ' + dateStr + '"],
  ['DGID annual estimate', 'Makadirio ya mwaka ya DGID'],
  ['Annual Halisi', 'Halisi ya Mwaka'],
  ['Monthly Halisi', 'Halisi ya Mwezi'],
  ['Annual DGID', 'DGID ya Mwaka'],
  ['Annual Income &amp; Makato', 'Mapato ya Mwaka na Makato'],
  ['Monthly Income &amp; Makato', 'Mapato ya Mwezi na Makato'],
  ['Annual Muhtasari wa Mshahara Halisi', 'Muhtasari wa Mwaka wa Mshahara Halisi'],
  ['Monthly Muhtasari wa Mshahara Halisi', 'Muhtasari wa Mwezi wa Mshahara Halisi'],
  ['CSS employee contribution (5.6%, tax-deductible)', 'Mchango wa CSS wa mfanyakazi (5.6%, unapunguzwa kwenye kodi)'],
  ['Tax Code', 'Kanuni ya Kodi'],
  ['Monthly IRPP (PAYE)', 'IRPP ya Mwezi (PAYE)'],
  ['Monthly IRPP:', 'IRPP ya Mwezi:'],
  ['Annual DGID:', 'DGID ya Mwaka:'],
  ['Article 117 requires salary-tax withholdings for a given month to be paid within the first fifteen days of the following month, with Article 118 covering the bordereau.', 'Kifungu cha 117 kinahitaji ukataji wa kodi ya mishahara wa mwezi husika kulipwa ndani ya siku kumi na tano za kwanza za mwezi unaofuata, huku Kifungu cha 118 kikisimamia bordereau husika.'],
  ['This page currently shows employer cost with a 9.4% baseline employer CSS model rather than a universal Senegal payroll rate.', 'Ukurasa huu kwa sasa unaonyesha gharama ya mwajiri kwa kutumia modeli ya msingi ya CSS ya mwajiri ya 9.4% badala ya kiwango cha jumla cha mishahara cha Senegal.'],
  ['IRPP must be filed and remitted to DGI by the 15th of the following month. Loi de Finances 2024/25 confirms current rates.', 'IRPP lazima iwasilishwe na kulipwa kwa DGI ifikapo tarehe 15 ya mwezi unaofuata. Loi de Finances 2024/25 inathibitisha viwango vya sasa.'],
  ['CNPS employee contribution (${pct(R.socialRate)})', 'Mchango wa CNPS wa mfanyakazi (${pct(R.socialRate)})'],
  ['Progressive IRPP on employment income. Nine monthly bands 0%–35%. CNSS contribution unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi. Administered by DGI Niger.', 'IRPP ya hatua kwenye mapato ya ajira. Mabanda tisa ya kila mwezi kutoka 0% hadi 35%. Mchango wa CNSS unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi. Inasimamiwa na DGI Niger.'],
  ['gross minus ', 'ghafi ukiondoa '],
  ['Employee Contribution', 'Mchango wa Mfanyakazi'],
  ['Employer Contribution', 'Mchango wa Mwajiri'],
  ['employee contribution', 'mchango wa mfanyakazi'],
  ['employer contribution', 'mchango wa mwajiri'],
  ['Pension Fund employee contribution', 'Mchango wa mfanyakazi wa mfuko wa pensheni'],
  ['fully deductible from gross before DGI is applied.', 'hupunguzwa kikamilifu kutoka ghafi kabla ya DGI kutumika.'],
  ['Paid to CNPS via employer.', 'Hulipwa kwa CNPS kupitia mwajiri.'],
  ['No upper cap.', 'Hakuna kikomo cha juu.'],
  ['What changed?', 'Nini kimebadilika?'],
  ['What changed and who is affected most.', 'Nini kimebadilika na nani ameathirika zaidi.'],
  ['Total CNPS contribution: 12% (2.5% ya mfanyakazi + 9.5% employer). Employee contribution is unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi before DGI calculation. Hulipwa kwa CNPS kupitia mwajiri.', 'Jumla ya mchango wa CNPS ni 12% (2.5% ya mfanyakazi + 9.5% ya mwajiri). Mchango wa mfanyakazi unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi kabla ya hesabu ya DGI. Hulipwa kwa CNPS kupitia mwajiri.'],
  ['Total 12% of gross (employee 2.5% + employer 9.5%). Employee contribution is fully deductible from DGI taxable income. Hakuna kikomo cha juu.', 'Jumla ni 12% ya ghafi (2.5% ya mfanyakazi + 9.5% ya mwajiri). Mchango wa mfanyakazi hupunguzwa kikamilifu kutoka mapato ya DGI yanayotozwa kodi. Hakuna kikomo cha juu.'],
  ['This calculator applies the standard unafuu wa familia published in Mali\'s tax code: 10% for married employees with no children, plus 2.5% per dependent child up to 10. Additional relief for a major invalid child is not included in this base estimate.', 'Kikokotoo hiki kinatumia unafuu wa kawaida wa familia uliochapishwa katika kanuni ya kodi ya Mali: 10% kwa wafanyakazi waliooa au kuolewa wasio na watoto, pamoja na 2.5% kwa kila mtoto mtegemezi hadi 10. Unafuu wa ziada kwa mtoto mkubwa mwenye ulemavu haujajumuishwa katika makadirio haya ya msingi.'],
  ['INPS employee: 3.6% of gross (deductible before ITS). Employer contributions vary. Currency: XOF (WAEMU CFA franc), fixed to EUR at 655.957.', 'INPS ya mfanyakazi: 3.6% ya ghafi (inapunguzwa kabla ya ITS). Michango ya mwajiri hutofautiana. Sarafu ni XOF (faranga ya CFA ya WAEMU), iliyofungwa kwa EUR kwa kiwango cha 655.957.'],
  ['<option value="2">Myself + 1 dependant &mdash; R728/mwezi</option>', '<option value="2">Mimi + mtegemezi 1 &mdash; R728/mwezi</option>'],
  ['<option value="3">Myself + 2 dependants &mdash; R974/mwezi</option>', '<option value="3">Mimi + wategemezi 2 &mdash; R974/mwezi</option>'],
  ['<option value="4">Myself + 3 dependants &mdash; R1,220/mwezi</option>', '<option value="4">Mimi + wategemezi 3 &mdash; R1,220/mwezi</option>'],
  ['<option value="5">Myself + 4 dependants &mdash; R1,466/mwezi</option>', '<option value="5">Mimi + wategemezi 4 &mdash; R1,466/mwezi</option>'],
  ['R364/mwezi for main member &amp; first dependant, R246/mwezi each additional. Applied directly as a tax credit against PAYE.', 'R364/mwezi kwa mwanachama mkuu na mtegemezi wa kwanza, kisha R246/mwezi kwa kila mtegemezi wa ziada. Hutumika moja kwa moja kama mkopo wa kodi dhidi ya PAYE.'],
  ['South African mshahara halisi depends on SARS brackets, rebates, UIF, retirement contributions, and medical tax credits. Using only the headline bracket usually overstates what you owe.', 'Mshahara halisi wa Afrika Kusini hutegemea mabanda ya SARS, punguzo, UIF, michango ya kustaafu, na mikopo ya kodi ya matibabu. Kutumia tu bendi kuu ya juu mara nyingi hufanya kodi yako ionekane kubwa kuliko ilivyo.'],
  ['Gross + NAPSA ${fmt(empNapsa)}/mwaka.', 'Ghafi + NAPSA ${fmt(empNapsa)}/mwaka.'],
  ['My Mozambique PAYE', 'Muhtasari wa PAYE ya Mozambique'],
  ['✓ Copied!', '✓ Imenakiliwa!'],
  ['Gross + employer social charges', 'Ghafi + michango ya kijamii ya mwajiri'],
  ['PAYE / Gross', 'PAYE / Ghafi'],
  ['Mapato ya Mwezi Yanayotozwa Kodi (annualised for bands)', 'Mapato ya Mwezi Yanayotozwa Kodi (yamegeuzwa kuwa ya mwaka kwa mabanda)'],
  ['>Gross</div>', '>Ghafi</div>'],
  ['<span>Tax</span>', '<span>Kodi</span>'],
  ["Salary${s?'/mwaka':'/mwezi'}", "Mshahara${s?'/mwaka':'/mwezi'}"],
  ['Who administers income tax in Chad?', 'Ni nani anayesimamia kodi ya mapato nchini Chad?'],
  ['IRPP income tax', 'Kodi ya mapato ya IRPP'],
  ['Flat 30% (secondary employment)', '30% ya moja kwa moja (ajira ya pili)'],
];

const globalRegex = [
  [
    /<p([^>]*)>Kikokotoo[\s\S]*?kikokotoo cha kina cha Kiingereza<\/a>[\s\S]*?<\/p>/g,
    '<p$1>Kikokotoo hiki sasa kinatoa hesabu za kina, grafu, na maelezo ya hatua kwa hatua kwa Kiswahili.</p>',
  ],
  [/href="\/[a-z-]+\/[a-z]{2}-vat\/?"/g, 'href="/sw/zana/kikokotoo-vat/"'],
  [/<script type="application\/ld\+json">\{"@context":"https:\/\/schema\.org","@type":"FAQPage","mainEntity":\[\{"@type":"Question","name":"What are the Comoros[\s\S]*?<\/script>/g, ''],
  [/<script type="application\/ld\+json">\{"@context":"https:\/\/schema\.org","@type":"FAQPage","mainEntity":\[\{"@type":"Question","name":"What are the Djibouti[\s\S]*?<\/script>/g, ''],
  [/<script type="application\/ld\+json">\s*\{"@context":"https:\/\/schema\.org","@type":"FAQPage","mainEntity":\[\{"@type":"Question","name":"What are the Djibouti[\s\S]*?<\/script>/g, ''],
  [/<script type="application\/ld\+json">\{"@context":"https:\/\/schema\.org","@type":"FAQPage","mainEntity":\[\{"@type":"Question","name":"What are the Eritrea[\s\S]*?<\/script>/g, ''],
  [/Rate \$\{\(b\.rate\*100\)\}% on /g, 'Kiwango ${((b.rate*100))}% kwa '],
  [/Rate \$\{\(b\.rate\*100\)\.toFixed\(0\)\}% on /g, 'Kiwango ${((b.rate*100).toFixed(0))}% kwa '],
  [/before PAYE is calculated\./g, 'kabla ya PAYE kuhesabiwa.'],
  [/before PAYE calculation/g, 'kabla ya hesabu ya PAYE'],
  [/before income tax is calculated\./g, 'kabla ya kodi ya mapato kuhesabiwa.'],
  [/before income tax calculation\./g, 'kabla ya hesabu ya kodi ya mapato.'],
  [/before DGTF income tax is calculated\./g, 'kabla ya kodi ya mapato ya DGTF kuhesabiwa.'],
  [/Informational only\. Si ushauri rasmi wa kodi\. Verify with /g, 'Kwa taarifa tu. Si ushauri rasmi wa kodi. Thibitisha na '],
  [/This calculator uses the standard SPF-covered employment case published by SRC and SPF\./g, 'Kikokotoo hiki kinatumia hali ya kawaida ya ajira inayofunikwa na SPF iliyochapishwa na SRC na SPF.'],
  [/Yes — the employee's mandatory 6% INSS contribution is fully deductible from gross pay before calculating income tax\. This reduces your taxable income and therefore your DGTF tax\. The employer's matching 6% contribution is a separate employer cost\./g, 'Ndiyo — mchango wa lazima wa INSS wa mfanyakazi wa 6% hupunguzwa kikamilifu kutoka mshahara ghafi kabla ya kukokotoa kodi ya mapato. Hii hupunguza mapato yako yanayotozwa kodi na hivyo kodi yako ya DGTF. Mchango wa mwajiri wa 6% unaolingana ni gharama tofauti ya mwajiri.'],
  [/This calculator applies annual bands to your monthly salary \(multiplied by 12\), then divides the result by 12 to show accurate monthly PAYE\. This ensures consistency with DGTF annual assessment methodology\./g, 'Kikokotoo hiki hutumia mabanda ya mwaka kwenye mshahara wako wa mwezi (ukizidishwa kwa 12), kisha hugawanya matokeo kwa 12 ili kuonyesha PAYE sahihi ya mwezi. Hii huhakikisha ulinganifu na mbinu ya tathmini ya mwaka ya DGTF.'],
  [/This page currently uses a six-band annual DGID schedule: the first XOF 630,000 of taxable income is msamaha, followed by 20%, 30%, 35%, 37%, and 40% bands\. It should be read as the page's standard salary estimate unless checked against employer-specific payroll rules and year-end regularisation mechanics\./g, 'Ukurasa huu kwa sasa hutumia ratiba ya mwaka ya DGID ya mabanda sita: XOF 630,000 za kwanza za mapato yanayotozwa kodi ni msamaha, zikifuatiwa na mabanda ya 20%, 30%, 35%, 37%, na 40%. Unapaswa kuusoma kama makadirio ya kawaida ya mshahara wa ukurasa huu isipokuwa uthibitishwe dhidi ya sheria maalum za mishahara za mwajiri na taratibu za kusawazisha mwisho wa mwaka.'],
  [/This page annualises gross salary, deducts the employee CSS contribution when toggled on, applies the page's six-band DGID schedule, and returns annual mshahara halisi\. It is a standard salary estimate rather than a full employer-by-employer payroll compliance engine\./g, 'Ukurasa huu hugeuza mshahara ghafi kuwa wa mwaka, hukata mchango wa CSS wa mfanyakazi unapowashwa, hutumia ratiba ya DGID ya mabanda sita ya ukurasa huu, na kurudisha mshahara halisi wa mwaka. Ni makadirio ya kawaida ya mshahara badala ya mfumo kamili wa ulinganifu wa mishahara wa mwajiri kwa mwajiri.'],
  [/Togo's salary tax is administered by OTR \(Office Togolais des Recettes\)\. For employment income, OTR applies the annual salary barème to net taxable pay after deductible employee social contributions, a 28% professional deduction on the first XOF 10,000,000, and family relief\./g, 'Kodi ya mshahara ya Togo inasimamiwa na OTR (Office Togolais des Recettes). Kwa mapato ya ajira, OTR hutumia barème ya mwaka ya mshahara kwenye malipo halisi yanayotozwa kodi baada ya michango ya kijamii ya mfanyakazi inayopunguzwa, punguzo la kitaaluma la 28% kwenye XOF 10,000,000 za kwanza, na unafuu wa familia.'],
  [/What is the salary in the calculator equivalent to in monthly terms\?/g, 'Mshahara kwenye kikokotoo ni sawa na kiasi gani kwa mwezi?'],
  [/NOSI capped at EGP 14,500\/month insurable salary \(2025\)\. Both are deducted from gross; NOSI is also tax-unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi\./g, 'NOSI ina kikomo cha mshahara unaoweza kuchangiwa cha EGP 14,500 kwa mwezi (2025). Zote mbili hukatwa kutoka ghafi; NOSI pia inakubaliwa kama punguzo kutoka mapato yanayotozwa kodi.'],
  [/Employee social security \(4\.5%\) is fully unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi before IRPF tax\./g, 'Hifadhi ya jamii ya mfanyakazi (4.5%) inakubaliwa kikamilifu kama punguzo kutoka mapato yanayotozwa kodi kabla ya kodi ya IRPF.'],
  [/Progressive PAYE on employment income\. Six monthly brackets \(0%–35%\)\./g, 'PAYE ya hatua kwa mapato ya ajira. Mabanda sita ya kila mwezi (0%–35%).'],
  [/Social security employee contribution \(3%\) is fully unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi before income tax is calculated\./g, 'Mchango wa hifadhi ya jamii wa mfanyakazi (3%) unakubaliwa kikamilifu kama punguzo kutoka mapato yanayotozwa kodi kabla ya kodi ya mapato kukokotolewa.'],
  [/5% employee on covered salary/g, '5% ya mfanyakazi kwenye mshahara unaostahili'],
  [/CNSS contributions are calculated on salary subject to cotisation/g, 'Michango ya CNSS hukokotolewa juu ya mshahara unaostahili kuchangiwa'],
  [/nitachambua your LRA PAYE position for Lesotho\./g, 'nitachambua hali yako ya PAYE ya LRA kwa Lesotho.'],
  [/30% on amount above M74,040/g, '30% kwa kiasi kinachozidi M74,040'],
  [/Calculated annually on gross salary\. Tax credit: M12,240\/yr applied after tax calculation\. No mandatory pension contributions\./g, 'Hukokotolewa kwa mwaka kwa mshahara ghafi. Mkopo wa kodi wa M12,240 kwa mwaka hutumika baada ya hesabu ya kodi. Hakuna michango ya lazima ya pensheni.'],
  [/Minimum IRSA when tax is due: MGA 3,000\/month\. CNaPS: 1% employee \+ 13% employer on salary up to MGA 2,101,440\/month in the standard general regime\./g, 'Kiwango cha chini cha IRSA wakati kodi inatakiwa: MGA 3,000 kwa mwezi. CNaPS: 1% ya mfanyakazi + 13% ya mwajiri kwenye mshahara hadi MGA 2,101,440 kwa mwezi katika mpango wa kawaida wa jumla.'],
  [/nitachambua your MRA PAYE position and give specific tips for Malawi\./g, 'nitachambua hali yako ya PAYE ya MRA na kutoa vidokezo maalum kwa Malawi.'],
  [/CNSS contribution is capped at MAD 6,000\/month \(MAD 72,000\/year\) and is tax-deductible from DGI taxable income\./g, 'Mchango wa CNSS una kikomo cha MAD 6,000 kwa mwezi (MAD 72,000 kwa mwaka) na unapunguzwa kwenye mapato yanayotozwa kodi ya DGI.'],
  [/Applied annually to taxable income after CNSS deduction \(capped MAD 72,000\/year\)\./g, 'Hutumika kwa mwaka kwa mapato yanayotozwa kodi baada ya punguzo la CNSS (kikomo cha MAD 72,000 kwa mwaka).'],
  [/INSS: 3% employee \+ 4% employer\. Employee contribution is unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi\./g, 'INSS: 3% ya mfanyakazi + 4% ya mwajiri. Mchango wa mfanyakazi unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi.'],
  [/This calculator shows SSC separately from PAYE\./g, 'Kikokotoo hiki kinaonyesha SSC kando na PAYE.'],
  [/SSC is shown separately at 0\.9% of monthly wages, capped at N\$99\/month each for employee and employer\./g, 'SSC inaonyeshwa kando kwa 0.9% ya mshahara wa mwezi, ikiwa na kikomo cha N$99 kwa mwezi kwa mfanyakazi na mwajiri kila mmoja.'],
  [/CNSS base case or detached civil servant/g, 'Mfumo wa kawaida wa CNSS au mtumishi wa umma aliyepangiwa'],
  [/Salary-worker CNSS uses a 5\.25% employee retirement deduction and standard employer social charges of about 16\.9%, both within the official XOF 6,000,000 annual ceiling\. Detached civil servants use a special employer-only 10\.15% case in the CNSS employer guide\. No SDL or WCF in Niger\./g, 'CNSS ya mfanyakazi wa mishahara hutumia punguzo la 5.25% la pensheni ya mfanyakazi na michango ya kawaida ya mwajiri ya takriban 16.9%, yote ndani ya kikomo rasmi cha mwaka cha XOF 6,000,000. Watumishi wa umma waliopangiwa hutumia hali maalum ya 10.15% ya mwajiri pekee katika mwongozo wa waajiri wa CNSS. Hakuna SDL wala WCF nchini Niger.'],
  [/(>)([^<]+?) VAT Calculator(<)/g, '$1Kikokotoo cha VAT cha $2$3'],
  [/Section ([1-5]) (?:—|-) /g, 'Sehemu ya $1 — '],
  [/PAYE Computation/g, 'Hesabu ya PAYE'],
  [/Income Tax Computation/g, 'Hesabu ya Kodi ya Mapato'],
  [/OTR Tax Computation/g, 'Hesabu ya Kodi ya OTR'],
  [/DGI Computation/g, 'Hesabu ya DGI'],
  [/IUTS Computation/g, 'Hesabu ya IUTS'],
  [/IRPP Computation/g, 'Hesabu ya IRPP'],
  [/Tax Computation/g, 'Hesabu ya Kodi'],
  [/Section ([1-5]) \\u2014 /g, 'Sehemu ya $1 \\u2014 '],
  [/([0-9.]+)% on excess/g, '$1% kwa kinachozidi'],
  [/([0-9.]+)% on amount above ([A-Za-z0-9$.]+)/g, '$1% kwa kiasi kinachozidi $2'],
  [/\/month(?=(?:[`'"\s<).,:]|$))/g, '/mwezi'],
  [/\/year(?=(?:[`'"\s<).,:]|$))/g, '/mwaka'],
  [/\/mo(?=(?:[`'"\s<).,:]|$))/g, '/mwezi'],
  [/\/yr(?=(?:[`'"\s<).,:]|$))/g, '/mwaka'],
  [/\{ label: 'Gross', value:/g, "{ label: 'Ghafi', value:"],
  [/\{ label: 'Tax', value:/g, "{ label: 'Kodi', value:"],
  [/Salary\$\{s\?'\/yr':'\/mo'\}/g, "Mshahara${s?'/mwaka':'/mwezi'}"],
  [/Kwa taarifa tu\. Si ushauri rasmi wa kodi\. Thibitisha na (.+?) or a qualified [^.]+ tax advisor\./g, 'Kwa taarifa tu. Si ushauri rasmi wa kodi. Thibitisha na $1 au mshauri wa kodi aliyesajiliwa.'],
  [/In the page's current model, the first XOF 630,000 of annual taxable income after the employee CSS deduction is taxed at 0%\./g, 'Katika modeli ya sasa ya ukurasa huu, XOF 630,000 za kwanza za mapato ya mwaka yanayotozwa kodi baada ya punguzo la CSS ya mfanyakazi hutozwa kwa 0%.'],
  [/<h2 class="ng-guide-title">([^<]+?) Kodi ya PAYE Guide ([0-9/]+)<\/h2>/g, '<h2 class="ng-guide-title">Mwongozo wa Kodi ya PAYE ya $1 $2</h2>'],
  [/<h2 class="ng-guide-title">([^<]+?) IRPP Income Tax Guide ([0-9/]+)<\/h2>/g, '<h2 class="ng-guide-title">Mwongozo wa Kodi ya Mapato ya IRPP ya $1 $2</h2>'],
];

const ghanaPath = path.join(ROOT, 'sw', 'ghana', 'kikokotoo-kodi-mshahara', 'index.html');
const southAfricaPath = path.join(ROOT, 'sw', 'south-africa', 'kikokotoo-kodi-mshahara', 'index.html');
const nigeriaPath = path.join(ROOT, 'sw', 'nigeria', 'kikokotoo-kodi-mshahara', 'index.html');
const egyptPath = path.join(ROOT, 'sw', 'egypt', 'kikokotoo-kodi-mshahara', 'index.html');
const ethiopiaPath = path.join(ROOT, 'sw', 'ethiopia', 'kikokotoo-kodi-mshahara', 'index.html');
const eritreaPath = path.join(ROOT, 'sw', 'eritrea', 'kikokotoo-kodi-mshahara', 'index.html');
const djiboutiPath = path.join(ROOT, 'sw', 'djibouti', 'kikokotoo-kodi-mshahara', 'index.html');
const angolaPath = path.join(ROOT, 'sw', 'angola', 'kikokotoo-kodi-mshahara', 'index.html');
const eswatiniPath = path.join(ROOT, 'sw', 'eswatini', 'kikokotoo-kodi-mshahara', 'index.html');
const malawiPath = path.join(ROOT, 'sw', 'malawi', 'kikokotoo-kodi-mshahara', 'index.html');
const madagascarPath = path.join(ROOT, 'sw', 'madagascar', 'kikokotoo-kodi-mshahara', 'index.html');
const mauritiusPath = path.join(ROOT, 'sw', 'mauritius', 'kikokotoo-kodi-mshahara', 'index.html');
const seychellesPath = path.join(ROOT, 'sw', 'seychelles', 'kikokotoo-kodi-mshahara', 'index.html');
const zambiaPath = path.join(ROOT, 'sw', 'zambia', 'kikokotoo-kodi-mshahara', 'index.html');
const beninPath = path.join(ROOT, 'sw', 'benin', 'kikokotoo-kodi-mshahara', 'index.html');
const burkinaPath = path.join(ROOT, 'sw', 'burkina-faso', 'kikokotoo-kodi-mshahara', 'index.html');
const cameroonPath = path.join(ROOT, 'sw', 'cameroon', 'kikokotoo-kodi-mshahara', 'index.html');
const carPath = path.join(ROOT, 'sw', 'central-african-republic', 'kikokotoo-kodi-mshahara', 'index.html');
const chadPath = path.join(ROOT, 'sw', 'chad', 'kikokotoo-kodi-mshahara', 'index.html');
const coteDivoirePath = path.join(ROOT, 'sw', 'cote-divoire', 'kikokotoo-kodi-mshahara', 'index.html');
const equatorialGuineaPath = path.join(ROOT, 'sw', 'equatorial-guinea', 'kikokotoo-kodi-mshahara', 'index.html');
const gabonPath = path.join(ROOT, 'sw', 'gabon', 'kikokotoo-kodi-mshahara', 'index.html');
const guineaPath = path.join(ROOT, 'sw', 'guinea', 'kikokotoo-kodi-mshahara', 'index.html');
const lesothoPath = path.join(ROOT, 'sw', 'lesotho', 'kikokotoo-kodi-mshahara', 'index.html');
const maliPath = path.join(ROOT, 'sw', 'mali', 'kikokotoo-kodi-mshahara', 'index.html');
const nigerPath = path.join(ROOT, 'sw', 'niger', 'kikokotoo-kodi-mshahara', 'index.html');
const saoTomePath = path.join(ROOT, 'sw', 'sao-tome', 'kikokotoo-kodi-mshahara', 'index.html');
const senegalPath = path.join(ROOT, 'sw', 'senegal', 'kikokotoo-kodi-mshahara', 'index.html');
const togoPath = path.join(ROOT, 'sw', 'togo', 'kikokotoo-kodi-mshahara', 'index.html');
const zimbabwePath = path.join(ROOT, 'sw', 'zimbabwe', 'kikokotoo-kodi-mshahara', 'index.html');

const ghanaExact = [
  ['<meta name="twitter:title" content="Ghana Kikokotoo cha PAYE - GRA Tax Rates 2026">', '<meta name="twitter:title" content="Ghana Kikokotoo cha PAYE - Viwango vya Kodi vya GRA 2026">'],
  ['SSNIT 5.5% applies to basic salary only, not allowances.', 'SSNIT 5.5% hutumika kwa mshahara wa msingi tu, si posho.'],
  ['Gross Income', 'Mapato Ghafi'],
  ['SSNIT Contributions', 'Michango ya SSNIT'],
  ['Not selected', 'Haijachaguliwa'],
  ['Child Relief', 'Unafuu wa Watoto'],
  ['Old Age Relief (60+)', 'Unafuu wa Uzee (60+)'],
  ['Income Tax', 'Kodi ya Mapato'],
  ['Summary', 'Muhtasari'],
  ['Flat 5% portion (first 15% of basic = ${fmt(threshold)})', 'Sehemu ya 5% ya moja kwa moja (15% za kwanza za msingi = ${fmt(threshold)})'],
  ['Excess at ${(marginalRate * 100).toFixed(1)}% marginal rate', 'Ziada kwa kiwango cha ukingo cha ${(marginalRate * 100).toFixed(1)}%'],
  ['Total Bonus Tax', 'Jumla ya Kodi ya Bonasi'],
  ['Net Bonus', 'Bonasi Halisi'],
  ["title: 'Ghana Kodi ya PAYE Report'", "title: 'Ripoti ya PAYE Ghana'"],
  ["subtitle: 'GRA 2026 Calculation'", "subtitle: 'Hesabu ya GRA 2026'"],
  ["{ label: 'Monthly Halisi', value: fmt(R.netMonthly), highlight: true }", "{ label: 'Halisi ya Mwezi', value: fmt(R.netMonthly), highlight: true }"],
  ["{ label: 'Annual Gross', value: fmt(R.gross) }", "{ label: 'Ghafi ya Mwaka', value: fmt(R.gross) }"],
  ["{ label: 'Employee Gross', value: fmt(R.gross / d) }", "{ label: 'Ghafi ya Mfanyakazi', value: fmt(R.gross / d) }"],
  ["{ label: 'Total Cost to Company', value: fmt(R.totalEmployerCost / d), type: 'total' }", "{ label: 'Jumla ya Gharama kwa Kampuni', value: fmt(R.totalEmployerCost / d), type: 'total' }"],
  ["$('aiBtn').disabled = true; $('aiBtn').textContent = 'Analysing...';", "$('aiBtn').disabled = true; $('aiBtn').textContent = 'Inachambua...';"],
  ["thinking.textContent='Inafikiri...';", "thinking.textContent='Inafikiri...';"],
  ["thinking.textContent=data.text||'Hakuna jibu.';", "thinking.textContent=data.text||'Hakuna jibu.';"],
  ["thinking.textContent='Haiwezi kujibu sasa hivi.';", "thinking.textContent='Haiwezi kujibu sasa hivi.';"],
  ["$('modeNet').addEventListener('click', () => { calcMode = 'net'; $('modeNet').classList.add('on'); $('modeGross').classList.remove('on'); $('salaryLabel').textContent = 'Desired Annual Net Pay'; });", "$('modeNet').addEventListener('click', () => { calcMode = 'net'; $('modeNet').classList.add('on'); $('modeGross').classList.remove('on'); $('salaryLabel').textContent = 'Halisi ya Mwaka Inayolengwa'; });"],
  ["if (p.get('m') === 'net') { calcMode = 'net'; $('modeNet').classList.add('on'); $('modeGross').classList.remove('on'); $('salaryLabel').textContent = 'Desired Annual Net Pay'; }", "if (p.get('m') === 'net') { calcMode = 'net'; $('modeNet').classList.add('on'); $('modeGross').classList.remove('on'); $('salaryLabel').textContent = 'Halisi ya Mwaka Inayolengwa'; }"],
  ["{ label: 'Gross', value: fmt(R.gross) + '/yr' },", "{ label: 'Ghafi', value: fmt(R.gross) + '/mwaka' },"],
  ["{ label: 'Tax', value: fmt(R.tax) + '/yr' },", "{ label: 'Kodi', value: fmt(R.tax) + '/mwaka' },"],
  ["title: 'Ghana PAYE - AfroTools',", "title: 'PAYE Ghana - AfroTools',"],
  ["text: `Gross ${fmt(R.gross)}/yr \\u2192 Halisi ${fmt(R.netMonthly)}/mo (${pct(R.effectiveRate)} rate)`,", "text: `Ghafi ${fmt(R.gross)}/mwaka \\u2192 Halisi ${fmt(R.netMonthly)}/mwezi (kiwango ${pct(R.effectiveRate)})`,"],
  ["$('aiStatus').textContent = `Ghafi: ${fmt(R.gross)}/yr \\u00B7 Halisi: ${fmt(R.netMonthly)}/mo \\u00B7 Kiwango: ${pct(R.effectiveRate)}`;", "$('aiStatus').textContent = `Ghafi: ${fmt(R.gross)}/mwaka \\u00B7 Halisi: ${fmt(R.netMonthly)}/mwezi \\u00B7 Kiwango: ${pct(R.effectiveRate)}`;"],
  ["Tier III directly reduces your chargeable income - one of Ghana's best legal tax reduction tools. Cap: 16.5% of basic.", 'Tier III hupunguza moja kwa moja mapato yako yanayotozwa kodi - mojawapo ya njia bora za kisheria za Ghana za kupunguza kodi. Kikomo: 16.5% ya mshahara wa msingi.'],
];

const ghanaRegex = [
  [
    /\$\('resGross'\)\.textContent = `Gross \$\{period\}: \$\{fmt\(R\.gross \/ d\)\}`;/g,
    "$('resGross').textContent = period === 'monthly' ? `Ghafi kwa Mwezi: ${fmt(R.gross / d)}` : `Ghafi kwa Mwaka: ${fmt(R.gross / d)}`;",
  ],
  [
    /\$\('employerStrip'\)\.innerHTML = `<strong>Total Gharama ya Mwajiri: \$\{fmt\(R\.totalEmployerCost \/ d\)\}\/\$\{period === 'monthly' \? 'mo' : 'yr'\}<\/strong><br>Gross salary \+ employer SSNIT \$\{fmt\(R\.employerSSNIT \/ d\)\}\/\$\{period === 'monthly' \? 'mo' : 'yr'\} \(13% of basic, capped GHS 61k\)\.`;/g,
    "$('employerStrip').innerHTML = `<strong>Jumla ya Gharama ya Mwajiri: ${fmt(R.totalEmployerCost / d)}/${period === 'monthly' ? 'mwezi' : 'mwaka'}</strong><br>Mshahara ghafi + SSNIT ya mwajiri ${fmt(R.employerSSNIT / d)}/${period === 'monthly' ? 'mwezi' : 'mwaka'} (13% ya msingi, kikomo GHS 61k).`;",
  ],
  [
    /\$\('tier3OptimizerText'\)\.innerHTML = `Contributing the maximum <strong>\$\{fmt\(maxTier3\)\}\/yr<\/strong> to Tier III would save you <strong>\$\{fmt\(savings\)\}\/yr<\/strong> in PAYE tax \(\$\{fmt\(savings \/ 12\)\}\/mo\)\. Your current Tier III: \$\{fmt\(currentTier3\)\}\/yr\.`;/g,
    "$('tier3OptimizerText').innerHTML = `Ukichangia kiwango cha juu cha <strong>${fmt(maxTier3)}/mwaka</strong> kwenye Tier III, utaokoa <strong>${fmt(savings)}/mwaka</strong> ya kodi ya PAYE (${fmt(savings / 12)}/mwezi). Tier III yako ya sasa ni ${fmt(currentTier3)}/mwaka.`;",
  ],
  [
    /\{ title: 'Income & Makato \(' \+ \(period === 'monthly' \? 'Monthly' : 'Annual'\) \+ '\)', rows \}/g,
    "{ title: 'Mapato na Makato (' + (period === 'monthly' ? 'Kwa Mwezi' : 'Kwa Mwaka') + ')', rows }",
  ],
];

const southAfricaExact = [
  ['href="/south-africa/za-paye"', 'href="/sw/south-africa/kikokotoo-kodi-mshahara/"'],
  ['href="/tools/salary-compare/"', 'href="/sw/zana/kilinganisha-mishahara/"'],
  ['href="/tools/retirement-planner/"', 'href="/sw/zana/mpango-wa-kustaafu-mapema/"'],
  ['Open South Africa Kikokotoo cha PAYE', 'Fungua Kikokotoo cha PAYE cha Afrika Kusini'],
  ['Model SARS pay, credits, and deductions accurately', 'Onyesha kwa usahihi malipo ya SARS, mikopo ya kodi, na makato'],
  ['Calculate PAYE Afrika Kusini and mshahara halisi', 'Kokotoa PAYE ya Afrika Kusini na mshahara halisi'],
  ['Estimate SARS PAYE, UIF, retirement deductions, and medical credits in one place.', 'Kadiria PAYE ya SARS, UIF, makato ya kustaafu, na mikopo ya matibabu mahali pamoja.'],
  ['South Africa Tax Brackets 2025/26', 'Mabanda ya Kodi ya Afrika Kusini 2025/26'],
  ['Salary After Tax in South Africa', 'Mshahara Baada ya Kodi Afrika Kusini'],
  ['Use salary examples to benchmark real halisi outcomes.', 'Tumia mifano ya mishahara kulinganisha matokeo halisi ya mshahara halisi.'],
  ['Salary Compare', 'Ulinganisho wa Mishahara'],
  ['Compare offers after UIF, rebates, and deductions.', 'Linganisha ofa baada ya UIF, punguzo, na makato.'],
  ['Because SARS taxes income progressively and then applies rebates and credits that change the kiwango halisi.', 'Kwa sababu SARS hutoza mapato kwa hatua kisha hutumia punguzo na mikopo inayobadilisha kiwango halisi.'],
  ['See how retirement contributions affect tax and planning.', 'Angalia jinsi michango ya kustaafu inavyoathiri kodi na mipango yako.'],
  ['Max employee UIF/mwezi', 'Kiwango cha juu cha UIF ya mfanyakazi/mwezi'],
  ['<p style="font-size:0.8rem;color:#64748b;margin-top:8px;">Tazama pia: <a href="/south-africa/za-vat" style="color:#0062CC;font-weight:600;">South Africa VAT Calculator</a> &middot; <a href="/blog/south-africa-tax-brackets-2025-26/" style="color:#0062CC;font-weight:600;">SA Tax Brackets Guide -></a> &middot; <a href="/blog/salary-after-tax-south-africa-2026/" style="color:#0062CC;font-weight:600;">Salary After Tax Guide -></a></p>', '<p style="font-size:0.8rem;color:#64748b;margin-top:8px;">Tazama pia: <a href="/south-africa/za-vat" style="color:#0062CC;font-weight:600;">Kikokotoo cha VAT cha Afrika Kusini</a> &middot; <a href="/blog/south-africa-tax-brackets-2025-26/" style="color:#0062CC;font-weight:600;">Mwongozo wa Mabanda ya Kodi ya SA -></a> &middot; <a href="/blog/salary-after-tax-south-africa-2026/" style="color:#0062CC;font-weight:600;">Mwongozo wa Mshahara Baada ya Kodi -></a></p>'],
  ['<label class="f-label-text" for="ageGroup">Age Group</label>', '<label class="f-label-text" for="ageGroup">Kundi la Umri</label>'],
  ['<option value="under65">Under 65 &mdash; Primary rebate R17,235</option>', '<option value="under65">Chini ya miaka 65 &mdash; punguzo la msingi R17,235</option>'],
  ['<div><div class="tog-label">UIF (employee)</div><div class="tog-rate">1% of gross, capped</div></div>', '<div><div class="tog-label">UIF ya mfanyakazi</div><div class="tog-rate">1% ya ghafi, yenye kikomo</div></div>'],
  ['<option value="1">Myself only &mdash; R364/month credit</option>', '<option value="1">Mimi pekee &mdash; mkopo wa R364/mwezi</option>'],
  ["const ageLabel = { under65: 'under 65', '65to74': '65-74', '75plus': '75+' }[R.ageGroup];", "const ageLabel = { under65: 'chini ya 65', '65to74': '65-74', '75plus': '75+' }[R.ageGroup];"],
  ["{ label: 'Age Group', value: ageLabel },", "{ label: 'Kundi la Umri', value: ageLabel },"],
  ['- Age group: ${ageLabel}', '- Kundi la umri: ${ageLabel}'],
  ['Desired Annual Halisi', 'Halisi ya Mwaka Inayolengwa'],
  ['Required Monthly Gross', 'Ghafi ya Mwezi Inayohitajika'],
  ['Enter a valid salary', 'Weka mshahara sahihi'],
  ['South Africa PAYE Cluster', 'Mkusanyiko wa PAYE Afrika Kusini'],
  ['Quick answer', 'Jibu la haraka'],
  ['Fast reference for the current SARS band structure.', 'Marejeo ya haraka ya muundo wa sasa wa mabanda ya SARS.'],
  ['Salary After Kodi in South Africa', 'Mshahara Baada ya Kodi Afrika Kusini'],
  ['Retirement Planner', 'Mpangaji wa Kustaafu'],
  ['Age band, retirement deductions, UIF status, and medical-aid membership are the biggest practical drivers.', 'Kundi la umri, makato ya kustaafu, hali ya UIF, na uanachama wa bima ya afya ndio vichocheo vikuu vya vitendo.'],
  ['aria-label="Helpful next steps"', 'aria-label="Hatua zinazofuata zenye msaada"'],
  ['aria-label="Medical aid mkopo wa kodi"', 'aria-label="Mkopo wa kodi wa bima ya afya"'],
  ['Gross Remuneration', 'Malipo Ghafi'],
  ['Kodi-Deductible Contributions', 'Michango Inayopunguzwa kwenye Kodi'],
  ['Retirement fund (pension/RA)', 'Mfuko wa kustaafu (pensheni/RA)'],
  ['Deduction cap (27.5% / R350k)', 'Kikomo cha punguzo (27.5% / R350k)'],
  ['Kodiable income', 'Mapato Yanayotozwa Kodi'],
  ['Gross tax (SARS bands)', 'Kodi Ghafi (mabanda ya SARS)'],
  ['Below tax threshold &mdash; no PAYE due.', 'Uko chini ya kizingiti cha kodi &mdash; hakuna PAYE inayodaiwa.'],
  ['UIF employee (1%, capped R17,712/mo)', 'UIF ya mfanyakazi (1%, kikomo R17,712/mwezi)'],
  ['Mapato below first band', 'Mapato yako yako chini ya bendi ya kwanza'],
  ['and above', 'na zaidi'],
  ['Total Gross Kodi', 'Jumla ya Kodi Ghafi'],
  ['Retirement', 'Kustaafu'],
  ['Kodi Paid (R)', 'Kodi Iliyolipwa (R)'],
  ['Empl UIF', 'UIF ya Mwajiri'],
  ['Empl SDL', 'SDL ya Mwajiri'],
  ['Retirement fund contribution', 'Mchango wa mfuko wa kustaafu'],
  ['PAYE Computation (SARS 2025/26)', 'Hesabu ya PAYE (SARS 2025/26)'],
  ['Net Pay Summary', 'Muhtasari wa Mshahara Halisi'],
  ['Gharama ya Mwajiris', 'Gharama ya Mwajiri'],
  ['Employee gross salary', 'Mshahara ghafi wa mfanyakazi'],
  ['South Africa PAYE', 'PAYE Afrika Kusini'],
  ["country: 'South Africa',", "country: 'Afrika Kusini',"],
  ['Kodi Summary 2025/26', 'Muhtasari wa Kodi 2025/26'],
  ['Monthly Halisi', 'Halisi ya Mwezi'],
  ['Annual Gross', 'Ghafi ya Mwaka'],
  ['Consult a registered tax practitioner.', 'Wasiliana na mshauri wa kodi aliyesajiliwa.'],
  ['My SA PAYE Breakdown', 'Muhtasari Wangu wa PAYE ya Afrika Kusini'],
  ['Analysing…', 'Inachambua...'],
  ['Click to analyse.', 'Bonyeza kupata uchambuzi.'],
  ['aria-label="Medical aid tax credit"', 'aria-label="Mkopo wa kodi wa bima ya matibabu"'],
  ["{ label: 'Gross', value: fmt(RESULT.gross) + '/yr' },", "{ label: 'Ghafi', value: fmt(RESULT.gross) + '/mwaka' },"],
  ['<summary>Why is my marginal rate not my real tax burden?</summary>', '<summary>Kwa nini kiwango changu cha ukingo si mzigo wangu halisi wa kodi?</summary>'],
  ['<summary>What inputs matter most for accuracy?</summary>', '<summary>Ni taarifa zipi zina umuhimu mkubwa zaidi kwa usahihi?</summary>'],
  ['<span class="f-hint">Affects rebates &amp; threshold</span>', '<span class="f-hint">Huathiri punguzo na kizingiti</span>'],
  ['<option value="65to74">65 to 74 &mdash; Primary + Secondary (R26,679)</option>', '<option value="65to74">Miaka 65 hadi 74 &mdash; punguzo la msingi + la pili (R26,679)</option>'],
  ['<option value="75plus">75 na zaidi &mdash; All rebates (R29,824)</option>', '<option value="75plus">Miaka 75 na zaidi &mdash; punguzo zote (R29,824)</option>'],
  ['<label class="f-label-text" for="retirementAmt">Kustaafu Fund Contribution</label>', '<label class="f-label-text" for="retirementAmt">Mchango wa Mfuko wa Kustaafu</label>'],
  ['<span class="f-hint">Annual &middot; tax-deductible</span>', '<span class="f-hint">Mwaka &middot; inapunguzwa kwenye kodi</span>'],
  ['Pension, provident &amp; RA contributions deductible up to 27.5% of remuneration, capped at R350,000/year. Your most powerful legal tax reduction tool.', 'Michango ya pensheni, provident na RA inapunguzwa hadi 27.5% ya malipo, ikiwa na kikomo cha R350,000 kwa mwaka. Hii ndiyo njia yako yenye nguvu zaidi ya kisheria ya kupunguza kodi.'],
  ['<div><div class="tog-label">Bima ya Matibabu</div><div class="tog-rate">tax credit</div></div>', '<div><div class="tog-label">Bima ya Matibabu</div><div class="tog-rate">mkopo wa kodi</div></div>'],
  ['<span class="f-hint">Including yourself</span>', '<span class="f-hint">Ukijumuisha wewe mwenyewe</span>'],
  ['<option value="2">Myself + 1 dependant &mdash; R728/month</option>', '<option value="2">Mimi + mtegemezi 1 &mdash; R728/mwezi</option>'],
  ['<option value="3">Myself + 2 dependants &mdash; R974/month</option>', '<option value="3">Mimi + wategemezi 2 &mdash; R974/mwezi</option>'],
  ['<option value="4">Myself + 3 dependants &mdash; R1,220/month</option>', '<option value="4">Mimi + wategemezi 3 &mdash; R1,220/mwezi</option>'],
  ['<option value="5">Myself + 4 dependants &mdash; R1,466/month</option>', '<option value="5">Mimi + wategemezi 4 &mdash; R1,466/mwezi</option>'],
  ['<div class="rate-card-label">Marginal Rate</div>', '<div class="rate-card-label">Kiwango cha Ukingo</div>'],
  ['<div class="rate-card-desc">Next rand earned</div>', '<div class="rate-card-desc">Randi inayofuata inayopatikana</div>'],
  ['<tr><th>Band Range</th><th>Kiwango</th><th>Income</th><th style="text-align:right">Tax</th></tr>', '<tr><th>Wigo wa Bendi</th><th>Kiwango</th><th>Mapato</th><th style="text-align:right">Kodi</th></tr>'],
  ['Primary rebate R17,235 creates effective threshold of R95,750 (under-65). Secondary (65+): +R9,444. Tertiary (75+): +R3,145.', 'Punguzo la msingi la R17,235 huunda kizingiti halisi cha R95,750 (chini ya miaka 65). Punguzo la pili (miaka 65+): +R9,444. Punguzo la tatu (miaka 75+): +R3,145.'],
  ['UIF &amp; Key Figures 2025/26', 'UIF na Takwimu Muhimu 2025/26'],
  ['Employee UIF', 'UIF ya mfanyakazi'],
  ['Employer UIF', 'UIF ya mwajiri'],
  ['UIF earnings ceiling', 'Kikomo cha mapato ya UIF'],
  ['Max employee UIF/month', 'UIF ya juu ya mfanyakazi kwa mwezi'],
  ['Medical credit (main + 1st)', 'Mkopo wa matibabu (mkuu + wa kwanza)'],
  ['Medical credit (extra deps)', 'Mkopo wa matibabu (wategemezi wa ziada)'],
  ['SDL (Skills Development Levy): 1% of payroll, employer only. Not deducted from employee salary.', 'SDL (Skills Development Levy): 1% ya mishahara, kwa mwajiri pekee. Haikatwi kutoka mshahara wa mfanyakazi.'],
];

const southAfricaRegex = [
  [
    /const ageLabel = \{ under65: 'Under 65', '65to74': 'Age 65-74', '75plus': 'Age 75\+' \}\[r\.ageGroup\] \|\| '';/g,
    "const ageLabel = { under65: 'Chini ya 65', '65to74': 'Miaka 65-74', '75plus': 'Miaka 75+' }[r.ageGroup] || '';",
  ],
  [
    /const ageLabel = \{ under65: 'Under 65', '65to74': 'Age 65-74', '75plus': 'Age 75\+' \}\[R\.ageGroup\] \|\| '';/g,
    "const ageLabel = { under65: 'Chini ya 65', '65to74': 'Miaka 65-74', '75plus': 'Miaka 75+' }[R.ageGroup] || '';",
  ],
  [
    /document\.getElementById\('resGross'\)\.textContent = `Annual gross needed: \$\{fmt\(R\.gross\)\} \| Net: \$\{fmt\(R\.netMonthly\)\}\/mo`;/g,
    "document.getElementById('resGross').textContent = `Ghafi ya mwaka inayohitajika: ${fmt(R.gross)} | Halisi: ${fmt(R.netMonthly)}/mwezi`;",
  ],
  [
    /document\.getElementById\('resGross'\)\.textContent = `Gross monthly: \$\{fmt\(R\.gross \/ 12\)\}`;/g,
    "document.getElementById('resGross').textContent = `Ghafi kwa mwezi: ${fmt(R.gross / 12)}`;",
  ],
  [
    /msamahaBox\.innerHTML = `<strong>Below tax threshold\.<\/strong> Mapato below \$\{fmt\(R\.threshold\)\} is effectively tax-free for age \$\{ageLabel\} due to the rebate of \$\{fmt\(R\.rebate\)\}\.`;/g,
    "msamahaBox.innerHTML = `<strong>Uko chini ya kizingiti cha kodi.</strong> Mapato yaliyo chini ya ${fmt(R.threshold)} hayatozwi kodi kwa kundi la umri la ${ageLabel} kutokana na punguzo la ${fmt(R.rebate)}.`;",
  ],
  [
    /retStrip\.innerHTML = `<strong>Retirement Optimizer:<\/strong> You can contribute up to \$\{fmt\(R\.retCap\)\}\/year tax-free\. Increasing from \$\{fmt\(R\.retirement\)\} to \$\{fmt\(R\.retCap\)\} would save you <strong>\$\{fmt\(saving\)\}\/year<\/strong> in PAYE \(\$\{fmt\(saving \/ 12\)\}\/month\)\.`;/g,
    "retStrip.innerHTML = `<strong>Boresha Kustaafu:</strong> Unaweza kuchangia hadi ${fmt(R.retCap)}/mwaka bila kodi. Kuongeza kutoka ${fmt(R.retirement)} hadi ${fmt(R.retCap)} kutakuokoa <strong>${fmt(saving)}/mwaka</strong> ya PAYE (${fmt(saving / 12)}/mwezi).`;",
  ],
  [
    /empStrip\.innerHTML = `<strong>Total Gharama ya Mwajiri: \$\{fmt\(R\.totalEmployerCost \/ 12\)\}\/month<\/strong><br>Gross salary \+ UIF \$\{fmt\(R\.employerUIF \/ 12\)\}\/mo \+ SDL \$\{fmt\(R\.employerSDL \/ 12\)\}\/mo\.`;/g,
    "empStrip.innerHTML = `<strong>Jumla ya Gharama ya Mwajiri: ${fmt(R.totalEmployerCost / 12)}/mwezi</strong><br>Mshahara ghafi + UIF ${fmt(R.employerUIF / 12)}/mwezi + SDL ${fmt(R.employerSDL / 12)}/mwezi.`;",
  ],
  [
    /document\.getElementById\('aiBtn'\)\.textContent = 'Get AI Kodi Analysis \\u2192';/g,
    "document.getElementById('aiBtn').textContent = 'Pata Uchambuzi wa AI →';",
  ],
  [
    /document\.getElementById\('aiStatus'\)\.textContent = `Gross: \$\{fmt\(R\.gross\)\}\/yr \\u00B7 Net: \$\{fmt\(R\.netMonthly\)\}\/mo \\u00B7 PAYE: \$\{fmt\(R\.paye\)\}\/yr \\u00B7 Kiwango: \$\{pct\(R\.effectiveKiwango\)\}\. Bonyeza kupata uchambuzi\.`;/g,
    "document.getElementById('aiStatus').textContent = `Ghafi: ${fmt(R.gross)}/mwaka · Halisi: ${fmt(R.netMonthly)}/mwezi · PAYE: ${fmt(R.paye)}/mwaka · Kiwango: ${pct(R.effectiveKiwango)}. Bonyeza kupata uchambuzi.`;",
  ],
  [
    /document\.getElementById\('resGross'\)\.textContent = isMonthly\s*\? 'Gross: ' \+ fmt\(gr\) \+ '\/month'\s*: 'Gross: ' \+ fmt\(gr\) \+ '\/year';/g,
    "document.getElementById('resGross').textContent = isMonthly ? 'Ghafi: ' + fmt(gr) + '/mwezi' : 'Ghafi: ' + fmt(gr) + '/mwaka';",
  ],
  [
    /text: `SA PAYE: Gross \$\{fmt\(R\.gross\)\}\/yr \\u2192 Halisi \$\{fmt\(R\.netMonthly\)\}\/mo \(\$\{pct\(R\.effectiveKiwango\)\} rate\)`,/g,
    "text: `PAYE SA: Ghafi ${fmt(R.gross)}/mwaka → Halisi ${fmt(R.netMonthly)}/mwezi (kiwango ${pct(R.effectiveKiwango)})`,",
  ],
];

const nigeriaExact = [
  ['href="/nigeria/ng-salary-tax"', 'href="/sw/nigeria/kikokotoo-kodi-mshahara/"'],
  ['href="/tools/ng-nhf/"', 'href="/sw/zana/kikokotoo-mfuko-wa-nyumba/"'],
  ['href="/tools/minimum-wage/"', 'href="/sw/zana/kikokotoo-kima-cha-chini-cha-mshahara/"'],
  ['href="/tools/overtime-calc/"', 'href="/sw/zana/kikokotoo-muda-wa-ziada/"'],
  ['href="/tools/japa-calculator/"', 'href="/sw/zana/kikokotoo-uhamishaji/"'],
  ['<h3>Pension &amp; NHF</h3>', '<h3>Pensheni na NHF</h3>'],
  ['<p>Employee pension stays at <strong>8%</strong>, but now applies only to Basic + Housing + Transport (pensionable emoluments), not total gross. Employers contribute 10%. <a href="/tools/ng-nhf/">NHF</a> is 2.5% of basic salary and remains tax-deductible.</p>', '<p>Pensheni ya mfanyakazi hubaki <strong>8%</strong>, lakini sasa hutumika tu kwa Mshahara wa Msingi + Nyumba + Usafiri (mapato yanayostahili pensheni), si ghafi yote. Waajiri huchangia 10%. <a href="/tools/ng-nhf/">NHF</a> ni 2.5% ya mshahara wa msingi na bado inapunguzwa kwenye kodi.</p>'],
  ['Turn tax guidance into an exact halisi number', 'Geuza mwongozo wa kodi kuwa kiasi halisi cha mshahara halisi'],
  ['Nigeria mshahara halisi depends on the tax regime, pension treatment, statutory deductions, and how your employer structures pay. Reading the rules helps; using the calculator shows the actual number.', 'Mshahara halisi wa Nigeria hutegemea mfumo wa kodi, jinsi pensheni inavyoshughulikiwa, makato ya kisheria, na namna mwajiri wako anavyounda malipo. Kusoma sheria husaidia; kutumia kikokotoo huonyesha kiasi halisi.'],
  ['Calculate Nigeria PAYE and mshahara halisi', 'Kokotoa PAYE ya Nigeria na mshahara halisi'],
  ['Compare old and new tax treatment, pension, NHF, and net salary in one place.', 'Linganisha mfumo wa zamani na mpya wa kodi, pensheni, NHF, na mshahara halisi mahali pamoja.'],
  ['A rule-by-rule walkthrough for the calculator inputs.', 'Mwongozo wa hatua kwa hatua wa sheria za taarifa za kikokotoo.'],
  ['Nigeria Tax Act 2026 Changes', 'Mabadiliko ya Sheria ya Kodi ya Nigeria 2026'],
  ['Salary After Tax in Nigeria', 'Mshahara Baada ya Kodi nchini Nigeria'],
  ['Compare salary bands and real halisi expectations.', 'Linganisha mabanda ya mishahara na matarajio halisi ya mshahara halisi.'],
  ['Minimum Wage Checker', 'Kikaguzi cha Kima cha Chini cha Mshahara'],
  ['Benchmark salary floors and compliance context.', 'Linganisha viwango vya chini vya mishahara na muktadha wa uzingatiaji.'],
  ['Overtime Calculator', 'Kikokotoo cha Saa za Ziada'],
  ['Model how extra pay changes real halisi compensation.', 'Onyesha jinsi malipo ya ziada yanavyobadilisha fidia halisi.'],
  ['Japa Cost Calculator', 'Kikokotoo cha Gharama ya Japa'],
  ['Useful if you are comparing staying local vs relocating.', 'Ni muhimu ikiwa unalinganisha kubaki nyumbani dhidi ya kuhamia kwingine.'],
  ['<p>Nigerian businesses should also review <a href="/sw/zana/kikokotoo-vat/">7.5% VAT obligations</a> and use our <a href="/tools/import-duty/">Import Duty Calculator</a> when planning landed costs. Professionals considering international opportunities can use the <a href="/tools/japa-calculator/">Japa Cost Calculator</a> to plan relocation finances.</p>', '<p>Biashara za Nigeria zinapaswa pia kukagua <a href="/sw/zana/kikokotoo-vat/">wajibu wa VAT wa 7.5%</a> na kutumia <a href="/sw/zana/ushuru-forodha/">Kikokotoo cha Ushuru wa Forodha</a> wakati wa kupanga gharama za kuingiza bidhaa. Wataalamu wanaofikiria fursa za kimataifa wanaweza kutumia <a href="/tools/japa-calculator/">Kikokotoo cha Gharama ya Japa</a> kupanga fedha za uhamisho.</p>'],
  ['<p>Nigerian businesses should also review <a href="/sw/zana/kikokotoo-vat/">7.5% VAT obligations</a> and use our <a href="/tools/import-duty/">Import Duty Calculator</a> when planning landed costs. Professionals considering international opportunities can use the <a href="/sw/zana/kikokotoo-uhamishaji/">Kikokotoo cha Gharama ya Japa</a> to plan relocation finances.</p>', '<p>Biashara za Nigeria zinapaswa pia kukagua <a href="/sw/zana/kikokotoo-vat/">wajibu wa VAT wa 7.5%</a> na kutumia <a href="/sw/zana/ushuru-forodha/">Kikokotoo cha Ushuru wa Forodha</a> wakati wa kupanga gharama za kuingiza bidhaa. Wataalamu wanaofikiria fursa za kimataifa wanaweza kutumia <a href="/sw/zana/kikokotoo-uhamishaji/">Kikokotoo cha Gharama ya Japa</a> kupanga fedha za uhamisho.</p>'],
  ['<p>The Nigeria Tax Act (NTA) replaced PITA effective Januari 1, 2026. The biggest change: CRA is <strong>abolished</strong>. In its place, everyone gets an &#8358;800,000 Kizingiti kisichotozwa kodi &mdash; meaning if you earn below &#8358;800K/year, you pay <strong>zero income tax</strong>.</p>', '<p>Sheria ya Kodi ya Nigeria (NTA) ilichukua nafasi ya PITA kuanzia 1 Januari 2026. Mabadiliko makubwa zaidi ni kwamba CRA <strong>imeondolewa</strong>. Badala yake, kila mtu anapata kizingiti kisichotozwa kodi cha &#8358;800,000 &mdash; maana yake ukiingiza chini ya &#8358;800K kwa mwaka, unalipa <strong>sifuri ya kodi ya mapato</strong>.</p>'],
  ['<summary>Why is my effective tax rate lower than the top bracket?</summary>', '<summary>Kwa nini kiwango changu halisi cha kodi ni cha chini kuliko bendi ya juu?</summary>'],
  ['<summary>What should I check if my payslip looks wrong?</summary>', '<summary>Ninapaswa kuangalia nini ikiwa payslip yangu inaonekana si sahihi?</summary>'],
  ['PAYE (Pay As You Earn)', 'PAYE (lipa kadri unavyopata)'],
  ['FIRS (Federal Inland Revenue Service)', 'FIRS (Huduma ya Shirikisho ya Mapato ya Ndani)'],
  ['National Housing Fund (NHF)', 'Mfuko wa Taifa wa Nyumba (NHF)'],
  ['maandaiko (progressive)', 'kwa hatua'],
  ['Which tax system applies to me?', 'Ni mfumo gani wa kodi unaokuhusu?'],
  ['<strong>PITA (old):</strong> Use for 2025 tax year or if your employer hasn&rsquo;t switched yet. CRA (Consolidated Relief Allowance) reduces your taxable income. <strong>NTA 2026 (new):</strong> The Nigeria Tax Act took effect 1 Jan 2026. CRA is abolished, replaced by an &#8358;800K Kizingiti kisichotozwa kodi and Rent Relief. <em>If you&rsquo;re unsure, calculate both and compare &mdash; the tabs below let you switch instantly.</em>', '<strong>PITA (zamani):</strong> Tumia kwa mwaka wa kodi 2025 au kama mwajiri wako bado hajabadilika. CRA (Consolidated Relief Allowance) hupunguza mapato yako yanayotozwa kodi. <strong>NTA 2026 (mpya):</strong> Sheria ya Kodi ya Nigeria ilianza kutumika tarehe 1 Januari 2026. CRA imeondolewa na badala yake kuna kizingiti kisichotozwa kodi cha &#8358;800K pamoja na nafuu ya kodi ya nyumba. <em>Kama huna uhakika, kokotoa zote mbili na ulinganishe &mdash; vichupo hapa chini vinakuwezesha kubadilisha mara moja.</em>'],
  ['Old System &mdash; PITA', 'Mfumo wa Zamani &mdash; PITA'],
  ['2025 tax year &middot; CRA applies', 'Mwaka wa kodi 2025 &middot; CRA inatumika'],
  ['Ask AI a question', 'Uliza AI swali'],
  ['Send message', 'Tuma ujumbe'],
  ['How PAYE Works Under NTA 2026', 'Jinsi PAYE Inavyofanya Kazi Chini ya NTA 2026'],
  ['Everything you need to know about Nigeria\'s new tax system &mdash; from the &#8358;800K threshold to rent relief.', 'Kila unachohitaji kujua kuhusu mfumo mpya wa kodi wa Nigeria &mdash; kuanzia kizingiti cha &#8358;800K hadi nafuu ya kodi ya nyumba.'],
  ['Open Nigeria Kikokotoo cha PAYE', 'Fungua Kikokotoo cha PAYE cha Nigeria'],
  ['<a href="/nigeria/ng-salary-tax/">Toleo la Kiingereza →</a>', '<a href="/sw/mshahara-na-kodi/paye/">PAYE nyingine za Kiswahili →</a>'],
];

const egyptExact = [
  ['<p class="ai-status" id="aiStatus">Kokotoa mshahara wako kwanza — nitachambua your ETA tax position, kueleza how the bracket exclusion rule affects you, and na kutoa vidokezo maalum vya kuboresha kodi kwa Egypt.</p>', '<p class="ai-status" id="aiStatus">Kokotoa mshahara wako kwanza — nitachambua hali yako ya kodi ya ETA, kueleza jinsi sheria ya kuondoa bendi inavyokuathiri, na kutoa vidokezo mahsusi vya kuboresha kodi kwa Misri.</p>'],
  ['<p class="band-note">Applied to net taxable income after EGP 20,000 personal msamahaion, NOSI, and other deductions.</p>', '<p class="band-note">Hutumika kwa mapato halisi yanayotozwa kodi baada ya msamaha wa binafsi wa EGP 20,000, NOSI, na makato mengine.</p>'],
  ['<div class="band-row"><span class="band-range">2025 monthly insurable cap</span><span class="band-rate">EGP 14,500</span></div>', '<div class="band-row"><span class="band-range">Kikomo cha mwezi kinachokatiwa bima 2025</span><span class="band-rate">EGP 14,500</span></div>'],
  ['<div class="band-row"><span class="band-range">Monthly minimum insurable</span><span class="band-rate">EGP 2,300</span></div>', '<div class="band-row"><span class="band-range">Kiwango cha chini cha mwezi kinachokatiwa bima</span><span class="band-rate">EGP 2,300</span></div>'],
  ['<p class="band-note">NOSI cap increases 15%/year until 2027, then linked to inflation. NOSI employee contribution is fully tax-deductible. Health insurance has no cap.</p>', '<p class="band-note">Kikomo cha NOSI huongezeka kwa 15% kwa mwaka hadi 2027, kisha huunganishwa na mfumuko wa bei. Mchango wa NOSI wa mfanyakazi hupunguzwa kikamilifu kwenye kodi. Bima ya afya haina kikomo.</p>'],
  ['<meta name="twitter:description" content="Calculate Egypt net salary after tax. Progressive tax bands, social insurance, msamahaions. Bure and accurate.">', '<meta name="twitter:description" content="Kokotoa mshahara halisi wa Misri baada ya kodi. Mabanda ya kodi ya hatua, bima ya jamii, na misamaha. Bure na sahihi.">'],
  ["document.getElementById('resGross').textContent       = `Gross monthly: ${fmt(gross / 12)}`;", "document.getElementById('resGross').textContent       = `Ghafi ya mwezi: ${fmt(gross / 12)}`;"],
  ['<div><div class="tog-label">NOSI (social ins.)</div><div class="tog-rate">11% — tax-deductible</div></div>', '<div><div class="tog-label">NOSI (bima ya jamii)</div><div class="tog-rate">11% — inapunguzwa kwenye kodi</div></div>'],
  ['<div class="band-row"><span class="band-range">Employee total</span><span class="band-rate">12%</span></div>', '<div class="band-row"><span class="band-range">Jumla ya mfanyakazi</span><span class="band-rate">12%</span></div>'],
  ['<div class="band-row"><span class="band-range">Employer NOSI</span><span class="band-rate">18.75%</span></div>', '<div class="band-row"><span class="band-range">NOSI ya mwajiri</span><span class="band-rate">18.75%</span></div>'],
  ['<tr><td style="color:#374151">Employer NOSI (18.75%, capped EGP 14,500/mo)</td><td class="num red">EGP ${Math.round(R.employerNosi).toLocaleString()}</td></tr>', '<tr><td style="color:#374151">NOSI ya mwajiri (18.75%, kikomo EGP 14,500/mwezi)</td><td class="num red">EGP ${Math.round(R.employerNosi).toLocaleString()}</td></tr>'],
  ['<div><div class="tog-label">Health Insurance</div><div class="tog-rate">1% (hakuna kikomo)</div></div>', '<div><div class="tog-label">Bima ya Afya</div><div class="tog-rate">1% (hakuna kikomo)</div></div>'],
  ['<span class="f-hint">Affects personal msamahaion</span>', '<span class="f-hint">Huathiri msamaha wa binafsi</span>'],
];

const angolaExact = [
  ['<tr><td style="width:30%"><span class="src">AGT</span>Administração Geral Tributária</td><td style="color:#6b7280;font-size:8pt">Progressive PAYE on employment income. INSS employee contribution (3%) fully unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi.</td></tr>', '<tr><td style="width:30%"><span class="src">AGT</span>Administração Geral Tributária</td><td style="color:#6b7280;font-size:8pt">PAYE ya hatua kwenye mapato ya ajira. Mchango wa INSS wa mfanyakazi (3%) unapunguzwa kikamilifu kutoka mapato yanayotozwa kodi.</td></tr>'],
  ['<tr><td><span class="src">INSS</span>Social Security</td><td style="color:#6b7280;font-size:8pt">Total 11% (employee 3% + employer 8%). Due monthly. INSS ya Mfanyakazi unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi for PAYE purposes.</td></tr>', '<tr><td><span class="src">INSS</span>Hifadhi ya Jamii</td><td style="color:#6b7280;font-size:8pt">Jumla 11% (3% ya mfanyakazi + 8% ya mwajiri). Hulipwa kila mwezi. INSS ya mfanyakazi inakubaliwa kama punguzo kutoka mapato yanayotozwa kodi kwa madhumuni ya PAYE.</td></tr>'],
  ['Last reviewed: 6 Aprili 2026 · Source references: AGT (agt.ao) · Labour Code (Código do Trabalho) · INSS regulations · Standard payroll estimate', 'Ilipitiwa mwisho 6 Aprili 2026 · Marejeo ya vyanzo: AGT (agt.ao) · Labour Code (Código do Trabalho) · Kanuni za INSS · Makadirio ya kawaida ya mishahara'],
  ['INSS employee contribution (3%) is fully unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi kabla ya PAYE kuhesabiwa. Employer INSS (8%) is an ni gharama ya ziada inayoonyeshwa kwenye chati ya mwajiri.', 'Mchango wa INSS wa mfanyakazi (3%) unakubaliwa kikamilifu kama punguzo kutoka mapato yanayotozwa kodi kabla ya PAYE kuhesabiwa. INSS ya mwajiri (8%) ni gharama ya ziada inayoonyeshwa kwenye chati ya mwajiri.'],
  ['Employee INSS', 'INSS ya Mfanyakazi'],
  ['Employer INSS', 'INSS ya Mwajiri'],
  ['Employer INSS (8%)', 'INSS ya Mwajiri (8%)'],
  ['<tr><td><span class="src">INSS</span>Social Security</td><td style="color:#6b7280;font-size:8pt">Total 11% (employee 3% + employer 8%). Due monthly. Employee INSS unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi for PAYE purposes.</td></tr>', '<tr><td><span class="src">INSS</span>Hifadhi ya Jamii</td><td style="color:#6b7280;font-size:8pt">Jumla 11% (3% ya mfanyakazi + 8% ya mwajiri). Hulipwa kila mwezi. INSS ya mfanyakazi inakubaliwa kama punguzo kutoka mapato yanayotozwa kodi kwa madhumuni ya PAYE.</td></tr>'],
  ['<span class="badge b-red">AGT 2026 Page Model</span>', '<span class="badge b-red">Mfano wa AGT 2026</span>'],
  ['<span class="card-title">INSS Rates 2026</span>', '<span class="card-title">Viwango vya INSS 2026</span>'],
  ['<div class="band-row"><span class="band-range">INSS ya Mfanyakazi</span><span class="band-rate">3% of gross salary</span></div>', '<div class="band-row"><span class="band-range">INSS ya Mfanyakazi</span><span class="band-rate">3% ya mshahara ghafi</span></div>'],
  ['<div class="band-row"><span class="band-range">INSS ya Mwajiri</span><span class="band-rate">8% of gross salary</span></div>', '<div class="band-row"><span class="band-range">INSS ya Mwajiri</span><span class="band-rate">8% ya mshahara ghafi</span></div>'],
  ['<p class="band-note">INSS employee contribution (3%) is fully unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi before PAYE. Employer contribution is a separate employer cost. Total INSS is 11% (employee 3% + employer 8%).</p>', '<p class="band-note">Mchango wa INSS wa mfanyakazi (3%) unakubaliwa kikamilifu kama punguzo kutoka mapato yanayotozwa kodi kabla ya PAYE. Mchango wa mwajiri ni gharama tofauti ya mwajiri. Jumla ya INSS ni 11% (3% ya mfanyakazi + 8% ya mwajiri).</p>'],
  ['Ilipitiwa mwisho 6 Aprili 2026 - Marejeo ya vyanzo: AGT (agt.ao) - Labour Code (CÃ³digo do Trabalho) - Kanuni za INSS - Makadirio ya kawaida ya mishahara', 'Ilipitiwa mwisho 6 Aprili 2026 - Marejeo ya vyanzo: AGT (agt.ao) - Kanuni ya Kazi (CÃ³digo do Trabalho) - Kanuni za INSS - Makadirio ya kawaida ya mishahara'],
  ['strip.innerHTML = `<strong>Jumla ya Gharama ya Mwajiri: ${fmt(RESULT.totalEmployerCostMonthly)}/month</strong><br>Gross + INSS employer ${fmt(empINSS)}/mo.`;', 'strip.innerHTML = `<strong>Jumla ya Gharama ya Mwajiri: ${fmt(RESULT.totalEmployerCostMonthly)}/mwezi</strong><br>Ghafi + INSS ya mwajiri ${fmt(empINSS)}/mwezi.`;'],
];

const ethiopiaExact = [
  ['<p class="f-note">Pension employee contribution (7%) is fully unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi kabla ya PAYE kuhesabiwa. Employer Pension (11%) is an ni gharama ya ziada inayoonyeshwa kwenye chati ya mwajiri. This reduces your tax liability.</p>', '<p class="f-note">Mchango wa pensheni wa mfanyakazi (7%) unakubaliwa kikamilifu kama punguzo kutoka mapato yanayotozwa kodi kabla ya PAYE kuhesabiwa. Pensheni ya mwajiri (11%) ni gharama ya ziada inayoonyeshwa kwenye chati ya mwajiri. Hii hupunguza mzigo wako wa kodi.</p>'],
  ['<div class="band-row"><span class="band-range">Employer Pension (all sectors)</span><span class="band-rate">11% of gross salary (separate cost)</span></div>', '<div class="band-row"><span class="band-range">Pensheni ya mwajiri (sekta zote)</span><span class="band-rate">11% ya mshahara ghafi (gharama tofauti)</span></div>'],
  ['<p class="band-note">Pension Fund contributions are mandatory. Employee contribution IS fully unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi kabla ya hesabu ya PAYE. Wasilisha ifikapo tarehe 10 ya mwezi unaofuata. Per Proclamation 1395/2025, first ETB 2,000/month of taxable income is msamaha.</p>', '<p class="band-note">Michango ya mfuko wa pensheni ni ya lazima. Mchango wa mfanyakazi unapunguzwa kikamilifu kutoka mapato yanayotozwa kodi kabla ya hesabu ya PAYE. Wasilisha ifikapo tarehe 10 ya mwezi unaofuata. Kwa mujibu wa Tangazo 1395/2025, ETB 2,000 za kwanza kwa mwezi za mapato yanayotozwa kodi zina msamaha.</p>'],
  ['<meta name="twitter:description" content="Calculate Ethiopia net salary after income tax. Progressive bands, pension 7%. Bure and instant.">', '<meta name="twitter:description" content="Kokotoa mshahara halisi wa Ethiopia baada ya kodi ya mapato. Mabanda ya hatua, pensheni ya 7%. Bure na ya papo hapo.">'],
  ['Pension employee contribution (7%) is fully unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi before PAYE is calculated. Employer Pension (11%) is an ni gharama ya ziada inayoonyeshwa kwenye chati ya mwajiri. This reduces your tax liability.', 'Mchango wa pensheni wa mfanyakazi (7%) unakubaliwa kikamilifu kama punguzo kutoka kwenye mapato yanayotozwa kodi kabla ya PAYE kuhesabiwa. Pensheni ya mwajiri (11%) ni gharama ya ziada inayoonyeshwa kwenye chati ya mwajiri. Hii hupunguza mzigo wako wa kodi.'],
  ['Imehesabiwa kwa mwezi kwa mapato yanayotozwa kodi after the employee pension deduction. Pension is tax-deductible. Per Proclamation 1395/2025.', 'Imehesabiwa kwa mwezi kwa mapato yanayotozwa kodi baada ya punguzo la pensheni ya mfanyakazi. Pensheni inapunguzwa kwenye kodi. Kwa mujibu wa Tangazo 1395/2025.'],
];

const eritreaExact = [
  ['<span class="f-label"><span class="f-label-text">Monthly Mshahara Ghafi</span><span class="f-hint">ERN per month</span></div>', '<span class="f-label"><span class="f-label-text">Mshahara Ghafi wa Mwezi</span><span class="f-hint">ERN kwa mwezi</span></div>'],
  ['Toggle to include / exclude', 'Washa au zima'],
  ['Social Security', 'Hifadhi ya Jamii'],
  ['3% employee — tax-deductible', '3% ya mfanyakazi — inapunguzwa kwenye kodi'],
  ['Social security employee contribution (3%) is fully unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi before income tax is calculated. Employer contribution (11%) is a separate cost shown in employer chart.', 'Mchango wa hifadhi ya jamii wa mfanyakazi (3%) unakubaliwa kikamilifu kama punguzo kutoka mapato yanayotozwa kodi kabla ya kodi ya mapato kuhesabiwa. Mchango wa mwajiri (11%) ni gharama tofauti inayoonyeshwa kwenye chati ya mwajiri.'],
  ['Social security employee contribution (3%) is fully unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi kabla ya kodi ya mapato kuhesabiwa. Employer contribution (11%) is a separate cost shown in employer chart.', 'Mchango wa hifadhi ya jamii wa mfanyakazi (3%) unakubaliwa kikamilifu kama punguzo kutoka mapato yanayotozwa kodi kabla ya kodi ya mapato kuhesabiwa. Mchango wa mwajiri (11%) ni gharama tofauti inayoonyeshwa kwenye chati ya mwajiri.'],
  ['Total social security contribution: 14% (3% employee + 11% employer). Employee contribution is unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi before income tax calculation. Paid via employer to government.', 'Jumla ya mchango wa hifadhi ya jamii ni 14% (3% mfanyakazi + 11% mwajiri). Mchango wa mfanyakazi unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi kabla ya hesabu ya kodi ya mapato. Hulipwa kupitia mwajiri kwa serikali.'],
  ['<tr><td style="width:30%"><span class="src">Eritrea</span>Income Tax</td><td style="color:#6b7280;font-size:8pt">Progressive income tax with seven monthly bands from 0% to 30% on employment income. Tax calculated on gross minus social security contributions.</td></tr>', '<tr><td style="width:30%"><span class="src">Eritrea</span>Kodi ya mapato</td><td style="color:#6b7280;font-size:8pt">Kodi ya mapato ya hatua yenye mabanda saba ya kila mwezi kutoka 0% hadi 30% kwenye mapato ya ajira. Kodi hukokotolewa kwa ghafi ukiondoa michango ya hifadhi ya jamii.</td></tr>'],
  ['<tr><td><span class="src">Hifadhi ya Jamii</span>Contribution</td><td style="color:#6b7280;font-size:8pt">Total 14% of gross (employee 3% + employer 11%). Employee contribution is fully unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi. No upper cap.</td></tr>', '<tr><td><span class="src">Hifadhi ya Jamii</span>Mchango</td><td style="color:#6b7280;font-size:8pt">Jumla ni 14% ya ghafi (3% mfanyakazi + 11% mwajiri). Mchango wa mfanyakazi hupunguzwa kikamilifu kwenye mapato yanayotozwa kodi. Hakuna kikomo cha juu.</td></tr>'],
  ['strip.innerHTML = `<strong>Jumla ya Gharama ya Mwajiri: ${fmt(RESULT.totalEmployerCostMonthly)}/month</strong><br>Gross + social security ${fmt(empSocialCost)}/mo (11%).`;', 'strip.innerHTML = `<strong>Jumla ya Gharama ya Mwajiri: ${fmt(RESULT.totalEmployerCostMonthly)}/mwezi</strong><br>Ghafi + hifadhi ya jamii ${fmt(empSocialCost)}/mwezi (11%).`;'],
];

const djiboutiExact = [
  ['<div class="card-head"><span class="card-title">Salary Input</span><span class="card-sub">Monthly gross</span></div>', '<div class="card-head"><span class="card-title">Ingizo la Mshahara</span><span class="card-sub">Ghafi ya mwezi</span></div>'],
  ['Social Security', 'Hifadhi ya Jamii'],
  ['4% employee — tax-deductible', '4% ya mfanyakazi — inapunguzwa kwenye kodi'],
  ['Monthly IRPP applied to taxable income (gross minus social security).', 'IRPP ya mwezi hutumika kwa mapato yanayotozwa kodi (ghafi ukiondoa hifadhi ya jamii).'],
  ['Name (optional)', 'Jina (hiari)'],
  ['Employee contribution fully deductible from IRPP taxable income.', 'Mchango wa mfanyakazi hupunguzwa kikamilifu kutoka mapato ya IRPP yanayotozwa kodi.'],
];

const eswatiniExact = [
  ['ENPF employee contribution (5% annually, capped at E215/month) is unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi before ERA PAYE is calculated. Employer ENPF (5%) is ni gharama ya ziada kwa mwajiri.', 'Mchango wa ENPF wa mfanyakazi (5% kwa mwaka, wenye kikomo cha E215 kwa mwezi) unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi kabla ya ERA PAYE kuhesabiwa. ENPF ya mwajiri (5%) ni gharama ya ziada kwa mwajiri.'],
  ['ENPF capped at E215/mwezi (E2,580/mwaka max).', 'ENPF ina kikomo cha E215/mwezi (kiwango cha juu E2,580/mwaka).'],
  ['Progressive tax Imehesabiwa kwa mwaka kwa mapato yanayotozwa kodi (ghafi ukiondoa ENPF). Tax rebate of E8,200 applied after tax calculation. ENPF capped at E215/mwezi (E2,580/mwaka).', 'Kodi ya hatua imehesabiwa kwa mwaka kwa mapato yanayotozwa kodi (ghafi ukiondoa ENPF). Punguzo la kodi la E8,200 hutumika baada ya hesabu ya kodi. ENPF ina kikomo cha E215/mwezi (kiwango cha juu E2,580/mwaka).'],
];

const malawiExact = [
  ['Effective 30 Desemba 2025 per MRA. This page models the standard 5% employee pension deduction before PAYE and shows the 10% employer pension contribution separately.', 'Inatumika kuanzia 30 Desemba 2025 kwa mujibu wa MRA. Ukurasa huu unaonyesha punguzo la kawaida la pensheni la 5% la mfanyakazi kabla ya PAYE na unaonyesha tofauti mchango wa pensheni wa 10% wa mwajiri.'],
];

const mauritiusExact = [
  ['<tr><td style="width:30%"><span class="src">ITA 1995</span>Income Tax Act</td><td style="color:#6b7280;font-size:8pt">Progressive PAYE on employment income. Annual bands per Finance Act 2025/26. Actual payroll withholding follows the cumulative PAYE and EDF rules.</td></tr>', '<tr><td style="width:30%"><span class="src">ITA 1995</span>Sheria ya Kodi ya Mapato</td><td style="color:#6b7280;font-size:8pt">PAYE ya hatua kwenye mapato ya ajira. Mabanda ya mwaka kulingana na Finance Act 2025/26. Ukataji halisi wa mishahara hufuata kanuni za jumla za PAYE na EDF.</td></tr>'],
  ['This calculator applies the current MRA social-contribution structure for standard employees: CSG at 1.5% or 3% of full basic wage, NSF at 1% on insurable salary up to the published ceiling, and employer training levy shown in employer cost. PAYE is estimated separately from those payroll contributions.', 'Kikokotoo hiki kinatumia muundo wa sasa wa michango ya kijamii wa MRA kwa wafanyakazi wa kawaida: CSG ya 1.5% au 3% ya mshahara wote wa msingi, NSF ya 1% kwa mshahara unaokatiwa bima hadi kikomo kilichochapishwa, na tozo ya mafunzo ya mwajiri iliyoonyeshwa kwenye gharama ya mwajiri. PAYE inakadiriwa kando na michango hiyo ya mishahara.'],
  ['Shown as a standard annualised estimate against MRA 2025/26 bands. Actual payroll withholding is cumulative and depends on EDF data, cumulative chargeable income, and statutory end-of-year bonus treatment.', 'Inaonyeshwa kama makadirio ya kawaida yaliyofanywa kwa mwaka kulingana na mabanda ya MRA 2025/26. Ukataji halisi wa mishahara hukusanywa kwa jumla na hutegemea data ya EDF, mapato yanayotozwa kodi yaliyokusanywa, na utaratibu wa kisheria wa bonasi ya mwisho wa mwaka.'],
  ['Employee CSG 1.5%/3% + NSF 1%', 'CSG ya mfanyakazi 1.5%/3% + NSF 1%'],
  ['1.5% up to MUR 50,000; 3% above', '1.5% hadi MUR 50,000; 3% juu ya hapo'],
  ['1% on insurable salary, capped at MUR 28,570/month', '1% kwa mshahara unaokatiwa bima, kikomo MUR 28,570/mwezi'],
  ['3% up to MUR 50,000; 6% above', '3% hadi MUR 50,000; 6% juu ya hapo'],
  ['2.5% on insurable salary + 1.5% levy on basic wage', '2.5% kwa mshahara unaokatiwa bima + tozo ya 1.5% kwenye mshahara wa msingi'],
  ['CSG has no ceiling, while the published NSF ceiling for other sectors is MUR 28,570/month from 1 Julai 2025. Joint monthly PAYE/CSG/NSF returns are due to MRA by the end of the following month.', 'CSG haina kikomo, huku kikomo kilichochapishwa cha NSF kwa sekta nyingine kikiwa MUR 28,570/mwezi kuanzia 1 Julai 2025. Marejesho ya pamoja ya kila mwezi ya PAYE/CSG/NSF yanapaswa kuwasilishwa kwa MRA kabla ya mwisho wa mwezi unaofuata.'],
  ['strip.innerHTML = `<strong>Jumla ya Gharama ya Mwajiri: ${fmt(RESULT.totalEmployerCostMonthly)}/month</strong><br>Gross + employer CSG/NSF ${fmt(empSocial)}/mo + training levy ${fmt(trainingLevy)}/mo.`;', 'strip.innerHTML = `<strong>Jumla ya Gharama ya Mwajiri: ${fmt(RESULT.totalEmployerCostMonthly)}/mwezi</strong><br>Ghafi + CSG/NSF ya mwajiri ${fmt(empSocial)}/mwezi + tozo ya mafunzo ${fmt(trainingLevy)}/mwezi.`;'],
  ['⚠ Secondary employment: flat 15% PAYE applied to gross emoluments. CSG and NSF remain separate payroll deductions.', '⚠ Ajira ya pili: PAYE ya 15% ya moja kwa moja imetumika kwenye malipo ghafi. CSG na NSF hubaki makato tofauti ya mishahara.'],
  ['⚠ Secondary employment — flat 15% applied to gross MUR ${Math.round(R.gross).toLocaleString()}', '⚠ Ajira ya pili — 15% ya moja kwa moja imetumika kwenye ghafi ya MUR ${Math.round(R.gross).toLocaleString()}'],
  ['<div class="f-label"><span class="f-label-text">Sector</span><span class="f-hint">Huamua mfuko wa hifadhi ya jamii</span></div>', '<div class="f-label"><span class="f-label-text">Sekta</span><span class="f-hint">Huamua mfuko wa hifadhi ya jamii</span></div>'],
  ['<div><div class="tog-label" id="nssfLabel">CSG + NSF</div><div class="tog-rate" id="nssfRateLabel">CSG ya Mfanyakazi 1.5%/3% + NSF 1%</div></div>', '<div><div class="tog-label" id="nssfLabel">Michango ya CSG + NSF</div><div class="tog-rate" id="nssfRateLabel">CSG ya mfanyakazi 1.5%/3% + NSF 1%</div></div>'],
  ["document.getElementById('nssfLabel').textContent = s === 'public' ? 'CSG + NSF (public)' : 'CSG + NSF (private)';", "document.getElementById('nssfLabel').textContent = s === 'public' ? 'Michango ya CSG + NSF (umma)' : 'Michango ya CSG + NSF (binafsi)';"],
  ['<tr><td><span class="src">CSG + NSF</span>MRA payroll contributions</td><td style="color:#6b7280;font-size:8pt">CSG applies at 1.5% or 3% employee and 3% or 6% employer on full basic wage, while NSF remains 1% employee and 2.5% employer on insurable salary up to the published ceiling.</td></tr>', '<tr><td><span class="src">CSG + NSF</span>Michango ya mishahara ya MRA</td><td style="color:#6b7280;font-size:8pt">CSG hutumika kwa 1.5% au 3% kwa mfanyakazi na 3% au 6% kwa mwajiri kwenye mshahara wote wa msingi, huku NSF ikibaki 1% kwa mfanyakazi na 2.5% kwa mwajiri kwenye mshahara unaokatiwa bima hadi kikomo kilichochapishwa.</td></tr>'],
];

const madagascarExact = [
  ['CNaPS Pension (1%, capped MGA 2,101,440/mo)', 'Pensheni ya CNaPS (1%, kikomo MGA 2,101,440/mwezi)'],
  ['MGA 2,000 relief each', 'Unafuu wa MGA 2,000 kwa kila mmoja'],
  ["if (empStrip) { empStrip.classList.add('on'); empStrip.innerHTML = '<strong>Jumla ya Gharama ya Mwajiri: ' + fmt(RESULT.totalEmployerCost) + '/month</strong><br>Gross salary + employer CNaPS (13%) ' + fmt(RESULT.employerCNaPS) + '/month on salary up to the MGA 2,101,440 general-regime ceiling.'; }", "if (empStrip) { empStrip.classList.add('on'); empStrip.innerHTML = '<strong>Jumla ya Gharama ya Mwajiri: ' + fmt(RESULT.totalEmployerCost) + '/mwezi</strong><br>Mshahara ghafi + CNaPS ya mwajiri (13%) ' + fmt(RESULT.employerCNaPS) + '/mwezi kwenye mshahara hadi kikomo cha mfumo wa kawaida cha MGA 2,101,440.'; }"],
  ['IRSA before relief', 'IRSA kabla ya unafuu'],
  ['Dependent relief', 'Unafuu wa wategemezi'],
  ['IRSA due', 'IRSA inayodaiwa'],
];

const seychellesExact = [
  ['<p class="f-note">SPF Pension employee contribution (5%) is unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi kabla ya PAYE kuhesabiwa. Employer SPF Pension (5%) is an additional cost shown in the employer chart. No SPF cap — applies to full gross salary.</p>', '<p class="f-note">Mchango wa pensheni wa SPF wa mfanyakazi (5%) unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi kabla ya PAYE kuhesabiwa. Pensheni ya SPF ya mwajiri (5%) ni gharama ya ziada inayoonyeshwa kwenye chati ya mwajiri. Hakuna kikomo cha SPF — hutumika kwenye mshahara ghafi wote.</p>'],
  ['SPF Pension employee contribution (${pct(R.socialRate)})', 'Mchango wa pensheni wa SPF wa mfanyakazi (${pct(R.socialRate)})'],
  ['<tr><td style="width:30%"><span class="src">ITA 2010</span>Income Tax Act</td><td style="color:#6b7280;font-size:8pt">Progressive PAYE on employment income. Monthly brackets administered by SRC. SPF pension contribution unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi.</td></tr>', '<tr><td style="width:30%"><span class="src">ITA 2010</span>Sheria ya Kodi ya Mapato</td><td style="color:#6b7280;font-size:8pt">PAYE ya hatua kwenye mapato ya ajira. Mabanda ya kila mwezi yanasimamiwa na SRC. Mchango wa pensheni wa SPF unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi.</td></tr>'],
  ['<tr><td><span class="src">Pension Act</span>SPF Pension</td><td style="color:#6b7280;font-size:8pt">Total 10% of gross: 5% employer + 5% employee. Administered by the Seychelles Pension Fund (SPF). Due alongside payroll.</td></tr>', '<tr><td><span class="src">Sheria ya Pensheni</span>Pensheni ya SPF</td><td style="color:#6b7280;font-size:8pt">Jumla ni 10% ya ghafi: 5% ya mwajiri + 5% ya mfanyakazi. Inasimamiwa na Seychelles Pension Fund (SPF). Hulipwa pamoja na mishahara.</td></tr>'],
  ['Calculated monthly on gross salary after SPF deduction. Kizingiti kisichotozwa kodi: SCR 8,555.50/month (SCR 102,666/year). Administered by SRC (src.gov.sc).', 'Hukokotolewa kila mwezi kwa mshahara ghafi baada ya punguzo la SPF. Kizingiti kisichotozwa kodi: SCR 8,555.50 kwa mwezi (SCR 102,666 kwa mwaka). Husimamiwa na SRC (src.gov.sc).'],
  ['Social Security Fund (SSF) inatoa mafao ya pensheni, ulemavu, na msaada wa familia. Mwajiriwa na mwajiri wanaweza kulipa 3% kila mmoja ya mshahara ghafi. Mchango huu ni mdogo ukilinganisha na nchi nyingi, lakini unatoa usalama wa msingi kwa wafanyakazi.', 'SSF (Social Security Fund) unatoa mafao ya pensheni, ulemavu, na msaada kwa familia. Mfanyakazi na mwajiri hulipa 5% kila mmoja ya mshahara ghafi. Mchango huu ni wa lazima na unatoa msingi wa hifadhi ya jamii kwa wafanyakazi.'],
  ['<p>SSF (Social Security Fund) ni mfuko wa hifadhi ya jamii. Mwajiriwa na mwajiri wanaweza kulipa 3% kila mmoja ya mshahara ghafi. Mchango wa mwajiriwa unasaidia kulipa pensheni na mafao mengine ya jamii.</p>', '<p>SSF (Social Security Fund) ni mfuko wa hifadhi ya jamii. Mfanyakazi na mwajiri hulipa 5% kila mmoja ya mshahara ghafi. Mchango wa mfanyakazi unasaidia kufadhili pensheni na mafao mengine ya jamii.</p>'],
  ['Mwajiriwa na mwajiri wanaweza kulipa 3% kila mmoja ya mshahara ghafi.', 'Mfanyakazi na mwajiri hulipa 5% kila mmoja ya mshahara ghafi.'],
  ['SPF Pension (employee)', 'Pensheni ya SPF ya mfanyakazi'],
  ['<div><div class="tog-label" id="nssfLabel">SPF Pension</div><div class="tog-rate">5% ya mfanyakazi</div></div>', '<div><div class="tog-label" id="nssfLabel">Pensheni ya SPF</div><div class="tog-rate">5% ya mfanyakazi</div></div>'],
  ['strip.innerHTML = `<strong>Jumla ya Gharama ya Mwajiri: ${fmt(RESULT.totalEmployerCostMonthly)}/mwezi</strong><br>Gross + SPF pension ${fmt(empSocial)}/mwezi (5% employer).`;', 'strip.innerHTML = `<strong>Jumla ya Gharama ya Mwajiri: ${fmt(RESULT.totalEmployerCostMonthly)}/mwezi</strong><br>Ghafi + pensheni ya SPF ${fmt(empSocial)}/mwezi (5% ya mwajiri).`;'],
  ["${R.social > 0 ? row(`SPF Pension (${pct(R.socialRate)})`, fmt(social), 'c-red') : ''}", "${R.social > 0 ? row(`Pensheni ya SPF (${pct(R.socialRate)})`, fmt(social), 'c-red') : ''}"],
  ["labels: ['Halisi', 'PAYE', 'Pensheni ya SPF ya mfanyakazi', 'SPF Pension (employer)']", "labels: ['Halisi', 'PAYE', 'Pensheni ya SPF ya mfanyakazi', 'Pensheni ya SPF ya mwajiri']"],
  ['- SPF Pension employee (${pct(R.socialRate)}): SCR ${Math.round(R.social).toLocaleString()}/mwezi', '- Pensheni ya SPF ya mfanyakazi (${pct(R.socialRate)}): SCR ${Math.round(R.social).toLocaleString()}/mwezi'],
];

const zambiaExact = [
  ['<div><div class="tog-label">NAPSA</div><div class="tog-rate">5% employee — capped K1,708.20/mo</div></div>', '<div><div class="tog-label">NAPSA</div><div class="tog-rate">5% ya mfanyakazi — kikomo K1,708.20/mwezi</div></div>'],
  ['<p class="f-note">NAPSA employee contribution (5%) is capped at K1,708.20 per month. Employer NAPSA (5%) is a separate employer cost and this page applies the same cap for the rate set used here. PAYE is shown on gross employment income.</p>', '<p class="f-note">Mchango wa NAPSA wa mfanyakazi (5%) una kikomo cha K1,708.20 kwa mwezi. NAPSA ya mwajiri (5%) ni gharama tofauti ya mwajiri na ukurasa huu hutumia kikomo hicho hicho kwa seti ya viwango vinavyotumika hapa. PAYE inaonyeshwa kwenye mapato ghafi ya ajira.</p>'],
  ['NAPSA employee contribution (5%, capped K20,498.40)', 'Mchango wa NAPSA wa mfanyakazi (5%, kikomo K20,498.40)'],
  ['<tr><td style="width:30%"><span class="src">ITA</span>Income Tax Act</td><td style="color:#6b7280;font-size:8pt">Progressive PAYE on employment income. Bands per ZRA 2025/26. This calculator applies PAYE to gross employment income.</td></tr>', '<tr><td style="width:30%"><span class="src">ITA</span>Sheria ya Kodi ya Mapato</td><td style="color:#6b7280;font-size:8pt">PAYE ya hatua kwenye mapato ya ajira. Mabanda kulingana na ZRA 2025/26. Kikokotoo hiki hutumia PAYE kwenye mapato ghafi ya ajira.</td></tr>'],
  ['<tr><td><span class="src">NAPSA</span>National Pensions</td><td style="color:#6b7280;font-size:8pt">5% employee + 5% employer. This page uses a K1,708.20/month cap for both employee and employer NAPSA in the rate set shown.</td></tr>', '<tr><td><span class="src">NAPSA</span>Pensheni za Taifa</td><td style="color:#6b7280;font-size:8pt">5% ya mfanyakazi + 5% ya mwajiri. Ukurasa huu hutumia kikomo cha K1,708.20/mwezi kwa NAPSA ya mfanyakazi na ya mwajiri kwenye seti ya viwango iliyoonyeshwa.</td></tr>'],
  ['Zambia inatumia mfumo wa kodi ya maendeleo (progressive tax system), ambao unamaanisha watu wanaopata mapato makubwa zaidi wanalipa asilimia kubwa zaidi ya kodi. Mfumo una vipimo vinne vya kodi, ambapo mapato ya kwanza ya ZMW 57,600 kwa mwaka hayatozi kodi yoyote. Hii ni kutoa mwanya kwa wafanyakazi wa chini.', 'Zambia inatumia mfumo wa kodi ya hatua, ambao unamaanisha watu wanaopata mapato makubwa zaidi hulipa asilimia kubwa zaidi ya kodi. Mfumo una vipimo vinne vya kodi, ambapo mapato ya kwanza ya ZMW 57,600 kwa mwaka hayatozwi kodi yoyote. Hii huwapa nafuu wafanyakazi wa kipato cha chini.'],
  ['National Pension Scheme Authority (NAPSA) ni mfuko wa pensheni wa lazima kwa wafanyakazi wote wa sekta ya umma na binafsi. Mchango wa mwajiriwa ni 5% ya mshahara ghafi, lakini umewekwa kikomo cha ZMW 1,221.80 kwa mwezi (sawa na ZMW 14,661.60 kwa mwaka). Mchango huu muhimu unakatwa kutoka mshahara ghafi kabla ya kuhesabu kodi ya PAYE, kwa hivyo unapunguza kiasi cha kodi unachopaswa kulipa.', 'Mamlaka ya Taifa ya Mpango wa Pensheni (NAPSA) ni mfuko wa pensheni wa lazima kwa wafanyakazi wa sekta ya umma na binafsi. Mchango wa mfanyakazi ni 5% ya mshahara ghafi, ukiwa na kikomo cha ZMW 1,708.20 kwa mwezi (sawa na ZMW 20,498.40 kwa mwaka). Mchango huu hukatwa kutoka mshahara ghafi kabla ya kuhesabu kodi ya PAYE, hivyo hupunguza kiasi cha kodi kinachotozwa.'],
  ['Annual Kodi ya PAYEable Income', 'Mapato ya Mwaka Yanayotozwa PAYE'],
  ['NAPSA (employee)', 'NAPSA ya mfanyakazi'],
  ['<p style="font-size:0.85rem;color:#475569;line-height:1.72;margin-bottom:0;">Kiwango cha juu cha kodi (marginal rate) ni kiwango kinachotumika kwa sehemu ya juu zaidi ya mshahara wako — kwa Zambia, kiwango hiki ni 37.5% kwa wanaopata zaidi ya ZMW 116,400 kwa mwaka. Lakini kiwango halisi (kiwango halisi) ni wastani wa kodi yote unayolipa gawanywa na mshahara wako ghafi. Kwa sababu ya mfumo wa vipimo, kiwango halisi huwa chini sana kuliko kiwango cha juu.</p>', '<p style="font-size:0.85rem;color:#475569;line-height:1.72;margin-bottom:0;">Kiwango cha juu cha kodi ni kiwango kinachotumika kwa sehemu ya juu zaidi ya mshahara wako — kwa Zambia, kiwango hiki ni 37.5% kwa wanaopata zaidi ya ZMW 116,400 kwa mwaka. Lakini kiwango halisi ni wastani wa kodi yote unayolipa gawanywa na mshahara wako ghafi. Kwa sababu ya mfumo wa vipimo, kiwango halisi huwa chini sana kuliko kiwango cha juu.</p>'],
  ['strip.innerHTML = `<strong>Jumla ya Gharama ya Mwajiri: ${fmt(RESULT.totalEmployerCostAnnual)}/mwaka</strong><br>Gross + NAPSA ${fmt(empNapsa)}/mwaka.`;', 'strip.innerHTML = `<strong>Jumla ya Gharama ya Mwajiri: ${fmt(RESULT.totalEmployerCostAnnual)}/mwaka</strong><br>Ghafi + NAPSA ${fmt(empNapsa)}/mwaka.`;'],
  ['<p class="band-note">Calculated annually on gross employment income. NAPSA employee and employer contributions are capped at K1,708.20/mwezi or K20,498.40/mwaka for the rate set used here.</p>', '<p class="band-note">Hukokotolewa kwa mwaka kwenye mapato ghafi ya ajira. Michango ya NAPSA ya mfanyakazi na ya mwajiri ina kikomo cha K1,708.20/mwezi au K20,498.40/mwaka kwa seti ya viwango inayotumiwa hapa.</p>'],
  ['NAPSA (5%, capped)', 'NAPSA (5%, kikomo kimewekwa)'],
];

const cameroonExact = [
  ["Cameroon uses <strong>four progressive annual IRPP bands</strong>, all of which carry positive rates. The first XAF 2,000,000 of assessable income is taxed at 10%, followed by 15%, 25%, and <strong>35% above XAF 5,000,000</strong>. The assessable base on this page is salary after employee CNPS and the fixed XAF 500,000 professional allowance.", "Cameroon hutumia <strong>mabanda manne ya kila mwaka ya IRPP ya hatua</strong>, yote yakiwa na viwango chanya. XAF 2,000,000 za kwanza za mapato yanayokadiriwa hutozwa 10%, zikifuatiwa na 15%, 25%, na <strong>35% juu ya XAF 5,000,000</strong>. Msingi unaokadiriwa kwenye ukurasa huu ni mshahara baada ya CNPS ya mfanyakazi na posho ya kitaaluma ya kudumu ya XAF 500,000."],
  ['Start with annual gross salary, deduct employee CNPS, subtract the XAF 500,000 professional allowance, apply the 4-band IRPP scale, then add CAC at 10% of IRPP. Net annual pay equals gross salary minus CNPS minus IRPP minus CAC.', 'Anza na mshahara ghafi wa mwaka, kata CNPS ya mfanyakazi, ondoa posho ya kitaaluma ya XAF 500,000, tumia skeli ya IRPP ya mabanda 4, kisha ongeza CAC kwa 10% ya IRPP. Mshahara halisi wa mwaka ni mshahara ghafi ukiondoa CNPS, IRPP, na CAC.'],
  ['Yes. Employee CNPS at 4.2% is deducted before IRPP is computed, subject to the statutory cap of XAF 750,000/month. The baseline employer CNPS at 11.2% is shown separately and does not affect take-home pay.', 'Ndiyo. CNPS ya mfanyakazi ya 4.2% hukatwa kabla ya IRPP kuhesabiwa, kwa kuzingatia kikomo cha kisheria cha XAF 750,000 kwa mwezi. CNPS ya msingi ya mwajiri ya 11.2% huonyeshwa kando na haiathiri mshahara halisi.'],
  ['<tr><td><span class="src">Estimate note</span>Payroll scope</td><td style="color:#6b7280;font-size:8pt">This calculator is an annual employee-pay estimate. Verify specialized employer classifications and current filing practice directly with DGI Cameroon and CNPS Cameroon.</td></tr>', '<tr><td><span class="src">Dokezo la makadirio</span>Wigo wa mishahara</td><td style="color:#6b7280;font-size:8pt">Kikokotoo hiki ni makadirio ya malipo ya mwaka ya mfanyakazi. Thibitisha uainishaji maalum wa mwajiri na utaratibu wa sasa wa uwasilishaji moja kwa moja na DGI Cameroon na CNPS Cameroon.</td></tr>'],
  ['Calculate salary to unlock AI analysis on your DGI position and CNPS deductibility.', 'Kokotoa mshahara ili kufungua uchambuzi wa AI kuhusu hali yako ya DGI na upunguzaji wa CNPS kwenye kodi.'],
  ['Applied annually after employee CNPS and the XAF 500,000 professional allowance. CAC adds 10% on top of the computed IRPP.', 'Hukokotolewa kwa mwaka baada ya CNPS ya mfanyakazi na posho ya kitaaluma ya XAF 500,000. CAC huongeza 10% juu ya IRPP iliyokokotolewa.'],
  ["Cameroon's payroll income tax (IRPP) is administered by the <strong>Direction Générale des Impôts (DGI)</strong> and calculated on an <strong>annual basis</strong>. The calculator first deducts employee CNPS, then applies the annual <strong>XAF 500,000 professional allowance</strong>, computes IRPP on the four positive bands, and finally adds <strong>CAC at 10% of IRPP</strong>.", "Kodi ya mishahara ya Cameroon (IRPP) inasimamiwa na <strong>Direction Générale des Impôts (DGI)</strong> na hukokotolewa <strong>kwa msingi wa mwaka</strong>. Kikokotoo hiki hukata kwanza CNPS ya mfanyakazi, kisha hutumia <strong>posho ya kitaaluma ya XAF 500,000 kwa mwaka</strong>, hukokotoa IRPP kwenye mabanda manne yenye viwango chanya, na mwishowe huongeza <strong>CAC ya 10% ya IRPP</strong>."],
  ['Social security contributions are managed by the <strong>Caisse Nationale de Prévoyance Sociale (CNPS)</strong>. Employee pension CNPS is <strong>4.2% of salary</strong> and deductible before IRPP, while the baseline employer CNPS shown on this page is <strong>11.2%</strong>. Both are applied on a capped salary base of <strong>XAF 750,000/month</strong>. Sector-specific accident-at-work premiums are separate and vary by risk group.', 'Michango ya hifadhi ya jamii inasimamiwa na <strong>Caisse Nationale de Prévoyance Sociale (CNPS)</strong>. Pensheni ya CNPS ya mfanyakazi ni <strong>4.2% ya mshahara</strong> na hupunguzwa kabla ya IRPP, huku CNPS ya msingi ya mwajiri iliyoonyeshwa kwenye ukurasa huu ikiwa <strong>11.2%</strong>. Zote mbili hutumika kwenye msingi wa mshahara wenye kikomo cha <strong>XAF 750,000/mwezi</strong>. Ada za ajali kazini kulingana na sekta huwekwa kando na hutofautiana kwa kundi la hatari.'],
  ['Cameroon is part of the CEMAC monetary zone and uses the XAF (Central African CFA franc), fixed to the euro at 655.957. The employer-cost strip on this page is a <strong>baseline</strong> that includes capped employer CNPS only. Verify specialized payroll classifications directly with <a href="https://www.impots.cm">impots.cm</a> and CNPS Cameroon.', 'Cameroon ni sehemu ya ukanda wa fedha wa CEMAC na hutumia XAF (faranga ya CFA ya Afrika ya Kati), iliyofungwa kwa euro kwa kiwango cha 655.957. Kipande cha gharama ya mwajiri kwenye ukurasa huu ni <strong>msingi wa makadirio</strong> kinachojumuisha tu CNPS ya mwajiri yenye kikomo. Thibitisha uainishaji maalum wa mishahara moja kwa moja na <a href="https://www.impots.cm">impots.cm</a> na CNPS Cameroon.'],
  ['10% on the first XAF 2,000,000 of annual assessable income, 15% on XAF 2,000,001–3,000,000, 25% on XAF 3,000,001–5,000,000 and 35% above XAF 5,000,000. This page deducts employee CNPS and the annual XAF 500,000 professional allowance before applying the bands, then adds CAC at 10% of IRPP.', '10% kwa XAF 2,000,000 za kwanza za mapato ya mwaka yanayokadiriwa, 15% kwa XAF 2,000,001–3,000,000, 25% kwa XAF 3,000,001–5,000,000, na 35% juu ya XAF 5,000,000. Ukurasa huu hukata CNPS ya mfanyakazi na posho ya kitaaluma ya mwaka ya XAF 500,000 kabla ya kutumia mabanda, kisha huongeza CAC ya 10% ya IRPP.'],
  ['Yes. Employee CNPS at 4.2% is deducted before IRPP is computed, subject to the statutory cap of XAF 750,000/month. The baseline employer CNPS at 11.2% is shown separately and does not affect mshahara halisi.', 'Ndiyo. CNPS ya mfanyakazi ya 4.2% hukatwa kabla ya IRPP kuhesabiwa, kwa kuzingatia kikomo cha kisheria cha XAF 750,000/mwezi. CNPS ya msingi ya mwajiri ya 11.2% huonyeshwa kando na haiathiri mshahara halisi.'],
  ['Employees pay 4.2% and the baseline employer CNPS shown here is 11.2%, both on a capped salary base of XAF 750,000/month. Additional employer accident-at-work premiums vary by risk group and are not included in the baseline employer estimate.', 'Wafanyakazi hulipa 4.2% na CNPS ya msingi ya mwajiri iliyoonyeshwa hapa ni 11.2%, zote zikitumika kwenye msingi wa mshahara wenye kikomo cha XAF 750,000/mwezi. Ada za ziada za ajali kazini za mwajiri hutofautiana kwa kundi la hatari na hazijajumuishwa kwenye makadirio ya msingi ya mwajiri.'],
  ['Start with ghafi ya mwaka salary, deduct employee CNPS, subtract the XAF 500,000 professional allowance, apply the 4-band IRPP scale, then add CAC at 10% of IRPP. Net annual pay equals gross salary minus CNPS minus IRPP minus CAC.', 'Anza na mshahara ghafi wa mwaka, kata CNPS ya mfanyakazi, ondoa posho ya kitaaluma ya XAF 500,000, tumia skeli ya IRPP ya mabanda 4, kisha ongeza CAC ya 10% ya IRPP. Mshahara halisi wa mwaka ni ghafi ukiondoa CNPS, IRPP, na CAC.'],
  ['Cameroon offers family allowances and deductions for dependents. Married employees and those with children may qualify for reduced tax rates. Overtime pay may also be partially msamaha depending on industry and employment contract.', 'Cameroon hutoa posho za familia na makato kwa wategemezi. Wafanyakazi waliooa au kuolewa na wale wenye watoto wanaweza kustahili viwango vya chini vya kodi. Malipo ya saa za ziada pia yanaweza kuwa na msamaha wa sehemu kulingana na sekta na mkataba wa ajira.'],
  ["Employers pay 11.2% CNPS on top of the employee's gross salary. Total cost to company is gross salary plus the 11.2% employer CNPS contribution. There are no additional employer payroll taxes for most private-sector employees.", 'Waajiri hulipa 11.2% ya CNPS juu ya mshahara ghafi wa mfanyakazi. Jumla ya gharama kwa kampuni ni mshahara ghafi pamoja na mchango wa CNPS wa mwajiri wa 11.2%. Hakuna kodi za ziada za mishahara kwa waajiri kwa wafanyakazi wengi wa sekta binafsi.'],
  ['<tr><td style="width:30%"><span class="src">DGI Cameroun</span>IRPP payroll tax</td><td style="color:#6b7280;font-size:8pt">Progressive IRPP applies after employee CNPS and the annual XAF 500,000 professional allowance. CAC is charged at 10% of IRPP.</td></tr>', '<tr><td style="width:30%"><span class="src">DGI Cameroun</span>Kodi ya mishahara ya IRPP</td><td style="color:#6b7280;font-size:8pt">IRPP ya hatua hutumika baada ya CNPS ya mfanyakazi na posho ya kitaaluma ya mwaka ya XAF 500,000. CAC hutozwa kwa 10% ya IRPP.</td></tr>'],
  ['<tr><td><span class="src">CNPS</span>Social Security</td><td style="color:#6b7280;font-size:8pt">Employee pension is 4.2% and the baseline employer CNPS used here is 11.2%, both on a capped salary base of XAF 750,000/month. Accident-at-work premiums vary by risk group and are not included in the employer baseline.</td></tr>', '<tr><td><span class="src">CNPS</span>Hifadhi ya Jamii</td><td style="color:#6b7280;font-size:8pt">Pensheni ya mfanyakazi ni 4.2% na CNPS ya msingi ya mwajiri inayotumika hapa ni 11.2%, zote zikiwa kwenye msingi wa mshahara wenye kikomo cha XAF 750,000/mwezi. Ada za ajali kazini hutofautiana kwa kundi la hatari na hazijajumuishwa kwenye msingi wa mwajiri.</td></tr>'],
  ['<summary>What is the employer cost of hiring in Cameroon?</summary>', '<summary>Gharama ya mwajiri ya kuajiri Cameroon ni kiasi gani?</summary>'],
  ['<summary>Is this calculator free to use?</summary>', '<summary>Je, kikokotoo hiki ni cha bure kutumia?</summary>'],
  ['<p>Yes. AfroTools provides this Cameroon PAYE calculator completely free with no sign-up required. You can export your results as a PDF report and share them with your employer or accountant.</p>', '<p>Ndiyo. AfroTools hutoa kikokotoo hiki cha PAYE cha Cameroon bila malipo kabisa na bila kuhitaji kujisajili. Unaweza kuhamisha matokeo yako kama ripoti ya PDF na kuyashiriki na mwajiri wako au mhasibu wako.</p>'],
  ['<h2 class="ng-guide-title">How Cameroon Kodi ya PAYE Is Calculated 2025/26</h2>', '<h2 class="ng-guide-title">Jinsi PAYE ya Cameroon Inavyokokotolewa 2025/26</h2>'],
  ['<h3>Cameroon DGI IRPP Mabanda ya Kodi 2025/26 (Annual)</h3>', '<h3>Mabanda ya Kodi ya DGI IRPP ya Cameroon 2025/26 (Mwaka)</h3>'],
  ['<th>Annual Taxable Income (XAF)</th>', '<th>Mapato ya Mwaka Yanayotozwa Kodi (XAF)</th>'],
  ['<span class="eyebrow">Cameroon Tax FAQ</span>', '<span class="eyebrow">Maswali ya Kodi ya Cameroon</span>'],
  ['<summary>What are the Cameroon income tax bands for 2025/26?</summary>', '<summary>Mabanda ya kodi ya mapato ya Cameroon kwa 2025/26 ni yapi?</summary>'],
  ['<summary>Is CNPS deductible from income tax?</summary>', '<summary>Je, CNPS inapunguzwa kutoka kodi ya mapato?</summary>'],
  ['<summary>What is the CNPS contribution rate in Cameroon?</summary>', '<summary>Kiwango cha mchango wa CNPS nchini Cameroon ni kipi?</summary>'],
  ['<summary>How is PAYE calculated in Cameroon?</summary>', '<summary>PAYE ya Cameroon hukokotolewaje?</summary>'],
  ['<summary>What is the CAC (Centimes Additionnels Communaux)?</summary>', '<summary>CAC (Centimes Additionnels Communaux) ni nini?</summary>'],
  ['<p>The CAC is a 10% surcharge on your income tax that goes to local municipalities. If your PAYE tax is XAF 50,000, you pay an additional XAF 5,000 in CAC, making your total tax XAF 55,000.</p>', '<p>CAC ni nyongeza ya 10% juu ya kodi yako ya mapato inayokwenda kwa manispaa za eneo. Ikiwa kodi yako ya PAYE ni XAF 50,000, utalipa XAF 5,000 ya ziada ya CAC, na kufanya jumla ya kodi yako kuwa XAF 55,000.</p>'],
  ['<summary>Are there any tax msamahaions in Cameroon?</summary>', '<summary>Je, kuna misamaha yoyote ya kodi nchini Cameroon?</summary>'],
];

const carExact = [
  ['<span class="eyebrow">Central African Republic Tax FAQ</span>', '<span class="eyebrow">Maswali ya Kodi ya Jamhuri ya Afrika ya Kati</span>'],
  ['<summary>Is CNSS deductible?</summary>', '<summary>Je, CNSS inapunguzwa kwenye kodi?</summary>'],
  ['Social security contributions are split: employees pay <strong>3% CNSS</strong> on gross wages, while employers contribute 18% — totalling 21% of payroll. CNSS covers pensions, family allowances, and occupational risk.', 'Michango ya hifadhi ya jamii imegawanywa hivi: wafanyakazi hulipa <strong>3% ya CNSS</strong> kwenye mishahara ghafi, huku waajiri wakichangia 18% — jumla ya 21% ya mishahara. CNSS inahudumia pensheni, posho za familia, na hatari za kazi.'],
  ['    <tr><td><span class="src">CNSS</span>Social Security</td><td style="color:#6b7280;font-size:8pt">Employee 3% + Employer 18% on gross wages. No ceiling. Employee share is unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi.</td></tr>', '    <tr><td><span class="src">CNSS</span>Hifadhi ya Jamii</td><td style="color:#6b7280;font-size:8pt">3% ya mfanyakazi + 18% ya mwajiri kwenye mishahara ghafi. Hakuna kikomo. Sehemu ya mfanyakazi inakubaliwa kama punguzo kutoka mapato yanayotozwa kodi.</td></tr>'],
  ['The Central African Republic levies <strong>IRPP (Impôt sur le Revenu des Personnes Physiques)</strong> on employment income under a six-band progressive schedule administered by the Direction Générale des Impôts (DGI). Taxable income is annual gross salary minus CNSS contributions. The top marginal rate of 50% applies to annual income above XAF 8,000,000.', 'Jamhuri ya Afrika ya Kati hutoza <strong>IRPP (Impôt sur le Revenu des Personnes Physiques)</strong> kwenye mapato ya ajira chini ya ratiba ya mabanda sita ya hatua inayosimamiwa na Direction Générale des Impôts (DGI). Mapato yanayotozwa kodi ni mshahara ghafi wa mwaka ukiondoa michango ya CNSS. Kiwango cha juu cha ukingo cha 50% hutumika kwa mapato ya mwaka yanayozidi XAF 8,000,000.'],
  ['The Central African Republic levies <strong>IRPP (Impôt sur le Revenu des Personnes Physiques)</strong> on employment income under a six-band progressive schedule administered by the Direction Générale des Impôts (DGI). Mapato yanayotozwa kodi is annual gross salary minus CNSS contributions. The top marginal rate of 50% applies to annual income above XAF 8,000,000.', 'Jamhuri ya Afrika ya Kati hutoza <strong>IRPP (Impôt sur le Revenu des Personnes Physiques)</strong> kwenye mapato ya ajira chini ya ratiba ya mabanda sita ya hatua inayosimamiwa na Direction Générale des Impôts (DGI). Mapato yanayotozwa kodi ni mshahara ghafi wa mwaka ukiondoa michango ya CNSS. Kiwango cha juu cha ukingo cha 50% hutumika kwa mapato ya mwaka yanayozidi XAF 8,000,000.'],
  ["const e=`CAR PAYE: ${Math.round(RESULT.gross).toLocaleString()} XAF gross → ${Math.round(RESULT.netMonthly).toLocaleString()} take-home (${pct(RESULT.effectiveRate)})`;", "const e=`PAYE ya CAR: ${Math.round(RESULT.gross).toLocaleString()} XAF ghafi → ${Math.round(RESULT.netMonthly).toLocaleString()} halisi (${pct(RESULT.effectiveRate)})`;"],
  ['Use the calculator above to compute your monthly net salary and annual tax liability. For employer payroll planning, the tool shows the full employer CNSS cost so you can model total cost of employment (TCE) for budgeting.', 'Tumia kikokotoo hapo juu kukokotoa mshahara wako halisi wa mwezi na wajibu wa kodi wa mwaka. Kwa mipango ya mishahara ya mwajiri, zana hii inaonyesha gharama kamili ya CNSS ya mwajiri ili uweze kuiga jumla ya gharama ya ajira (TCE) kwa ajili ya bajeti.'],
  ['Social security contributions are split: employees pay <strong>3% CNSS</strong> on gross wages, while employers contribute 18% — totalling 21% of payroll. CNSS covers pensions, family allowances, and occupational risk.', 'Michango ya hifadhi ya jamii imegawanywa hivi: wafanyakazi hulipa <strong>3% ya CNSS</strong> kwenye mishahara ghafi, huku waajiri wakichangia 18% — jumla ya 21% ya mishahara. CNSS inahudumia pensheni, posho za familia, na hatari za kazi.'],
  ['    <tr><td><span class="src">CNSS</span>Social Security</td><td style="color:#6b7280;font-size:8pt">Employee 3% + Employer 18% on gross wages. No ceiling. Employee share is unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi.</td></tr>', '    <tr><td><span class="src">CNSS</span>Hifadhi ya Jamii</td><td style="color:#6b7280;font-size:8pt">3% ya mfanyakazi + 18% ya mwajiri kwenye mishahara ghafi. Hakuna kikomo. Sehemu ya mfanyakazi inakubaliwa kama punguzo kutoka mapato yanayotozwa kodi.</td></tr>'],
  ['<p style="font-size:.78rem;color:#333"><strong>2025/26:</strong> DGI IRPP: 0% on XAF 0–200k/yr, 10% on 200k–500k, 15% on 500k–1M, 25% on 1M–3M, 40% on 3M–8M, 50% above 8M. CNSS 21% total (3% employee + 18% employer), no cap. Employee contribution is tax-deductible.</p>', '<p style="font-size:.78rem;color:#333"><strong>2025/26:</strong> DGI IRPP: 0% kwa XAF 0–200k/mwaka, 10% kwa 200k–500k, 15% kwa 500k–1M, 25% kwa 1M–3M, 40% kwa 3M–8M, na 50% juu ya 8M. CNSS ni jumla ya 21% (3% ya mfanyakazi + 18% ya mwajiri), bila kikomo. Mchango wa mfanyakazi unapunguzwa kwenye kodi.</p>'],
  ['<button onclick="setChart(\'employer\',this)" style="padding:6px 14px;font-size:.7rem;font-weight:700;border:1.5px solid #ddd;background:transparent;border-radius:5px;cursor:pointer;color:#666">Employer</button>', '<button onclick="setChart(\'employer\',this)" style="padding:6px 14px;font-size:.7rem;font-weight:700;border:1.5px solid #ddd;background:transparent;border-radius:5px;cursor:pointer;color:#666">Mwajiri</button>'],
  ['<p>Yes — employee\'s 3% CNSS is fully deductible from gross before tax. Reduces taxable income. Employer\'s 18% is a separate cost.</p>', '<p>Ndiyo — 3% ya CNSS ya mfanyakazi inapunguzwa kikamilifu kutoka ghafi kabla ya kodi. Hupunguza mapato yanayotozwa kodi. Asilimia 18% ya mwajiri ni gharama tofauti.</p>'],
  ["+ '  <div class=\"badge\">DGI 2025/26 \\u00b7 IRPP General Tax Code</div>'", "+ '  <div class=\"badge\">DGI 2025/26 \\u00b7 Kanuni ya Jumla ya Kodi ya IRPP</div>'"],
  ["+ (R.cnss > 0 ? '    <tr><td style=\"padding-left:14px;color:#4b5563\">CNSS employee contribution (3%)</td><td class=\"num red\">(XAF ' + Math.round(R.cnss).toLocaleString() + ')</td></tr>' : '')", "+ (R.cnss > 0 ? '    <tr><td style=\"padding-left:14px;color:#4b5563\">Mchango wa CNSS wa mfanyakazi (3%)</td><td class=\"num red\">(XAF ' + Math.round(R.cnss).toLocaleString() + ')</td></tr>' : '')"],
  ["+ (bandRows || '<tr><td colspan=\"2\" style=\"color:#94A3B8;padding-left:14px\">Income in 0% band \\u2014 no PAYE due</td></tr>')", "+ (bandRows || '<tr><td colspan=\"2\" style=\"color:#94A3B8;padding-left:14px\">Mapato yako yako kwenye bendi ya 0% \\u2014 hakuna PAYE inayodaiwa</td></tr>')"],
  ["+ (R.cnss > 0 ? '<tr><td>CNSS employee contribution (3%)</td><td class=\"num red\">(XAF ' + Math.round(R.cnss).toLocaleString() + ')</td></tr>' : '')", "+ (R.cnss > 0 ? '<tr><td>Mchango wa CNSS wa mfanyakazi (3%)</td><td class=\"num red\">(XAF ' + Math.round(R.cnss).toLocaleString() + ')</td></tr>' : '')"],
  ["+ '    <tr><td>CNSS ya Mwajiri contribution (18%, no cap)</td><td class=\"num red\">XAF ' + Math.round(R.empCNSS).toLocaleString() + '</td></tr>'", "+ '    <tr><td>CNSS ya mwajiri (18%, bila kikomo)</td><td class=\"num red\">XAF ' + Math.round(R.empCNSS).toLocaleString() + '</td></tr>'"],
  ["+ '    <tr><td style=\"width:30%\"><span class=\"src\">General Tax Code</span>DGI IRPP</td><td style=\"color:#6b7280;font-size:8pt\">Progressive 6-band tax on employment income. Annual bands: 0% \\u2264200k, 10% 200k\\u2013500k, 15% 500k\\u20131M, 25% 1M\\u20133M, 40% 3M\\u20138M, 50% above 8M XAF/yr.</td></tr>'", "+ '    <tr><td style=\"width:30%\"><span class=\"src\">Kanuni ya Jumla ya Kodi</span>DGI IRPP</td><td style=\"color:#6b7280;font-size:8pt\">Kodi ya hatua ya mabanda 6 kwenye mapato ya ajira. Mabanda ya mwaka: 0% hadi 200k, 10% kwa 200k–500k, 15% kwa 500k–1M, 25% kwa 1M–3M, 40% kwa 3M–8M, na 50% juu ya 8M XAF kwa mwaka.</td></tr>'"],
  ["document.getElementById('resGross').textContent=`Ghafi: ${fmt(e)}/mo · ${fmt(l)}/yr`", "document.getElementById('resGross').textContent=`Ghafi: ${fmt(e)}/mwezi · ${fmt(l)}/mwaka`"],
  ["document.getElementById('employerStrip').innerHTML=`<strong>Gharama ya Mwajiri: ${fmt(RESULT.totalEmployerCostMonthly)}/mo</strong><br>Gross + CNSS ${fmt(a)}/mo`", "document.getElementById('employerStrip').innerHTML=`<strong>Gharama ya Mwajiri: ${fmt(RESULT.totalEmployerCostMonthly)}/mwezi</strong><br>Ghafi + CNSS ${fmt(a)}/mwezi`"],
  ['<p style="font-size:0.85rem;color:#475569;line-height:1.65;margin-bottom:0;">The Central African Republic levies <strong>IRPP (Impôt sur le Revenu des Personnes Physiques)</strong> on employment income under a six-band progressive schedule administered by the Direction Générale des Impôts (DGI). Mapato yanayotozwa kodi is ghafi ya mwaka salary minus CNSS contributions. The top marginal rate of 50% applies to annual income above XAF 8,000,000.</p>', '<p style="font-size:0.85rem;color:#475569;line-height:1.65;margin-bottom:0;">Jamhuri ya Afrika ya Kati hutoza <strong>IRPP (Impôt sur le Revenu des Personnes Physiques)</strong> kwenye mapato ya ajira chini ya ratiba ya mabanda sita ya hatua inayosimamiwa na Direction Générale des Impôts (DGI). Mapato yanayotozwa kodi ni mshahara ghafi wa mwaka ukiondoa michango ya CNSS. Kiwango cha juu cha ukingo cha 50% hutumika kwa mapato ya mwaka yanayozidi XAF 8,000,000.</p>'],
  ['<p>Six annual bands: 0% on XAF 0–200k; 10% on 200k–500k; 15% on 500k–1M; 25% on 1M–3M; 40% on 3M–8M; 50% above 8M annually. Applied to taxable income after CNSS deduction.</p>', '<p>Mabanda sita ya mwaka: 0% kwa XAF 0–200k; 10% kwa 200k–500k; 15% kwa 500k–1M; 25% kwa 1M–3M; 40% kwa 3M–8M; na 50% juu ya 8M kwa mwaka. Hutumika kwa mapato yanayotozwa kodi baada ya punguzo la CNSS.</p>'],
  ["+ '    <tr><td style=\"width:30%\"><span class=\"src\">Kanuni ya Jumla ya Kodi</span>DGI IRPP</td><td style=\"color:#6b7280;font-size:8pt\">Progressive 6-band tax on employment income. Annual bands: 0% \\u2264200k, 10% 200k\\u2013500k, 15% 500k\\u20131M, 25% 1M\\u20133M, 40% 3M\\u20138M, 50% above 8M XAF/yr.</td></tr>'", "+ '    <tr><td style=\"width:30%\"><span class=\"src\">Kanuni ya Jumla ya Kodi</span>DGI IRPP</td><td style=\"color:#6b7280;font-size:8pt\">Kodi ya hatua ya mabanda 6 kwenye mapato ya ajira. Mabanda ya mwaka: 0% hadi 200k, 10% kwa 200k–500k, 15% kwa 500k–1M, 25% kwa 1M–3M, 40% kwa 3M–8M, na 50% juu ya 8M XAF kwa mwaka.</td></tr>'"],
  ['<p style="font-size:.88rem;color:rgba(255,255,255,.45);max-width:560px">DGI IRPP progressive (0%–50%), CNSS 3% + 18%. XAF CFA franc. Monthly and annual calculations for CAR employment.</p>', '<p style="font-size:.88rem;color:rgba(255,255,255,.45);max-width:560px">IRPP ya DGI ya hatua (0%–50%), CNSS 3% + 18%. Faranga ya CFA ya Afrika ya Kati (XAF). Hesabu za mwezi na mwaka kwa ajira ya CAR.</p>'],
  ['<strong>Disclaimer:</strong> Kwa taarifa tu. Not tax advice. Verify with DGI.', '<strong>Kanusho:</strong> Kwa taarifa tu. Si ushauri wa kodi. Thibitisha na DGI.'],
];

const coteDivoireExact = [
  ['RICF is deducted from the impôt brut based on the number of family parts. If you are unsure, leave the default at 1 part.', 'RICF hukatwa kutoka impôt brut kulingana na idadi ya sehemu za familia. Kama huna uhakika, acha chaguo-msingi la sehemu 1.'],
  ['Employee CNPS retirement contribution (6.3%) is deducted before the ITS bands are applied. Employer-side payroll costs vary by sector because the accident-at-work rate ranges from 2% to 5%.', 'Mchango wa pensheni wa CNPS wa mfanyakazi (6.3%) hukatwa kabla ya mabanda ya ITS kutumika. Gharama za mishahara za upande wa mwajiri hutofautiana kwa sekta kwa sababu kiwango cha ajali kazini huanzia 2% hadi 5%.'],
  ['The employer estimate shown here uses 7.7% retirement, 5% family benefits, 0.75% maternity and a default 2% accident-at-work rate. Higher-risk sectors can pay more.', 'Makadirio ya mwajiri yanayoonyeshwa hapa yanatumia 7.7% ya pensheni, 5% ya mafao ya familia, 0.75% ya uzazi, na kiwango cha msingi cha 2% cha ajali kazini. Sekta zenye hatari kubwa zinaweza kulipa zaidi.'],
  ['The impôt brut is Imehesabiwa kwa mwezi kwa mapato yanayotozwa kodi after employee CNPS. The final ITS payable equals impôt brut minus the RICF family reduction.', 'Impôt brut hukokotolewa kila mwezi kwa mapato yanayotozwa kodi baada ya CNPS ya mfanyakazi. ITS ya mwisho inayolipwa ni impôt brut ukiondoa punguzo la familia la RICF.'],
  ['Social security is managed by the <strong>Caisse Nationale de Prévoyance Sociale (CNPS)</strong>. Employees contribute <strong>6.3% of gross salary</strong> for retirement, and that amount is deducted before the ITS bands are applied. Employer-side social costs are not a single flat statutory rate because the accident-at-work component varies by sector from <strong>2% to 5%</strong>.', 'Hifadhi ya jamii inasimamiwa na <strong>Caisse Nationale de Prévoyance Sociale (CNPS)</strong>. Wafanyakazi huchangia <strong>6.3% ya mshahara ghafi</strong> kwa pensheni, na kiasi hicho hukatwa kabla ya mabanda ya ITS kutumika. Gharama za kijamii za upande wa mwajiri si kiwango kimoja cha kudumu kwa sababu kipengele cha ajali kazini hutofautiana kwa sekta kutoka <strong>2% hadi 5%</strong>.'],
  ['The monthly impôt brut bands are 0% on XOF 0–75,000, 16% on XOF 75,001–240,000, 21% on XOF 240,001–800,000, 24% on XOF 800,001–2,400,000, 28% on XOF 2,400,001–8,000,000 and 32% above XOF 8,000,000. The final ITS payable is the impôt brut minus the RICF family reduction.', 'Mabanda ya kila mwezi ya impôt brut ni 0% kwa XOF 0–75,000, 16% kwa XOF 75,001–240,000, 21% kwa XOF 240,001–800,000, 24% kwa XOF 800,001–2,400,000, 28% kwa XOF 2,400,001–8,000,000, na 32% juu ya XOF 8,000,000. ITS ya mwisho inayolipwa ni impôt brut ukiondoa punguzo la familia la RICF.'],
  ['Yes. The employee CNPS retirement contribution of 6.3% is deducted from gross salary before the ITS bands are applied. The calculator then applies the official RICF family reduction based on the number of family parts selected.', 'Ndiyo. Mchango wa pensheni wa CNPS wa mfanyakazi wa 6.3% hukatwa kutoka mshahara ghafi kabla ya mabanda ya ITS kutumika. Kisha kikokotoo hutumia punguzo rasmi la familia la RICF kulingana na idadi ya sehemu za familia zilizochaguliwa.'],
  ["Employers must withhold payroll tax and employee CNPS on an ongoing basis. Remittance practice depends on the employer's filing obligations, so you should confirm your exact schedule directly with DGI and CNPS Côte d'Ivoire.", 'Waajiri lazima wakate kodi ya mishahara na CNPS ya mfanyakazi kwa msingi unaoendelea. Utaratibu wa uwasilishaji hutegemea wajibu wa mwajiri wa kuwasilisha mafaili, hivyo unapaswa kuthibitisha ratiba yako halisi moja kwa moja na DGI pamoja na CNPS Côte d\'Ivoire.'],
  ["Côte d'Ivoire uses a monthly computation. First, employee CNPS at 6.3% is deducted from gross salary. Next, the impôt brut is computed using the official ITS bands, and finally the RICF family reduction is deducted. Halisi pay equals gross minus CNPS minus the resulting ITS.", 'Côte d\'Ivoire hutumia hesabu ya kila mwezi. Kwanza, CNPS ya mfanyakazi ya 6.3% hukatwa kutoka mshahara ghafi. Kisha impôt brut hukokotolewa kwa kutumia mabanda rasmi ya ITS, na mwishowe punguzo la familia la RICF hukatwa. Mshahara halisi ni ghafi ukiondoa CNPS na ITS inayobaki.'],
  ["Côte d'Ivoire's payroll income tax, the <strong>Impôt sur les Traitements et Salaires (ITS)</strong>, is administered by the <strong>Direction Générale des Impôts (DGI)</strong> and calculated on a <strong>monthly basis</strong>. The employee's gross monthly salary is first reduced by the employee CNPS retirement contribution of 6.3%, then the official <strong>impôt brut</strong> bands are applied before subtracting the <strong>Réduction d'Impôt pour Charges de Famille (RICF)</strong>.", "Kodi ya mapato ya mishahara ya Côte d'Ivoire, yaani <strong>Impôt sur les Traitements et Salaires (ITS)</strong>, husimamiwa na <strong>Direction Générale des Impôts (DGI)</strong> na hukokotolewa <strong>kila mwezi</strong>. Mshahara ghafi wa mwezi wa mfanyakazi hupunguzwa kwanza kwa mchango wa pensheni wa CNPS wa 6.3%, kisha hutumika mabanda rasmi ya <strong>impôt brut</strong> kabla ya kuondoa <strong>Réduction d'Impôt pour Charges de Famille (RICF)</strong>."],
  ['The official monthly impôt brut bands start with the first <strong>XOF 75,000</strong> msamaha and then rise through <strong>16%, 21%, 24%, 28%</strong> and <strong>32%</strong>. The final ITS payable can be reduced materially by the RICF schedule, which depends on the taxpayer\'s number of family parts.', 'Mabanda rasmi ya kila mwezi ya impôt brut huanza na msamaha wa kwanza wa <strong>XOF 75,000</strong> kisha hupanda kupitia <strong>16%, 21%, 24%, 28%</strong> na <strong>32%</strong>. ITS ya mwisho inayolipwa inaweza kupunguzwa kwa kiasi kikubwa na ratiba ya RICF, ambayo hutegemea idadi ya sehemu za familia za mlipakodi.'],
  ['The Caisse Nationale de Prévoyance Sociale (CNPS) is the statutory social-security scheme. On the employee side, retirement CNPS is 6.3% of gross salary. Employer-side social costs vary because the accident-at-work rate depends on sector risk.', 'Caisse Nationale de Prévoyance Sociale (CNPS) ni mpango wa kisheria wa hifadhi ya jamii. Kwa upande wa mfanyakazi, CNPS ya pensheni ni 6.3% ya mshahara ghafi. Gharama za kijamii za mwajiri hutofautiana kwa sababu kiwango cha ajali kazini hutegemea hatari ya sekta.'],
  ["<summary>Is the AfroTools Côte d'Ivoire PAYE calculator free?</summary>", "<summary>Je, kikokotoo cha PAYE cha AfroTools cha Côte d'Ivoire ni cha bure?</summary>"],
  ["<p>Yes. The AfroTools Côte d'Ivoire PAYE calculator is free to use and includes real-time ITS estimation, CNPS deductions, RICF family reduction, employer-cost guidance, charts, AI analysis, and PDF summaries.</p>", "<p>Ndiyo. Kikokotoo cha PAYE cha AfroTools cha Côte d'Ivoire ni cha bure kutumia na kinajumuisha makadirio ya ITS ya papo hapo, makato ya CNPS, punguzo la familia la RICF, mwongozo wa gharama ya mwajiri, chati, uchambuzi wa AI, na muhtasari wa PDF.</p>"],
  ["<h2 class=\"ng-guide-title\">How Côte d'Ivoire Kodi ya PAYE Is Calculated 2025/26</h2>", "<h2 class=\"ng-guide-title\">Jinsi PAYE ya Côte d'Ivoire Inavyokokotolewa 2025/26</h2>"],
  ["<span class=\"eyebrow\">Côte d'Ivoire Tax FAQ</span>", "<span class=\"eyebrow\">Maswali ya Kodi ya Côte d'Ivoire</span>"],
  ["<summary>What are the Côte d'Ivoire ITS bands for 2025?</summary>", "<summary>Mabanda ya ITS ya Côte d'Ivoire kwa 2025 ni yapi?</summary>"],
  ['<summary>Is CNPS contribution unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi?</summary>', '<summary>Je, mchango wa CNPS unapunguzwa kutoka mapato yanayotozwa kodi?</summary>'],
  ["<summary>What is CNPS in Côte d'Ivoire?</summary>", "<summary>CNPS ni nini nchini Côte d'Ivoire?</summary>"],
  ['<summary>When must employers remit payroll deductions?</summary>', '<summary>Waajiri wanapaswa kuwasilisha makato ya mishahara lini?</summary>'],
  ["<summary>How is PAYE calculated in Côte d'Ivoire?</summary>", "<summary>PAYE ya Côte d'Ivoire hukokotolewaje?</summary>"],
  ["<summary>What is the Kizingiti kisichotozwa kodi in Côte d'Ivoire?</summary>", "<summary>Kizingiti kisichotozwa kodi nchini Côte d'Ivoire ni kipi?</summary>"],
  ["<summary>What is the employer cost estimate in Côte d'Ivoire?</summary>", "<summary>Makadirio ya gharama ya mwajiri nchini Côte d'Ivoire ni yapi?</summary>"],
  ['<p>The first XOF 75,000 of monthly taxable income is taxed at 0% before the RICF family reduction is applied. Depending on family parts, the final ITS can be reduced further or eliminated at lower income levels.</p>', '<p>XOF 75,000 za kwanza za mapato ya mwezi yanayotozwa kodi hutozwa 0% kabla ya punguzo la familia la RICF kutumika. Kulingana na idadi ya sehemu za familia, ITS ya mwisho inaweza kupunguzwa zaidi au kuondolewa kabisa kwenye viwango vya chini vya mapato.</p>'],
  ['<p>This page shows a baseline employer social-cost estimate using 7.7% retirement, 5% family benefits, 0.75% maternity and a default 2% accident-at-work rate. Some sectors pay a higher accident-at-work rate, so actual employer cost can be higher than the baseline shown.</p>', '<p>Ukurasa huu unaonyesha makadirio ya msingi ya gharama za kijamii za mwajiri kwa kutumia 7.7% ya pensheni, 5% ya mafao ya familia, 0.75% ya uzazi, na kiwango cha msingi cha 2% cha ajali kazini. Baadhi ya sekta hulipa kiwango cha juu zaidi cha ajali kazini, hivyo gharama halisi ya mwajiri inaweza kuwa juu kuliko msingi ulioonyeshwa.</p>'],
];

const gabonExact = [
  ['<h2 class="ng-guide-title">How Gabon IRPP Tax Is Calculated 2025/26</h2>', '<h2 class="ng-guide-title">Jinsi Kodi ya IRPP ya Gabon Inavyokokotolewa 2025/26</h2>'],
  ['<span class="eyebrow">Gabon Tax FAQ</span>', '<span class="eyebrow">Maswali ya Kodi ya Gabon</span>'],
  ['<summary>Is CNSS contribution deductible from IRPP taxable income?</summary>', '<summary>Je, mchango wa CNSS unapunguzwa kutoka mapato ya IRPP yanayotozwa kodi?</summary>'],
  ['<summary>What is CNSS in Gabon?</summary>', '<summary>CNSS ni nini nchini Gabon?</summary>'],
  ['<summary>How is secondary employment taxed in Gabon?</summary>', '<summary>Ajira ya pili hutozwa kodi vipi nchini Gabon?</summary>'],
  ['<summary>What is the total employer cost in Gabon?</summary>', '<summary>Jumla ya gharama ya mwajiri nchini Gabon ni kiasi gani?</summary>'],
  ['<summary>When must employers remit IRPP and CNSS in Gabon?</summary>', '<summary>Waajiri wanapaswa kuwasilisha IRPP na CNSS nchini Gabon lini?</summary>'],
  ["Gabon's employment income tax (Impôt sur le Revenu des Personnes Physiques — IRPP) is administered by the <strong>Direction Générale des Impôts (DGI)</strong> and assessed on an <strong>annual basis</strong>. Employers withhold during the year. The employee's mandatory CNSS contribution is deducted from gross salary, the annual taxable income is rounded down to the lower thousand francs, then divided by the <strong>family quotient</strong> before Article 174's progressive barème is applied.", "Kodi ya mapato ya ajira ya Gabon (Impôt sur le Revenu des Personnes Physiques — IRPP) husimamiwa na <strong>Direction Générale des Impôts (DGI)</strong> na hutathminiwa <strong>kwa msingi wa mwaka</strong>. Waajiri hukata wakati wa mwaka. Mchango wa lazima wa CNSS wa mfanyakazi hukatwa kutoka mshahara ghafi, mapato ya mwaka yanayotozwa kodi huzungushwa chini hadi maelfu ya faranga ya karibu, kisha hugawanywa kwa <strong>family quotient</strong> kabla ya barème ya hatua ya Kifungu cha 174 kutumika."],
  ['Yes. In this standard payroll model, the employee\'s 2.5% CNSS contribution is deducted from gross income before the annual IRPP calculation. The employer CNSS contribution is a separate employer cost and does not reduce employee take-home pay.', 'Ndiyo. Katika muundo huu wa kawaida wa mishahara, mchango wa CNSS wa 2.5% wa mfanyakazi hukatwa kutoka mapato ghafi kabla ya hesabu ya IRPP ya mwaka. Mchango wa CNSS wa mwajiri ni gharama tofauti ya mwajiri na haupunguzi mshahara halisi wa mfanyakazi.'],
  ['Yes. In this standard payroll model, the employee\'s 2.5% CNSS contribution is deducted from gross income before the annual IRPP calculation. The employer CNSS contribution is a separate employer cost and does not reduce employee mshahara halisi.', 'Ndiyo. Katika muundo huu wa kawaida wa mishahara, mchango wa CNSS wa 2.5% wa mfanyakazi hukatwa kutoka mapato ghafi kabla ya hesabu ya IRPP ya mwaka. Mchango wa CNSS wa mwajiri ni gharama tofauti ya mwajiri na haupunguzi mshahara halisi wa mfanyakazi.'],
  ['2.5% employee — tax-deductible', '2.5% ya mfanyakazi — inapunguzwa kwenye kodi'],
  ['Flat 30% no deductions', '30% ya moja kwa moja bila makato'],
  ['CNSS employee contribution (2.5%) is deducted before IRPP in this model. The calculator also applies the standard Gabon family quotient for single or married households with up to 6 dependent children. CNSS DTS guidance states contributions are declared on a plafonné remuneration base.', 'Katika modeli hii, mchango wa CNSS wa mfanyakazi (2.5%) hukatwa kabla ya IRPP. Kikokotoo pia kinatumia mgawo wa kawaida wa familia wa Gabon kwa kaya za mtu mmoja au waliooa/kuolewa zenye hadi watoto 6 wanaotegemewa. Mwongozo wa CNSS DTS unaeleza kuwa michango hutangazwa kwa msingi wa malipo yenye kikomo (plafonnée).'],
  ['Monthly withholding here equals one-twelfth of the annual Article 174 IRPP after applying the standard family quotient. Mapato yanayotozwa kodi is modeled as gross salary minus employee CNSS. Secondary employment remains a separate flat-withholding site assumption.', 'Ukataji wa mwezi hapa ni sawa na sehemu moja ya kumi na mbili ya IRPP ya mwaka ya Kifungu cha 174 baada ya kutumia mgawo wa kawaida wa familia. Mapato yanayotozwa kodi yanakokotolewa kama mshahara ghafi ukiondoa CNSS ya mfanyakazi. Ajira ya pili hubaki kuwa dhana tofauti ya ukataji wa moja kwa moja kwenye tovuti hii.'],
  ['2.5% of gross (tax-deductible)', '2.5% ya ghafi (inapunguzwa kwenye kodi)'],
  ['16.6% of gross (page model)', '16.6% ya ghafi (modeli ya ukurasa)'],
  ['Social security in Gabon is managed by the <strong>Caisse Nationale de Sécurité Sociale (CNSS)</strong>. This page models employee CNSS at <strong>2.5% of gross salary</strong> and employer CNSS at <strong>16.6%</strong>, with the employee share deducted before IRPP. Official CNSS DTS guidance also states that the remuneration base is <strong>plafonnée</strong>, so employers should confirm the current ceiling and any branch-specific rules directly with CNSS.', 'Hifadhi ya jamii nchini Gabon inasimamiwa na <strong>Caisse Nationale de Sécurité Sociale (CNSS)</strong>. Ukurasa huu unaonyesha CNSS ya mfanyakazi kuwa <strong>2.5% ya mshahara ghafi</strong> na CNSS ya mwajiri kuwa <strong>16.6%</strong>, huku sehemu ya mfanyakazi ikikatwa kabla ya IRPP. Mwongozo rasmi wa CNSS DTS pia unaeleza kuwa msingi wa malipo ni <strong>plafonnée</strong>, hivyo waajiri wanapaswa kuthibitisha kikomo cha sasa na sheria zozote maalum za tawi moja kwa moja na CNSS.'],
  ['The Caisse Nationale de Sécurité Sociale (CNSS) is Gabon\'s mandatory social security body covering pension, family allowances, and occupational risk. This page models employee CNSS at 2.5% and employer CNSS at 16.6%, but official CNSS DTS guidance also states that remuneration is declared on a plafonnée base, so employers should confirm the current ceiling and branch mix directly with CNSS.', 'Caisse Nationale de Sécurité Sociale (CNSS) ni shirika la lazima la hifadhi ya jamii la Gabon linaloshughulikia pensheni, posho za familia, na hatari za kazi. Ukurasa huu unaonyesha CNSS ya mfanyakazi kuwa 2.5% na ya mwajiri kuwa 16.6%, lakini mwongozo rasmi wa CNSS DTS pia unaeleza kuwa malipo hutangazwa kwa msingi wa plafonnée, hivyo waajiri wanapaswa kuthibitisha kikomo cha sasa na muundo wa matawi moja kwa moja na CNSS.'],
  ['CNSS employee contribution (2.5%) is deducted before IRPP in this model. Official CNSS DTS guidance states that declared remuneration is plafonnée, so employers should confirm the current ceiling and branch rules directly with CNSS.', 'Katika modeli hii, mchango wa CNSS wa mfanyakazi (2.5%) hukatwa kabla ya IRPP. Mwongozo rasmi wa CNSS DTS unaeleza kuwa malipo yanayotangazwa ni ya plafonnée, hivyo waajiri wanapaswa kuthibitisha kikomo cha sasa na sheria za tawi moja kwa moja na CNSS.'],
];

const guineaExact = [
  ['Calculated monthly on taxable salary after deduction of mandatory social-security contributions allowed under Article 58 of the CGI. Kizingiti kisichotozwa kodi: GNF 1,000,000/month.', 'Hukokotolewa kila mwezi kwa mshahara unaotozwa kodi baada ya kuondoa michango ya lazima ya hifadhi ya jamii inayoruhusiwa chini ya Kifungu cha 58 cha CGI. Kizingiti kisichotozwa kodi: GNF 1,000,000 kwa mwezi.'],
  ["Guinea's CGI applies six progressive monthly bands: 0% on first GNF 1,000,000; 5% on GNF 1,000,001–3,000,000; 8% on GNF 3,000,001–5,000,000; 10% on GNF 5,000,001–10,000,000; 15% on GNF 10,000,001–20,000,000; and 20% above GNF 20,000,000/month. Bands are applied to taxable salary after deduction of mandatory social insurance.", 'CGI ya Guinea hutumia mabanda sita ya kila mwezi ya hatua: 0% kwa GNF 1,000,000 za kwanza; 5% kwa GNF 1,000,001–3,000,000; 8% kwa GNF 3,000,001–5,000,000; 10% kwa GNF 5,000,001–10,000,000; 15% kwa GNF 10,000,001–20,000,000; na 20% juu ya GNF 20,000,000 kwa mwezi. Mabanda hutumika kwa mshahara unaotozwa kodi baada ya kuondoa bima ya jamii ya lazima.'],
  ['The Guinean CGI allows deduction of mandatory social insurance from taxable salary. Michango ya CNSS hukokotolewa juu ya mshahara unaostahili kuchangiwa, with an official floor of GNF 550,000 and ceiling of GNF 2,500,000. This calculator shows employer CNSS separately and excludes the separate 6% versement forfaitaire sur les salaires from employer cost.', 'CGI ya Guinea inaruhusu kuondoa bima ya jamii ya lazima kutoka mshahara unaotozwa kodi. Michango ya CNSS hukokotolewa juu ya mshahara unaostahili kuchangiwa, ikiwa na kiwango cha chini rasmi cha GNF 550,000 na kikomo cha GNF 2,500,000. Kikokotoo hiki kinaonyesha CNSS ya mwajiri kando na hakijumuishi tozo tofauti ya 6% ya versement forfaitaire sur les salaires katika gharama ya mwajiri.'],
  ['5% of covered salary', '5% ya mshahara unaostahili kuchangiwa'],
  ['18% of covered salary', '18% ya mshahara unaostahili kuchangiwa'],
  ['CNSS contributions use salary subject to cotisation, with an official floor of GNF 550,000 and ceiling of GNF 2,500,000. Employer cost shown here excludes the separate 6% versement forfaitaire sur les salaires.', 'Michango ya CNSS hutumia mshahara unaostahili kuchangiwa, ikiwa na kiwango cha chini rasmi cha GNF 550,000 na kikomo cha GNF 2,500,000. Gharama ya mwajiri iliyoonyeshwa hapa haijumuishi tozo tofauti ya 6% ya versement forfaitaire sur les salaires.'],
  ['Social security is managed by the <strong>Caisse Nationale de Sécurité Sociale (CNSS)</strong>. The official contribution basis is capped, with a floor of <strong>GNF 550,000</strong> and ceiling of <strong>GNF 2,500,000</strong> for salary subject to cotisation. This calculator uses the current standard payroll split of <strong>5%</strong> employee and <strong>18%</strong> employer on that covered salary and deducts the employee portion before computing tax, consistent with Article 58 of the CGI.', 'Hifadhi ya jamii inasimamiwa na <strong>Caisse Nationale de Sécurité Sociale (CNSS)</strong>. Msingi rasmi wa michango una kikomo, ukiwa na kiwango cha chini cha <strong>GNF 550,000</strong> na kikomo cha <strong>GNF 2,500,000</strong> kwa mshahara unaostahili kuchangiwa. Kikokotoo hiki kinatumia mgawanyo wa sasa wa kawaida wa mishahara wa <strong>5%</strong> kwa mfanyakazi na <strong>18%</strong> kwa mwajiri kwenye mshahara huo unaostahili, na hukata sehemu ya mfanyakazi kabla ya kukokotoa kodi, sambamba na Kifungu cha 58 cha CGI.'],
  ['Yes. Article 58 of the CGI allows deduction of employees\' mandatory social-security contributions from taxable salary before calculating the salary tax. This calculator therefore deducts the employee CNSS contribution first, then applies the Article 63 band table.', 'Ndiyo. Kifungu cha 58 cha CGI kinaruhusu kuondoa michango ya lazima ya hifadhi ya jamii ya wafanyakazi kutoka mshahara unaotozwa kodi kabla ya kukokotoa kodi ya mishahara. Kwa hiyo kikokotoo hiki hukata kwanza mchango wa CNSS wa mfanyakazi, kisha hutumia jedwali la mabanda la Kifungu cha 63.'],
  ['No. Guinea does not have a Skills Development Levy (SDL) or Workers Compensation Fund (WCF). The only mandatory payroll levies are the employee CNSS contribution (5%) and the employer CNSS contribution (18%). This makes the employer cost structure simpler than in many other African countries.', 'Hapana. Guinea haina Skills Development Levy (SDL) wala Workers Compensation Fund (WCF). Tozo za lazima za mishahara ni mchango wa CNSS wa mfanyakazi (5%) na mchango wa CNSS wa mwajiri (18%) pekee. Hii inafanya muundo wa gharama za mwajiri kuwa rahisi kuliko katika nchi nyingi nyingine za Afrika.'],
  ['strip.innerHTML = `<strong>Jumla ya Gharama ya Mwajiri: ${fmt(RESULT.totalEmployerCostMonthly)}/month</strong><br>Gross + CNSS employer ${fmt(empSocial)}/mo (18% on covered salary). Excludes the separate 6% versement forfaitaire sur les salaires.`;', 'strip.innerHTML = `<strong>Jumla ya Gharama ya Mwajiri: ${fmt(RESULT.totalEmployerCostMonthly)}/mwezi</strong><br>Ghafi + CNSS ya mwajiri ${fmt(empSocial)}/mwezi (18% kwenye mshahara unaostahili kuchangiwa). Haijumuishi tozo tofauti ya 6% ya versement forfaitaire sur les salaires.`;'],
  ['<tr><td><span class="src">CNSS</span>Social Security</td><td style="color:#6b7280;font-size:8pt">CNSS ya Mfanyakazi: 5% and employer CNSS: 18% on salary subject to cotisation, with an official floor of GNF 550,000 and ceiling of GNF 2,500,000.</td></tr>', '<tr><td><span class="src">CNSS</span>Hifadhi ya Jamii</td><td style="color:#6b7280;font-size:8pt">CNSS ya mfanyakazi ni 5% na CNSS ya mwajiri ni 18% kwenye mshahara unaostahili kuchangiwa, ikiwa na kiwango cha chini rasmi cha GNF 550,000 na kikomo cha GNF 2,500,000.</td></tr>'],
  ['<h2 class="ng-guide-title">How Guinea Income Tax Is Calculated 2025/26</h2>', '<h2 class="ng-guide-title">Jinsi Kodi ya Mapato ya Guinea Inavyokokotolewa 2025/26</h2>'],
  ["<p style=\"font-size:0.85rem;color:#475569;line-height:1.65;margin-bottom:0;\">Guinea's employment income tax is administered by the <strong>Direction Générale des Impôts</strong> and calculated on a <strong>monthly basis</strong>. Under Article 63 of the CGI 2021, the salary-tax ladder runs from <strong>0%</strong> on the first GNF 1,000,000 to a top rate of <strong>20%</strong> above GNF 20,000,000/month. Guinea uses the GNF (Guinean Franc), a high-denomination currency where 1 USD is roughly 8,600 GNF, so the 0% threshold is about USD 116/month.</p>", '<p style="font-size:0.85rem;color:#475569;line-height:1.65;margin-bottom:0;">Kodi ya mapato ya ajira ya Guinea inasimamiwa na <strong>Direction Générale des Impôts</strong> na hukokotolewa <strong>kila mwezi</strong>. Chini ya Kifungu cha 63 cha CGI 2021, ngazi ya kodi ya mshahara huanzia <strong>0%</strong> kwenye GNF 1,000,000 za kwanza na kufikia kiwango cha juu cha <strong>20%</strong> juu ya GNF 20,000,000 kwa mwezi. Guinea hutumia GNF (faranga ya Guinea), sarafu yenye thamani kubwa ya nambari ambapo dola 1 ya Marekani ni takriban GNF 8,600, hivyo kizingiti cha 0% ni karibu USD 116 kwa mwezi.</p>'],
  ['<span class="eyebrow">Guinea Tax FAQ</span>', '<span class="eyebrow">Maswali ya Kodi ya Guinea</span>'],
  ['<summary>What are the Guinea DNI income tax bands for 2025/26?</summary>', '<summary>Mabanda ya kodi ya mapato ya DNI ya Guinea kwa 2025/26 ni yapi?</summary>'],
  ['<summary>Is CNSS contribution unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi in Guinea?</summary>', '<summary>Je, mchango wa CNSS unapunguzwa kutoka mapato yanayotozwa kodi nchini Guinea?</summary>'],
  ['<summary>Does Guinea have an SDL or WCF?</summary>', '<summary>Je, Guinea ina SDL au WCF?</summary>'],
  ['<summary>What is the Kizingiti kisichotozwa kodi in Guinea?</summary>', '<summary>Kizingiti kisichotozwa kodi nchini Guinea ni kipi?</summary>'],
  ['<summary>When must employers remit income tax to the DNI in Guinea?</summary>', '<summary>Waajiri wanapaswa kuwasilisha kodi ya mapato kwa DNI nchini Guinea lini?</summary>'],
  ['<p>The first GNF 1,000,000 of monthly taxable income after mandatory social-security deductions is taxed at 0%. At approximately 8,600 GNF per USD, this threshold equals about USD 116/month. The top statutory salary-tax rate is 20%, not 35%.</p>', '<p>GNF 1,000,000 za kwanza za mapato ya mwezi yanayotozwa kodi baada ya makato ya lazima ya hifadhi ya jamii hutozwa 0%. Kwa kiwango cha takriban GNF 8,600 kwa dola 1 ya Marekani, kizingiti hiki ni karibu USD 116 kwa mwezi. Kiwango cha juu cha kisheria cha kodi ya mshahara ni 20%, si 35%.</p>'],
  ["<p>Employers must withhold and remit income tax to the DNI (Direction Nationale des Impôts) monthly. CNSS contributions are also remitted monthly. Late payment attracts penalties under Guinea's Code des Impôts. Employers should verify current submission deadlines directly with the DNI, as administrative procedures may be updated.</p>", "<p>Waajiri lazima wakate na kuwasilisha kodi ya mapato kwa DNI (Direction Nationale des Impôts) kila mwezi. Michango ya CNSS pia huwasilishwa kila mwezi. Malipo ya kuchelewa huvutia adhabu chini ya Code des Impôts ya Guinea. Waajiri wanapaswa kuthibitisha tarehe za sasa za uwasilishaji moja kwa moja na DNI, kwa kuwa taratibu za kiutawala zinaweza kusasishwa.</p>"],
];

const saoTomeExact = [
  ['INSS employee contribution (6%) is fully unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi kabla ya kodi ya mapato ya DGTF kuhesabiwa. Employer INSS (6%) is an additional cost shown in employer summary.', 'Mchango wa INSS wa mfanyakazi (6%) unakubaliwa kikamilifu kama punguzo kutoka mapato yanayotozwa kodi kabla ya kodi ya mapato ya DGTF kuhesabiwa. INSS ya mwajiri (6%) ni gharama ya ziada inayoonyeshwa kwenye muhtasari wa mwajiri.'],
  ['INSS employee contribution (6%) is fully unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi kabla ya kodi ya mapato ya DGTF kuhesabiwa. INSS ya Mwajiri (6%) is an additional cost shown in employer summary.', 'Mchango wa INSS wa mfanyakazi (6%) unakubaliwa kikamilifu kama punguzo kutoka mapato yanayotozwa kodi kabla ya kodi ya mapato ya DGTF kuhesabiwa. INSS ya mwajiri (6%) ni gharama ya ziada inayoonyeshwa kwenye muhtasari wa mwajiri.'],
  ['Imehesabiwa kwa mwaka kwa mapato yanayotozwa kodi (gross minus INSS). INSS employee contribution (6%) is fully unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi before tax calculation.', 'Imehesabiwa kwa mwaka kwa mapato yanayotozwa kodi (ghafi ukiondoa INSS). Mchango wa INSS wa mfanyakazi (6%) hupunguzwa kikamilifu kutoka mapato yanayotozwa kodi kabla ya hesabu ya kodi.'],
  ['Total INSS contribution is 12% of gross salary. Employee contribution is tax-deductible. Employer contribution is a separate cost. INSS must be remitted by 10th of following month.', 'Jumla ya mchango wa INSS ni 12% ya mshahara ghafi. Mchango wa mfanyakazi hupunguzwa kwenye kodi. Mchango wa mwajiri ni gharama tofauti. INSS lazima iwasilishwe ifikapo tarehe 10 ya mwezi unaofuata.'],
  ['The <strong>INSS (Instituto Nacional de Segurança Social)</strong> collects social security contributions: employees pay 6% of gross salary and employers contribute 6%, covering pensions and sickness benefits.', '<strong>INSS (Instituto Nacional de Segurança Social)</strong> hukusanya michango ya hifadhi ya jamii: wafanyakazi hulipa 6% ya mshahara ghafi na waajiri huchangia 6%, ikigharamia pensheni na mafao ya ugonjwa.'],
  ['Instituto Nacional de Segurança Social (INSS) is the mandatory social security system. Total contribution is 12% of gross salary — 6% from employee and 6% from employer. There is no upper cap. INSS covers retirement, disability, and survivor benefits.', 'Instituto Nacional de Segurança Social (INSS) ni mfumo wa lazima wa hifadhi ya jamii. Jumla ya mchango ni 12% ya mshahara ghafi — 6% kutoka kwa mfanyakazi na 6% kutoka kwa mwajiri. Hakuna kikomo cha juu. INSS inahusisha mafao ya uzeeni, ulemavu, na wanufaika wa marehemu.'],
  ['When must employers remit PAYE and INSS?', 'Waajiri wanapaswa kuwasilisha PAYE na INSS lini?'],
  ['Both DGTF income tax and INSS contributions must be filed and paid by the 10th of the following month. Monthly withholding is mandatory for all employers with employees in São Tomé & Príncipe.', 'Kodi ya mapato ya DGTF na michango ya INSS lazima iwasilishwe na kulipwa ifikapo tarehe 10 ya mwezi unaofuata. Ukataji wa kila mwezi ni wa lazima kwa waajiri wote wenye wafanyakazi nchini São Tomé na Príncipe.'],
  ['<tr><td><span class="src">INSS</span>Social Security</td><td style="color:#6b7280;font-size:8pt">Instituto Nacional de Segurança Social: 6% employee + 6% employer = 12% total. No cap. Must be remitted by 10th of following month.</td></tr>', '<tr><td><span class="src">INSS</span>Hifadhi ya Jamii</td><td style="color:#6b7280;font-size:8pt">Instituto Nacional de Segurança Social: 6% ya mfanyakazi + 6% ya mwajiri = jumla 12%. Hakuna kikomo. Lazima iwasilishwe ifikapo tarehe 10 ya mwezi unaofuata.</td></tr>'],
  ['Use the calculator above to estimate your monthly net salary in São Tomé and Príncipe. The tool models INSS deductions for both employee and employer, giving an accurate view of take-home pay and total payroll cost.', 'Tumia kikokotoo hapo juu kukadiria mshahara wako halisi wa mwezi nchini São Tomé na Príncipe. Zana hii inaonyesha makato ya INSS kwa mfanyakazi na mwajiri, na kukupa taswira sahihi ya mshahara unaobaki na jumla ya gharama ya mishahara.'],
  ['If your annual income is below STN 2,500,000 (approximately STN 208,333/month), you pay no DGTF income tax. However, you still pay INSS (6% employee). The Kizingiti kisichotozwa kodi applies to gross income minus INSS.', 'Ikiwa mapato yako ya mwaka yako chini ya STN 2,500,000 (takriban STN 208,333 kwa mwezi), hulipi kodi ya mapato ya DGTF. Hata hivyo, bado unalipa INSS (6% ya mfanyakazi). Kizingiti kisichotozwa kodi hutumika kwa mapato ghafi ukiondoa INSS.'],
  ['INSS employee contribution (', 'Mchango wa INSS wa mfanyakazi ('],
  ['<span class="eyebrow">São Tomé & Príncipe Tax FAQ</span>', '<span class="eyebrow">Maswali ya Kodi ya São Tomé na Príncipe</span>'],
  ['<p>Five annual bands: 0% on first STN 2,500,000; 10% on STN 2,500,001–5,000,000; 15% on STN 5,000,001–10,000,000; 20% on STN 10,000,001–20,000,000; 25% above STN 20,000,000. Applied annually against taxable income (after INSS deduction).</p>', '<p>Mabanda matano ya mwaka: 0% kwa STN 2,500,000 za kwanza; 10% kwa STN 2,500,001–5,000,000; 15% kwa STN 5,000,001–10,000,000; 20% kwa STN 10,000,001–20,000,000; na 25% juu ya STN 20,000,000. Hutumika kwa mwaka kwenye mapato yanayotozwa kodi baada ya punguzo la INSS.</p>'],
  ['<summary>Is INSS contribution deductible from income tax?</summary>', '<summary>Je, mchango wa INSS unapunguzwa kutoka kodi ya mapato?</summary>'],
  ['<summary>How is tax calculated for monthly salary?</summary>', '<summary>Kodi hukokotolewaje kwa mshahara wa mwezi?</summary>'],
  ['<summary>What happens if I earn below the Kizingiti kisichotozwa kodi?</summary>', '<summary>Nini hutokea nikilipwa chini ya kizingiti kisichotozwa kodi?</summary>'],
];

const togoExact = [
  ['<span class="eyebrow">Togo Tax FAQ</span>', '<span class="eyebrow">Maswali ya Kodi ya Togo</span>'],
  ['<summary>Is CNSS contribution deductible from OTR taxable income?</summary>', '<summary>Je, mchango wa CNSS unapunguzwa kutoka mapato ya OTR yanayotozwa kodi?</summary>'],
  ['<summary>When are Togo PAYE taxes calculated and paid?</summary>', '<summary>Kodi za PAYE za Togo hukokotolewa na kulipwa lini?</summary>'],
  ['<summary>What is the total CNSS contribution rate in Togo?</summary>', '<summary>Jumla ya kiwango cha mchango wa CNSS nchini Togo ni kipi?</summary>'],
  ['<summary>Are there any other mandatory deductions in Togo?</summary>', '<summary>Je, kuna makato mengine ya lazima nchini Togo?</summary>'],
  ['<p>The ghafi ya mwaka salary you enter is divided by 12 to show a monthly equivalent salary. However, Togo income tax is calculated on annual total income, not monthly bands like some other countries. Use the monthly equivalent for salary planning purposes only.</p>', '<p>Mshahara ghafi wa mwaka unaoweka hugawanywa kwa 12 ili kuonyesha mshahara sawa wa mwezi. Hata hivyo, kodi ya mapato ya Togo hukokotolewa kwa jumla ya mapato ya mwaka, si kwa mabanda ya mwezi kama nchi nyingine. Tumia sawa ya mwezi kwa madhumuni ya kupanga mshahara tu.</p>'],
  ['<p>The annual gross salary you enter is divided by 12 to show a monthly equivalent salary. However, Togo income tax is calculated on annual total income, not monthly bands like some other countries. Use the monthly equivalent for salary planning purposes only.</p>', '<p>Mshahara ghafi wa mwaka unaoweka hugawanywa kwa 12 ili kuonyesha mshahara sawa wa mwezi. Hata hivyo, kodi ya mapato ya Togo hukokotolewa kwa jumla ya mapato ya mwaka, si kwa mabanda ya mwezi kama nchi nyingine. Tumia sawa ya mwezi kwa madhumuni ya kupanga mshahara tu.</p>'],
  ['For salaried workers, CNSS (Caisse Nationale de Sécurité Sociale) pension contributions are 4% employee and 17.5% employer. Before applying the OTR barème, salary income also benefits from a 28% professional deduction on the first XOF 10,000,000 and XOF 10,000 of relief per month for each dependent, capped at six dependents.', 'Kwa wafanyakazi wa mishahara, michango ya pensheni ya CNSS (Caisse Nationale de Sécurité Sociale) ni 4% kwa mfanyakazi na 17.5% kwa mwajiri. Kabla ya kutumia barème ya OTR, mapato ya mshahara pia hunufaika na punguzo la kitaaluma la 28% kwenye XOF 10,000,000 za kwanza na unafuu wa XOF 10,000 kwa mwezi kwa kila mtegemezi, hadi wategemezi sita.'],
  ['The OTR salary rules also recognise a 28% professional deduction on the first XOF 10,000,000 of income and XOF 10,000 of relief per month for each dependent, up to six dependents. Some employers may also operate mandatory health-insurance payroll deductions, which are not separately requested on this page.', 'Sheria za mshahara za OTR pia zinatambua punguzo la kitaaluma la 28% kwenye XOF 10,000,000 za kwanza za mapato na unafuu wa XOF 10,000 kwa mwezi kwa kila mtegemezi, hadi wategemezi sita. Baadhi ya waajiri wanaweza pia kutumia makato ya lazima ya bima ya afya kwenye mishahara, ambayo hayaombwi kando kwenye ukurasa huu.'],
  ["const depLabel = R.dependents === 1 ? 'dependent' : 'dependents';", "const depLabel = R.dependents === 1 ? 'mtegemezi' : 'wategemezi';"],
  ['Family relief (', 'Unafuu wa familia ('],
  ['Applied annually to net taxable salary after deductible social contributions, the 28% professional deduction on the first XOF 10,000,000, and family relief of XOF 10,000 per month per dependent.', 'Hutumika kwa mwaka kwa mshahara halisi unaotozwa kodi baada ya michango ya kijamii inayopunguzwa, punguzo la kitaaluma la 28% kwenye XOF 10,000,000 za kwanza, na unafuu wa familia wa XOF 10,000 kwa mwezi kwa kila mtegemezi.'],
  ['The annual gross salary you enter is divided by 12 to show a monthly equivalent salary. However, Togo income tax is calculated on annual total income, not monthly bands like some other countries. Use the monthly equivalent for salary planning purposes only.', 'Mshahara ghafi wa mwaka unaoweka hugawanywa kwa 12 ili kuonyesha mshahara sawa wa mwezi. Hata hivyo, kodi ya mapato ya Togo hukokotolewa kwa jumla ya mapato ya mwaka, si kwa mabanda ya mwezi kama nchi nyingine. Tumia sawa ya mwezi kwa madhumuni ya kupanga mshahara tu.'],
  ['OTR salary tax allows XOF 10,000 per month per dependent, up to six dependents.', 'Kodi ya mshahara ya OTR inaruhusu unafuu wa XOF 10,000 kwa mwezi kwa kila mtegemezi, hadi wategemezi sita.'],
  ['CNSS employee pension contribution (4%) is deductible before OTR salary tax is computed. CNSS ya Mwajiri (17.5%) is an additional cost shown in the employer chart. This page does not separately model any mandatory health-insurance payroll deduction.', 'Mchango wa pensheni wa CNSS wa mfanyakazi (4%) hupunguzwa kabla ya kodi ya mshahara ya OTR kuhesabiwa. CNSS ya mwajiri (17.5%) ni gharama ya ziada inayoonyeshwa kwenye chati ya mwajiri. Ukurasa huu hauonyeshi kando makato yoyote ya lazima ya bima ya afya ya mishahara.'],
  ['For salaried workers, CNSS pension contributions total 21.5% of salary: 4% employee and 17.5% employer. The employee share is deductible before OTR salary tax is computed.', 'Kwa wafanyakazi wa mishahara, michango ya pensheni ya CNSS ni jumla ya 21.5% ya mshahara: 4% ya mfanyakazi na 17.5% ya mwajiri. Sehemu ya mfanyakazi hupunguzwa kabla ya kodi ya mshahara ya OTR kuhesabiwa.'],
  ['CNSS employee pension: 4% of salary and employer CNSS: 17.5%. OTR salary tax also applies a 28% professional deduction on the first XOF 10,000,000 and XOF 10,000 per month per dependent, up to six.', 'Pensheni ya CNSS ya mfanyakazi ni 4% ya mshahara na CNSS ya mwajiri ni 17.5%. Kodi ya mshahara ya OTR pia hutumia punguzo la kitaaluma la 28% kwenye XOF 10,000,000 za kwanza na unafuu wa XOF 10,000 kwa mwezi kwa kila mtegemezi, hadi sita.'],
  ['Yes. The employee CNSS pension contribution of 4% is deducted before OTR salary tax is computed. The employer\'s 17.5% contribution is a separate employer cost and is not deducted from the employee\'s pay.', 'Ndiyo. Mchango wa pensheni wa CNSS wa mfanyakazi wa 4% hukatwa kabla ya kodi ya mshahara ya OTR kuhesabiwa. Mchango wa mwajiri wa 17.5% ni gharama tofauti ya mwajiri na haukatwi kutoka malipo ya mfanyakazi.'],
  ['<div class="hero-meta">Updated 6 Aprili 2026 · Chanzo: OTR code 2023, CNSS. Kwa taarifa tu.</div>', '<div class="hero-meta">Ilisasishwa 6 Aprili 2026 · Chanzo: Kanuni ya OTR 2023, CNSS. Kwa taarifa tu.</div>'],
  ['strip.innerHTML = `<strong>Jumla ya Gharama ya Mwajiri: ${fmt(RESULT.totalEmployerCostAnnual)}/year</strong><br>Gross + employer CNSS ${fmt(RESULT.employerCnssCost)}/year (17.5%).`;', 'strip.innerHTML = `<strong>Jumla ya Gharama ya Mwajiri: ${fmt(RESULT.totalEmployerCostAnnual)}/mwaka</strong><br>Ghafi + CNSS ya mwajiri ${fmt(RESULT.employerCnssCost)}/mwaka (17.5%).`;'],
  ['<div class="badge b-blue">Salary Barème</div>', '<div class="badge b-blue">Barème ya Mshahara</div>'],
  ['Togo uses the West African CFA franc (XOF), shared with other WAEMU countries and fixed to the euro. Under the 2023 salary barème, annual net taxable salary is msamaha up to XOF 900,000 and then taxed progressively from 3% to 35% above XOF 20,000,000.', 'Togo hutumia faranga ya CFA ya Afrika Magharibi (XOF), inayoshirikiwa na nchi nyingine za WAEMU na iliyofungwa kwa euro. Chini ya barème ya mshahara ya 2023, mshahara halisi wa mwaka unaotozwa kodi una msamaha hadi XOF 900,000 kisha hutozwa hatua kwa hatua kutoka 3% hadi 35% juu ya XOF 20,000,000.'],
  ['This calculator rounds annual net taxable salary down to the nearest XOF 1,000 before applying the barème, then rounds the resulting tax down to the nearest XOF 10, matching the wording of the OTR code. Monthly figures shown here are annual equivalents divided by 12 for planning purposes.', 'Kikokotoo hiki huzungusha chini mshahara halisi wa mwaka unaotozwa kodi hadi XOF 1,000 ya karibu kabla ya kutumia barème, kisha huzungusha chini kodi inayopatikana hadi XOF 10 ya karibu, kulingana na maandishi ya kanuni ya OTR. Takwimu za mwezi zilizoonyeshwa hapa ni sawa za mwaka zilizogawanywa kwa 12 kwa madhumuni ya kupanga.'],
  ['Annual Net Taxable Salary', 'Mshahara Halisi wa Mwaka Unaotozwa Kodi'],
  ['<tr><td style="width:30%"><span class="src">OTR</span>Office Togolais des Recettes</td><td style="color:#6b7280;font-size:8pt">Employment income is taxed under the OTR salary barème after deductible social contributions, the 28% professional deduction on the first XOF 10,000,000, and unafuu wa familia.</td></tr>', '<tr><td style="width:30%"><span class="src">OTR</span>Office Togolais des Recettes</td><td style="color:#6b7280;font-size:8pt">Mapato ya ajira hutozwa chini ya barème ya mshahara ya OTR baada ya michango ya kijamii inayopunguzwa, punguzo la kitaaluma la 28% kwenye XOF 10,000,000 za kwanza, na unafuu wa familia.</td></tr>'],
  ['<tr><td><span class="src">CNSS</span>CNSS Togo</td><td style="color:#6b7280;font-size:8pt">For salaried workers, CNSS pension contributions total 21.5% of salary: 4% employee and 17.5% employer.</td></tr>', '<tr><td><span class="src">CNSS</span>CNSS Togo</td><td style="color:#6b7280;font-size:8pt">Kwa wafanyakazi wa mishahara, michango ya pensheni ya CNSS ni jumla ya 21.5% ya mshahara: 4% ya mfanyakazi na 17.5% ya mwajiri.</td></tr>'],
];

const burkinaExact = [
  ['<span class="eyebrow">Burkina Faso Tax FAQ</span>', '<span class="eyebrow">Maswali ya Kodi ya Burkina Faso</span>'],
  ['<summary>What are the Burkina Faso PAYE tax bands for 2025/26?</summary>', '<summary>Mabanda ya kodi ya PAYE ya Burkina Faso kwa 2025/26 ni yapi?</summary>'],
  ['<summary>Is CNSS contribution deductible from IUTS taxable income?</summary>', '<summary>Je, mchango wa CNSS unapunguzwa kutoka mapato ya IUTS yanayotozwa kodi?</summary>'],
  ['<summary>What is IUTS in Burkina Faso?</summary>', '<summary>IUTS ni nini nchini Burkina Faso?</summary>'],
  ['<summary>Why are Burkina Faso\'s IUTS rates unusual (e.g. 12.10%, 14.45%)?</summary>', '<summary>Kwa nini viwango vya IUTS vya Burkina Faso ni vya kipekee (mfano 12.10%, 14.45%)?</summary>'],
  ['<summary>What currency does Burkina Faso use?</summary>', '<summary>Burkina Faso hutumia sarafu gani?</summary>'],
  ['<summary>When must employers remit IUTS to DGI Burkina Faso?</summary>', '<summary>Waajiri wanapaswa kuwasilisha IUTS kwa DGI Burkina Faso lini?</summary>'],
  ['CNSS employee base case', 'Mfano wa kawaida wa mfanyakazi wa CNSS'],
  ['CNSS Employee', 'Mfanyakazi wa CNSS'],
  ['Civil Service Note', 'Maelezo ya Utumishi wa Umma'],
  ['5.5% employee — capped at XOF 800,000 base', '5.5% ya mfanyakazi — kikomo cha msingi XOF 800,000'],
  ['CNSS employee contribution (5.5%) is fully unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi before IUTS is calculated, within the official XOF 800,000 monthly contribution ceiling. CNSS ya Mwajiri (16%) is an additional cost. No SDL or WCF in Burkina Faso.', 'Mchango wa CNSS wa mfanyakazi (5.5%) unakubaliwa kikamilifu kama punguzo kutoka mapato yanayotozwa kodi kabla ya IUTS kuhesabiwa, ndani ya kikomo rasmi cha mwezi cha XOF 800,000. CNSS ya mwajiri (16%) ni gharama ya ziada. Hakuna SDL wala WCF nchini Burkina Faso.'],
  ['Hesabu ya kila mwezi per mabanda saba.', 'Hesabu ya kila mwezi kwa mabanda saba.'],
  ['Kokotoa mshahara wako kwanza — nitachambua your DGI IUTS position, kueleza CNSS deductibility, and na kutoa vidokezo maalum vya kuboresha kodi kwa Burkina Faso.', 'Kokotoa mshahara wako kwanza — nitachambua hali yako ya DGI IUTS, kueleza jinsi CNSS inavyopunguzwa kwenye kodi, na kutoa vidokezo mahsusi vya kuboresha kodi kwa Burkina Faso.'],
  ['Imehesabiwa kwa mwezi kwa mapato yanayotozwa kodi (gross minus CNSS). Annual Kizingiti kisichotozwa kodi: XOF 360,000. CNSS employee contribution (5.5%) deductible before IUTS calculation.', 'Imehesabiwa kwa mwezi kwa mapato yanayotozwa kodi (ghafi ukiondoa CNSS). Kizingiti cha mwaka kisichotozwa kodi ni XOF 360,000. Mchango wa CNSS wa mfanyakazi (5.5%) hupunguzwa kabla ya hesabu ya IUTS.'],
  ['5.5% up to XOF 800,000/month', '5.5% hadi XOF 800,000/mwezi'],
  ['16% up to XOF 800,000/month', '16% hadi XOF 800,000/mwezi'],
  ['CNSS (Caisse Nationale de Sécurité Sociale) employee contribution (5.5%) is unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi before IUTS is calculated. Administered by DGI Burkina Faso.', 'Mchango wa CNSS (Caisse Nationale de Sécurité Sociale) wa mfanyakazi (5.5%) unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi kabla ya IUTS kuhesabiwa. Husimamiwa na DGI Burkina Faso.'],
  ['Burkina Faso uses IUTS (Impôt Unique sur les Traitements et Salaires), a unified payroll tax administered by DGI (Direction Générale des Impôts). The system uses seven progressive monthly bands from 0% to 31%, calculated on taxable income after deducting the CNSS employee contribution (5.5%). Employers withhold IUTS monthly and remit to DGI by the 7th of the following month.', 'Burkina Faso hutumia IUTS (Impôt Unique sur les Traitements et Salaires), kodi ya pamoja ya mishahara inayosimamiwa na DGI (Direction Générale des Impôts). Mfumo huu hutumia mabanda saba ya kila mwezi ya hatua kutoka 0% hadi 31%, yakikokotolewa kwenye mapato yanayotozwa kodi baada ya kuondoa mchango wa CNSS wa mfanyakazi (5.5%). Waajiri hukata IUTS kila mwezi na kuwasilisha kwa DGI kufikia tarehe 7 ya mwezi unaofuata.'],
  ['CNSS (Caisse Nationale de Sécurité Sociale) collects social security at 5.5% from employees and 16% from employers, but only up to the official XOF 800,000 monthly contribution ceiling. The employee contribution is fully deductible before IUTS calculation, reducing the effective tax burden. Burkina Faso\'s IUTS top rate of 31% is one of the highest in WAEMU, applying above XOF 250,000/month.', 'CNSS (Caisse Nationale de Sécurité Sociale) hukusanya hifadhi ya jamii kwa 5.5% kutoka kwa wafanyakazi na 16% kutoka kwa waajiri, lakini tu hadi kikomo rasmi cha mwezi cha XOF 800,000. Mchango wa mfanyakazi hupunguzwa kikamilifu kabla ya hesabu ya IUTS, hivyo kupunguza mzigo halisi wa kodi. Kiwango cha juu cha IUTS cha Burkina Faso cha 31% ni mojawapo ya viwango vya juu zaidi ndani ya WAEMU, kikitumika juu ya XOF 250,000 kwa mwezi.'],
  ['Unlike some East African countries, Burkina Faso has no separate Skills Development Levy (SDL) or Workers Compensation Fund (WCF). The "unified" IUTS system is designed to simplify compliance for employers. Compared to Niger\'s 9-band structure, Burkina Faso\'s 7-band schedule has a lower top threshold (250k vs Niger\'s 2M) but a higher top rate structure when factoring in CNSS.', 'Tofauti na baadhi ya nchi za Afrika Mashariki, Burkina Faso haina Skills Development Levy (SDL) tofauti wala Workers Compensation Fund (WCF). Mfumo wa "umoja" wa IUTS umeundwa kurahisisha ufuataji wa sheria kwa waajiri. Ukilinganishwa na muundo wa mabanda 9 wa Niger, ratiba ya mabanda 7 ya Burkina Faso ina kizingiti cha juu cha chini zaidi (250k dhidi ya 2M ya Niger) lakini muundo wa kiwango cha juu zaidi ukijumuisha CNSS.'],
  ['Seven monthly bands under DGI IUTS: 0% on first XOF 30,000; 12.10% on 30,001–50,000; 14.45% on 50,001–80,000; 19.30% on 80,001–120,000; 23.80% on 120,001–170,000; 27.60% on 170,001–250,000; 31% above 250,000. Annual Kizingiti kisichotozwa kodi: XOF 360,000. Bands applied after CNSS deduction (5.5%).', 'Mabanda saba ya kila mwezi chini ya DGI IUTS: 0% kwa XOF 30,000 za kwanza; 12.10% kwa 30,001–50,000; 14.45% kwa 50,001–80,000; 19.30% kwa 80,001–120,000; 23.80% kwa 120,001–170,000; 27.60% kwa 170,001–250,000; 31% juu ya 250,000. Kizingiti cha mwaka kisichotozwa kodi ni XOF 360,000. Mabanda hutumika baada ya punguzo la CNSS (5.5%).'],
  ['Yes — the employee\'s CNSS contribution (5.5% of salary, subject to the official XOF 800,000 monthly ceiling) is deductible from gross pay before calculating IUTS. This reduces taxable income and therefore your tax liability. CNSS is the Caisse Nationale de Sécurité Sociale of Burkina Faso.', 'Ndiyo — mchango wa CNSS wa mfanyakazi (5.5% ya mshahara, kwa kuzingatia kikomo rasmi cha mwezi cha XOF 800,000) hupunguzwa kutoka malipo ghafi kabla ya kukokotoa IUTS. Hii hupunguza mapato yanayotozwa kodi na hivyo mzigo wako wa kodi. CNSS ni Caisse Nationale de Sécurité Sociale ya Burkina Faso.'],
  ['strip.innerHTML = `<strong>Jumla ya Gharama ya Mwajiri: ${fmt(RESULT.totalEmployerCostMonthly)}/month</strong><br>Gross + CNSS employer ${fmt(empSocial)}/mo (16% on capped XOF 800,000 base).`;', 'strip.innerHTML = `<strong>Jumla ya Gharama ya Mwajiri: ${fmt(RESULT.totalEmployerCostMonthly)}/mwezi</strong><br>Ghafi + CNSS ya mwajiri ${fmt(empSocial)}/mwezi (16% kwenye msingi wenye kikomo wa XOF 800,000).`;'],
  ['⚠ Secondary employment: flat 30% applied to full gross — no tax-free band, no CNSS deduction for IUTS purposes.', '⚠ Ajira ya pili: 30% ya moja kwa moja imetumika kwenye ghafi yote — hakuna bendi isiyotozwa kodi na hakuna punguzo la CNSS kwa madhumuni ya IUTS.'],
  ['<p style="font-size:0.85rem;color:#475569;line-height:1.65;margin-bottom:0;">Burkina Faso uses the West African CFA franc (XOF), fixed to EUR at 655.957. The Kizingiti kisichotozwa kodi is XOF 30,000/month (XOF 360,000/year). Notably, IUTS rates are expressed as composite rates (12.10%, 14.45%, 19.30%, 23.80%, 27.60%) rather than round numbers — this reflects Burkina Faso\'s specific CGI (Code Général des Impôts) structure which consolidates multiple levies into a single unified charge.</p>', '<p style="font-size:0.85rem;color:#475569;line-height:1.65;margin-bottom:0;">Burkina Faso hutumia faranga ya CFA ya Afrika Magharibi (XOF), iliyofungwa kwa EUR kwa kiwango cha 655.957. Kizingiti kisichotozwa kodi ni XOF 30,000 kwa mwezi (XOF 360,000 kwa mwaka). Kwa upekee, viwango vya IUTS vinaonyeshwa kama viwango vya muunganiko (12.10%, 14.45%, 19.30%, 23.80%, 27.60%) badala ya nambari mviringo — jambo linaloakisi muundo maalum wa CGI (Code Général des Impôts) wa Burkina Faso unaounganisha tozo kadhaa kuwa malipo moja ya pamoja.</p>'],
  ['<p>CNSS employee: 5.5% of salary up to the official XOF 800,000 monthly ceiling, deductible before IUTS. Currency: XOF (WAEMU CFA franc), fixed to EUR at 655.957.</p>', '<p>CNSS ya mfanyakazi: 5.5% ya mshahara hadi kikomo rasmi cha XOF 800,000 kwa mwezi, hupunguzwa kabla ya IUTS. Sarafu: XOF (faranga ya CFA ya WAEMU), iliyofungwa kwa EUR kwa kiwango cha 655.957.</p>'],
  ["<p>IUTS (Impôt Unique sur les Traitements et Salaires) is Burkina Faso's unified payroll income tax. Administered by DGI (Direction Générale des Impôts), it applies seven progressive monthly bands from 0% to 31%. The IUTS rates are higher than many neighbours because they incorporate a broader tax base. Employers withhold monthly and remit to DGI.</p>", '<p>IUTS (Impôt Unique sur les Traitements et Salaires) ni kodi ya pamoja ya mishahara nchini Burkina Faso. Inasimamiwa na DGI (Direction Générale des Impôts) na hutumia mabanda saba ya kila mwezi ya hatua kutoka 0% hadi 31%. Viwango vya IUTS ni vya juu kuliko vya majirani wengi kwa sababu vinajumuisha msingi mpana zaidi wa kodi. Waajiri hukata kila mwezi na kuwasilisha kwa DGI.</p>'],
  ["<p>Burkina Faso's IUTS uses a unified (impôt unique) system where the marginal rates appear as combined rates. The rates reflect Burkina Faso's specific CGI (Code Général des Impôts) schedule, which differs from the simpler round-number bands seen in countries like Niger or Mali.</p>", '<p>IUTS ya Burkina Faso hutumia mfumo wa pamoja (impôt unique) ambapo viwango vya ukingo huonekana kama viwango vilivyounganishwa. Viwango hivyo vinaakisi ratiba maalum ya CGI (Code Général des Impôts) ya Burkina Faso, ambayo inatofautiana na mabanda rahisi ya nambari mviringo yanayoonekana katika nchi kama Niger au Mali.</p>'],
  ["<p>Burkina Faso uses the West African CFA franc (XOF), shared with seven WAEMU members including Niger, Mali, and Côte d'Ivoire. XOF is fixed to EUR at 655.957. All IUTS calculations are in XOF.</p>", "<p>Burkina Faso hutumia faranga ya CFA ya Afrika Magharibi (XOF), inayoshirikiwa na wanachama saba wa WAEMU wakiwemo Niger, Mali, na Côte d'Ivoire. XOF imefungwa kwa EUR kwa kiwango cha 655.957. Hesabu zote za IUTS hufanywa kwa XOF.</p>"],
  ['<p>IUTS must be filed and paid to DGI by the 7th day of the following month. CNSS contributions are remitted separately. Late payment attracts penalties under the Code Général des Impôts. Employers must file monthly returns even for nil-tax months.</p>', '<p>IUTS lazima iwasilishwe na kulipwa kwa DGI ifikapo siku ya 7 ya mwezi unaofuata. Michango ya CNSS huwasilishwa kando. Malipo ya kuchelewa huvutia adhabu chini ya Code Général des Impôts. Waajiri lazima wawasilishe taarifa za kila mwezi hata kwa miezi isiyo na kodi.</p>'],
  ["? 'Burkina civil-service retirement is generally handled outside the CNSS salary-worker regime, so this page remains a CNSS/IUTS employee estimate. CNSS contributions shown here are capped at the official XOF 800,000 monthly base.'", "? 'Pensheni ya utumishi wa umma ya Burkina kwa kawaida hushughulikiwa nje ya mfumo wa CNSS wa wafanyakazi wa mishahara, hivyo ukurasa huu unabaki kuwa makadirio ya mfanyakazi wa CNSS/IUTS. Michango ya CNSS iliyoonyeshwa hapa ina kikomo cha msingi rasmi cha XOF 800,000 kwa mwezi.'"],
  ["${bandRows || '<tr><td colspan=\"2\" style=\"color:#94A3B8;padding-left:14px\">Income in 0% band — no IUTS due</td></tr>'}", "${bandRows || '<tr><td colspan=\"2\" style=\"color:#94A3B8;padding-left:14px\">Mapato yako yako kwenye bendi ya 0% — hakuna IUTS inayodaiwa</td></tr>'}"],
  ['<tr><td style="width:30%"><span class="src">CGI 2025</span>Code Général des Impôts</td><td style="color:#6b7280;font-size:8pt">Progressive IUTS on employment income. Seven monthly bands 0%–31%. Administered by DGI Burkina Faso. CNSS contribution unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi.</td></tr>', '<tr><td style="width:30%"><span class="src">CGI 2025</span>Code Général des Impôts</td><td style="color:#6b7280;font-size:8pt">IUTS ya hatua kwenye mapato ya ajira. Mabanda saba ya kila mwezi kutoka 0% hadi 31%. Inasimamiwa na DGI Burkina Faso. Mchango wa CNSS unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi.</td></tr>'],
  ['<tr><td><span class="src">CNSS</span>Caisse Nationale de Sécurité Sociale</td><td style="color:#6b7280;font-size:8pt">CNSS ya Mfanyakazi: 5.5% and employer CNSS: 16%, both applied within the official XOF 800,000 monthly contribution ceiling. Civil-service retirement may follow a different regime.</td></tr>', '<tr><td><span class="src">CNSS</span>Caisse Nationale de Sécurité Sociale</td><td style="color:#6b7280;font-size:8pt">CNSS ya mfanyakazi ni 5.5% na CNSS ya mwajiri ni 16%, zote zikitumika ndani ya kikomo rasmi cha mchango cha XOF 800,000 kwa mwezi. Pensheni ya utumishi wa umma inaweza kufuata mfumo tofauti.</td></tr>'],
];

const equatorialGuineaExact = [
  ['<span class="eyebrow">Equatorial Guinea Tax FAQ</span>', '<span class="eyebrow">Maswali ya Kodi ya Guinea ya Ikweta</span>'],
  ['IRPF progressive: 0% on XAF 0–1M, 10% on XAF 1M–3M, 15% on XAF 3M–5M, 20% on XAF 5M–10M, 25% on XAF 10M–15M, 30% on XAF 15M–25M, 35% above XAF 25M. Social security 25.5% total (employee 4.5% + employer 21.5%), no cap. Employee contribution is tax-deductible.', 'IRPF ya hatua: 0% kwa XAF 0–1M, 10% kwa XAF 1M–3M, 15% kwa XAF 3M–5M, 20% kwa XAF 5M–10M, 25% kwa XAF 10M–15M, 30% kwa XAF 15M–25M, na 35% juu ya XAF 25M. Hifadhi ya jamii ni jumla ya 25.5% (4.5% mfanyakazi + 21.5% mwajiri), bila kikomo. Mchango wa mfanyakazi hupunguzwa kwenye kodi.'],
  ['Social Security', 'Hifadhi ya Jamii'],
  ['IRPF Income Tax', 'Kodi ya Mapato ya IRPF'],
  ['IRPF progressive tax (0%–35%), social security (4.5% employee + 21.5% employer). XAF CFA franc currency. Annual and monthly calculations.', 'Kodi ya hatua ya IRPF (0%–35%), hifadhi ya jamii (4.5% ya mfanyakazi + 21.5% ya mwajiri). Sarafu ni faranga ya CFA ya XAF. Hesabu za mwaka na mwezi.'],
  ['2025/26 Key Facts:', 'Mambo Muhimu ya 2025/26:'],
  ['XAF Currency', 'Sarafu ya XAF'],
  ['After IRPF & deductions', 'Baada ya IRPF na makato'],
  ['Kokotoa mshahara wako kwanza — nitachambua your IRPF position.', 'Kokotoa mshahara wako kwanza — nitachambua hali yako ya IRPF.'],
  ['📄 Download Your PAYE Summary', '📄 Pakua Muhtasari wa PAYE Yako'],
  ['Enter your email to get a detailed PDF.', 'Weka barua pepe yako upate PDF yenye maelezo ya kina.'],
  ['Equatorial Guinea levies personal income tax under the Impuesto sobre la Renta de las Personas Físicas (IRPF), administered by the Ministerio de Hacienda y Presupuestos. The tax is calculated on annual employment income, with monthly tax computed as one-twelfth of the annual liability. Equatorial Guinea is the only Spanish-speaking country in sub-Saharan Africa and uses the CFA franc (XAF) as currency.', 'Guinea ya Ikweta hutoza kodi ya mapato ya watu binafsi chini ya Impuesto sobre la Renta de las Personas Físicas (IRPF), inayosimamiwa na Ministerio de Hacienda y Presupuestos. Kodi hiyo hukokotolewa kwa mapato ya ajira ya mwaka, huku kodi ya mwezi ikiwa ni sehemu moja ya kumi na mbili ya wajibu wa mwaka. Guinea ya Ikweta ndiyo nchi pekee inayozungumza Kihispania katika Afrika Kusini mwa Jangwa la Sahara na hutumia faranga ya CFA (XAF) kama sarafu.'],
  ['Social security contributions are managed by the Instituto Nacional de Seguridad Social (INSESO). Employees contribute 4.5% of gross salary, while employers contribute 21.5% — one of the higher employer rates in Africa. The employer contribution covers retirement pensions, disability, healthcare, and maternity benefits. Social contributions are not deductible from the IRPF taxable base.', 'Michango ya hifadhi ya jamii inasimamiwa na Instituto Nacional de Seguridad Social (INSESO). Wafanyakazi huchangia 4.5% ya mshahara ghafi, huku waajiri wakichangia 21.5% — mojawapo ya viwango vya juu vya mwajiri barani Afrika. Mchango wa mwajiri unahusisha pensheni za uzeeni, ulemavu, huduma za afya, na mafao ya uzazi. Michango ya kijamii haipunguzwi kutoka msingi wa kodi ya IRPF.'],
  ['Seven annual bands: 0% on XAF 0–1M; 10% on XAF 1M–3M; 15% on XAF 3M–5M; 20% on XAF 5M–10M; 25% on XAF 10M–15M; 30% on XAF 15M–25M; 35% above XAF 25M. Applied annually to taxable income after social security deduction.', 'Mabanda saba ya mwaka: 0% kwa XAF 0–1M; 10% kwa XAF 1M–3M; 15% kwa XAF 3M–5M; 20% kwa XAF 5M–10M; 25% kwa XAF 10M–15M; 30% kwa XAF 15M–25M; 35% juu ya XAF 25M. Hutumika kwa mwaka kwenye mapato yanayotozwa kodi baada ya punguzo la hifadhi ya jamii.'],
  ['Is social security deductible?', 'Je, hifadhi ya jamii inapunguzwa kwenye kodi?'],
  ['Yes — the employee\'s 4.5% social security contribution is fully deductible from gross pay before calculating IRPF tax. This reduces your taxable income. Employer\'s 21.5% is a separate cost.', 'Ndiyo — mchango wa hifadhi ya jamii wa mfanyakazi wa 4.5% hupunguzwa kikamilifu kutoka malipo ghafi kabla ya kukokotoa kodi ya IRPF. Hii hupunguza mapato yako yanayotozwa kodi. Asilimia 21.5% ya mwajiri ni gharama tofauti.'],
  ["document.getElementById('resGross').textContent=`Ghafi: ${fmt(e)}/month · ${fmt(l)}/year`", "document.getElementById('resGross').textContent=`Ghafi: ${fmt(e)}/mwezi · ${fmt(l)}/mwaka`"],
  ["document.getElementById('employerStrip').innerHTML=`<strong>Jumla ya Gharama ya Mwajiri: ${fmt(RESULT.totalEmployerCostMonthly)}/month</strong><br>Gross + social security ${fmt(a)}/mo.`", "document.getElementById('employerStrip').innerHTML=`<strong>Jumla ya Gharama ya Mwajiri: ${fmt(RESULT.totalEmployerCostMonthly)}/mwezi</strong><br>Ghafi + hifadhi ya jamii ${fmt(a)}/mwezi.`"],
];

const lesothoExact = [
  ['Tax Before Credit (M74,040 @ 20% + above @ 30%)', 'Kodi Kabla ya Punguzo (M74,040 @ 20% + juu ya hapo @ 30%)'],
  ['Less: Tax Credit (M12,240)', 'Punguza: Punguzo la Kodi (M12,240)'],
  ['Two-band progressive tax calculated annually on gross salary. Tax credit of M12,240 applied after tax calculation. No mandatory pension contributions.', 'Kodi ya hatua ya mabanda mawili hukokotolewa kwa mwaka kwenye mshahara ghafi. Punguzo la kodi la M12,240 hutumika baada ya hesabu ya kodi. Hakuna michango ya lazima ya pensheni.'],
  ['Annual PAYE (after M12,240 credit):', 'PAYE ya Mwaka (baada ya punguzo la M12,240):'],
];

const maliExact = [
  ['Mali uses the West African CFA franc (XOF), shared with seven other WAEMU member states. XOF is fixed to the euro at 655.957 and backed by the French Treasury, providing exchange rate stability. Employees are entitled to a Kizingiti kisichotozwa kodi of XOF 33,333 per month (XOF 400,000 per year). The top rate of 36% applies above XOF 175,000 per month, and final ITS can be reduced using family-status relief published in the Code General des Impots.', 'Mali hutumia faranga ya CFA ya Afrika Magharibi (XOF), inayotumiwa pia na nchi nyingine saba wanachama wa WAEMU. XOF imefungwa kwa euro kwa kiwango cha 655.957 na inaungwa mkono na Hazina ya Ufaransa, jambo linalosaidia uthabiti wa kiwango cha ubadilishaji. Wafanyakazi wana kizingiti kisichotozwa kodi cha XOF 33,333 kwa mwezi (XOF 400,000 kwa mwaka). Kiwango cha juu cha 36% hutumika juu ya XOF 175,000 kwa mwezi, na ITS ya mwisho inaweza kupunguzwa kwa kutumia unafuu wa hali ya familia uliyochapishwa katika Code General des Impots.'],
  ['INPS (Institut National de Prevoyance Sociale) collects social security contributions. The employee rate is 3.6% of gross salary. This contribution is fully deductible from gross pay before ITS is calculated, reducing the effective tax burden. Unlike some other African PAYE systems, Mali does not have SDL or WCF payroll levies - only INPS applies.', 'INPS (Institut National de Prevoyance Sociale) hukusanya michango ya hifadhi ya jamii. Kiwango cha mfanyakazi ni 3.6% ya mshahara ghafi. Mchango huu hupunguzwa kikamilifu kutoka malipo ghafi kabla ya ITS kuhesabiwa, hivyo kupunguza mzigo halisi wa kodi. Tofauti na baadhi ya mifumo mingine ya PAYE ya Afrika, Mali haina tozo za mishahara za SDL au WCF - ni INPS pekee inayotumika.'],
  ['Compared to neighbouring WAEMU states, Mali\'s ITS structure has a relatively low Kizingiti kisichotozwa kodi (XOF 33,333/month vs. Senegal\'s higher threshold) but the same XOF currency. Senegal uses IRPP with different band thresholds; Cote d\'Ivoire uses a similar ITS system. All WAEMU countries use the same XOF currency fixed to EUR, simplifying cross-border comparisons.', 'Ikilinganishwa na nchi jirani za WAEMU, muundo wa ITS wa Mali una kizingiti kisichotozwa kodi kilicho chini kiasi (XOF 33,333 kwa mwezi dhidi ya kizingiti cha juu zaidi cha Senegal) lakini hutumia sarafu ile ile ya XOF. Senegal hutumia IRPP yenye vizingiti tofauti vya mabanda, huku Cote d\'Ivoire ikitumia mfumo wa ITS unaofanana. Nchi zote za WAEMU hutumia sarafu ile ile ya XOF iliyofungwa kwa EUR, jambo linalorahisisha ulinganisho wa kuvuka mipaka.'],
  ['<tr><td style="width:30%"><span class="src">Code des Impots</span>Mali ITS</td><td style="color:#6b7280;font-size:8pt">Progressive ITS (Impot sur les Traitements et Salaires) on employment income. Five monthly bands 0%-36%, with standard family reductions by marital status and dependent children.</td></tr>', '<tr><td style="width:30%"><span class="src">Code des Impots</span>ITS ya Mali</td><td style="color:#6b7280;font-size:8pt">ITS ya hatua (Impot sur les Traitements et Salaires) kwenye mapato ya ajira. Mabanda matano ya kila mwezi ya 0%-36%, pamoja na punguzo la kawaida la familia kulingana na hali ya ndoa na watoto wategemezi.</td></tr>'],
  ['<tr><td><span class="src">INPS</span>Social Security</td><td style="color:#6b7280;font-size:8pt">INPS employee 3.6% of gross (deductible before ITS). Employer 12%. Administered by Institut National de Prevoyance Sociale (inps.ml).</td></tr>', '<tr><td><span class="src">INPS</span>Hifadhi ya Jamii</td><td style="color:#6b7280;font-size:8pt">INPS ya mfanyakazi ni 3.6% ya ghafi (hupunguzwa kabla ya ITS). Mwajiri ni 12%. Inasimamiwa na Institut National de Prevoyance Sociale (inps.ml).</td></tr>'],
  ['Mali uses the West African CFA franc (XOF), shared with seven other WAEMU member states. XOF is fixed to the euro at 655.957 and backed by the French Treasury, providing exchange rate stability. Employees are entitled to a Kizingiti kisichotozwa kodi of XOF 33,333 per month (XOF 400,000 per year). The top rate of 36% applies above XOF 175,000 per month, and final ITS can be reduced using family-status relief published in the Code Général des Impôts.', 'Mali hutumia faranga ya CFA ya Afrika Magharibi (XOF), inayotumiwa pia na nchi nyingine saba wanachama wa WAEMU. XOF imefungwa kwa euro kwa kiwango cha 655.957 na inaungwa mkono na Hazina ya Ufaransa, jambo linalosaidia uthabiti wa kiwango cha ubadilishaji. Wafanyakazi wana kizingiti kisichotozwa kodi cha XOF 33,333 kwa mwezi (XOF 400,000 kwa mwaka). Kiwango cha juu cha 36% hutumika juu ya XOF 175,000 kwa mwezi, na ITS ya mwisho inaweza kupunguzwa kwa kutumia unafuu wa hali ya familia uliyochapishwa katika Code Général des Impôts.'],
  ['INPS (Institut National de Prévoyance Sociale) collects social security contributions. The employee rate is 3.6% of gross salary. This contribution is fully deductible from gross pay before ITS is calculated, reducing the effective tax burden. Unlike some other African PAYE systems, Mali does not have SDL or WCF payroll levies — only INPS applies.', 'INPS (Institut National de Prévoyance Sociale) hukusanya michango ya hifadhi ya jamii. Kiwango cha mfanyakazi ni 3.6% ya mshahara ghafi. Mchango huu hupunguzwa kikamilifu kutoka malipo ghafi kabla ya ITS kuhesabiwa, hivyo kupunguza mzigo halisi wa kodi. Tofauti na baadhi ya mifumo mingine ya PAYE ya Afrika, Mali haina tozo za mishahara za SDL au WCF — ni INPS pekee inayotumika.'],
  ['Compared to neighbouring WAEMU states, Mali\'s ITS structure has a relatively low Kizingiti kisichotozwa kodi (XOF 33,333/month vs. Senegal\'s higher threshold) but the same XOF currency. Senegal uses IRPP with different band thresholds; Côte d\'Ivoire uses a similar ITS system. All WAEMU countries use the same XOF currency fixed to EUR, simplifying cross-border comparisons.', 'Ikilinganishwa na nchi jirani za WAEMU, muundo wa ITS wa Mali una kizingiti kisichotozwa kodi kilicho chini kiasi (XOF 33,333 kwa mwezi dhidi ya kizingiti cha juu zaidi cha Senegal) lakini hutumia sarafu ile ile ya XOF. Senegal hutumia IRPP yenye vizingiti tofauti vya mabanda, huku Côte d\'Ivoire ikitumia mfumo wa ITS unaofanana. Nchi zote za WAEMU hutumia sarafu ile ile ya XOF iliyofungwa kwa EUR, jambo linalorahisisha ulinganisho wa kuvuka mipaka.'],
  ['<tr><td style="width:30%"><span class="src">Code des Impôts</span>Mali ITS</td><td style="color:#6b7280;font-size:8pt">Progressive ITS (Impôt sur les Traitements et Salaires) on employment income. Five monthly bands 0%–36%, with standard family reductions by marital status and dependent children.</td></tr>', '<tr><td style="width:30%"><span class="src">Code des Impôts</span>ITS ya Mali</td><td style="color:#6b7280;font-size:8pt">ITS ya hatua (Impôt sur les Traitements et Salaires) kwenye mapato ya ajira. Mabanda matano ya kila mwezi ya 0%–36%, pamoja na punguzo la kawaida la familia kulingana na hali ya ndoa na watoto wategemezi.</td></tr>'],
  ['<tr><td><span class="src">INPS</span>Social Security</td><td style="color:#6b7280;font-size:8pt">INPS employee 3.6% of gross (deductible before ITS). Employer 12%. Administered by Institut National de Prévoyance Sociale (inps.ml).</td></tr>', '<tr><td><span class="src">INPS</span>Hifadhi ya Jamii</td><td style="color:#6b7280;font-size:8pt">INPS ya mfanyakazi ni 3.6% ya ghafi (hupunguzwa kabla ya ITS). Mwajiri ni 12%. Inasimamiwa na Institut National de Prévoyance Sociale (inps.ml).</td></tr>'],
  ['<span class="eyebrow">Mali Tax FAQ</span>', '<span class="eyebrow">Maswali ya Kodi ya Mali</span>'],
  ['<summary>What are the Mali PAYE tax bands for 2025/26?</summary>', '<summary>Mabanda ya kodi ya PAYE ya Mali kwa 2025/26 ni yapi?</summary>'],
  ['<summary>Is INPS contribution deductible from ITS taxable income?</summary>', '<summary>Je, mchango wa INPS unapunguzwa kutoka mapato ya ITS yanayotozwa kodi?</summary>'],
  ['<summary>What is ITS in Mali?</summary>', '<summary>ITS ni nini nchini Mali?</summary>'],
  ['<summary>What currency does Mali use for tax calculations?</summary>', '<summary>Mali hutumia sarafu gani kwa hesabu za kodi?</summary>'],
  ['<summary>What is the top PAYE rate in Mali?</summary>', '<summary>Kiwango cha juu cha PAYE nchini Mali ni kipi?</summary>'],
  ['<summary>When must employers remit PAYE to DGI Mali?</summary>', '<summary>Waajiri wanapaswa kuwasilisha PAYE kwa DGI Mali lini?</summary>'],
  ['<p>Five monthly bands under DGI ITS: 0% on first XOF 33,333; 5% on XOF 33,334–66,666; 13% on XOF 66,667–108,333; 25% on XOF 108,334–175,000; 36% above XOF 175,000. Annual Kizingiti kisichotozwa kodi: XOF 400,000. Bands are applied against taxable income after INPS deduction, then standard unafuu wa familia can reduce the final ITS amount.</p>', '<p>Mali hutumia mabanda matano ya kila mwezi chini ya ITS ya DGI: 0% kwa XOF 33,333 za kwanza; 5% kwa XOF 33,334–66,666; 13% kwa XOF 66,667–108,333; 25% kwa XOF 108,334–175,000; na 36% juu ya XOF 175,000. Kizingiti cha mwaka kisichotozwa kodi ni XOF 400,000. Mabanda hutumika kwenye mapato yanayotozwa kodi baada ya punguzo la INPS, kisha unafuu wa kawaida wa familia unaweza kupunguza kiasi cha mwisho cha ITS.</p>'],
  ["<p>Yes — the employee's INPS contribution (3.6% of gross) is deductible from gross pay before calculating ITS (Mali PAYE). This reduces taxable income and therefore your tax liability. INPS is administered by the Institut National de Prévoyance Sociale.</p>", "<p>Ndiyo — mchango wa INPS wa mfanyakazi (3.6% ya ghafi) hupunguzwa kutoka malipo ghafi kabla ya kukokotoa ITS (PAYE ya Mali). Hii hupunguza mapato yanayotozwa kodi na hivyo mzigo wako wa kodi. INPS inasimamiwa na Institut National de Prévoyance Sociale.</p>"],
  ["<p>ITS (Impôt sur les Traitements et Salaires) is Mali's payroll income tax, equivalent to PAYE. It is administered by DGI (Direction Générale des Impôts). Employers withhold ITS monthly and remit to DGI by the 7th of the following month. The five progressive monthly bands range from 0% to 36%.</p>", "<p>ITS (Impôt sur les Traitements et Salaires) ni kodi ya mapato ya mishahara ya Mali, sawa na PAYE. Inasimamiwa na DGI (Direction Générale des Impôts). Waajiri hukata ITS kila mwezi na kuiwasilisha kwa DGI ifikapo tarehe 7 ya mwezi unaofuata. Mabanda matano ya hatua ya kila mwezi yanaanzia 0% hadi 36%.</p>"],
  ["<p>Mali uses the West African CFA franc (XOF), shared with 7 other WAEMU member states (Senegal, Côte d'Ivoire, Burkina Faso, Niger, Togo, Benin, Guinea-Bissau). XOF is fixed to EUR at 655.957 and guaranteed by the French Treasury, providing exchange rate stability.</p>", "<p>Mali hutumia faranga ya CFA ya Afrika Magharibi (XOF), inayoshirikiwa na nchi nyingine 7 wanachama wa WAEMU (Senegal, Côte d'Ivoire, Burkina Faso, Niger, Togo, Benin, na Guinea-Bissau). XOF imefungwa kwa EUR kwa kiwango cha 655.957 na imehakikishwa na Hazina ya Ufaransa, jambo linalosaidia uthabiti wa kiwango cha ubadilishaji.</p>"],
  ['<p>The top ITS rate in Mali is 36%, applying to monthly taxable income above XOF 175,000 (approximately XOF 2,100,000/year or about USD 3,500/year). This is one of the higher top rates in WAEMU. The effective rate is lower because only income above each threshold is taxed at that band rate, and standard family relief can reduce the final ITS due.</p>', '<p>Kiwango cha juu cha ITS nchini Mali ni 36%, na hutumika kwa mapato ya mwezi yanayotozwa kodi juu ya XOF 175,000 (takriban XOF 2,100,000 kwa mwaka au karibu USD 3,500 kwa mwaka). Hiki ni mojawapo ya viwango vya juu ndani ya WAEMU. Kiwango halisi huwa cha chini kwa sababu ni mapato yaliyo juu ya kila kizingiti pekee yanayotozwa kwa kiwango cha bendi hiyo, na unafuu wa kawaida wa familia unaweza kupunguza ITS ya mwisho inayodaiwa.</p>'],
  ['<p>ITS (PAYE) must be filed and paid to DGI by the 7th day of the month following the payroll month. INPS contributions are remitted separately to INPS. Late payment attracts penalties under the Code Général des Impôts. Employers must file a monthly return even for nil-tax months.</p>', '<p>ITS (PAYE) lazima iwasilishwe na kulipwa kwa DGI ifikapo siku ya 7 ya mwezi unaofuata baada ya mwezi wa mishahara. Michango ya INPS huwasilishwa kando kwa INPS. Malipo ya kuchelewa huvutia adhabu chini ya Code Général des Impôts. Waajiri lazima wawasilishe taarifa ya kila mwezi hata kwa miezi isiyo na kodi.</p>'],
  ["<p>Mali's top ITS rate is 36%, applying to monthly taxable income above XOF 175,000 (approximately XOF 2,100,000/year or about USD 3,500/year). This is one of the higher top rates in WAEMU. The kiwango halisi is lower because only income above each threshold is taxed at that band's rate, and standard unafuu wa familia can reduce the final ITS due.</p>", '<p>Kiwango cha juu cha ITS nchini Mali ni 36%, na hutumika kwa mapato ya mwezi yanayotozwa kodi juu ya XOF 175,000 (takriban XOF 2,100,000 kwa mwaka au karibu USD 3,500 kwa mwaka). Hiki ni mojawapo ya viwango vya juu ndani ya WAEMU. Kiwango halisi huwa cha chini kwa sababu ni mapato yaliyo juu ya kila kizingiti pekee yanayotozwa kwa kiwango cha bendi hiyo, na unafuu wa kawaida wa familia unaweza kupunguza ITS ya mwisho inayodaiwa.</p>'],
];

const nigerExact = [
  ['<span class="eyebrow">Niger Tax FAQ</span>', '<span class="eyebrow">Maswali ya Kodi ya Niger</span>'],
  ['<summary>What are the Niger PAYE tax bands for 2025/26?</summary>', '<summary>Mabanda ya kodi ya PAYE ya Niger kwa 2025/26 ni yapi?</summary>'],
  ['<summary>Is CNSS contribution deductible from IRPP taxable income?</summary>', '<summary>Je, mchango wa CNSS unapunguzwa kutoka mapato ya IRPP yanayotozwa kodi?</summary>'],
  ['<summary>What is IRPP in Niger?</summary>', '<summary>IRPP ni nini nchini Niger?</summary>'],
  ['<summary>What currency does Niger use?</summary>', '<summary>Niger hutumia sarafu gani?</summary>'],
  ['<summary>What is the top PAYE rate in Niger?</summary>', '<summary>Kiwango cha juu cha PAYE nchini Niger ni kipi?</summary>'],
  ['<summary>When must employers remit PAYE to DGI Niger?</summary>', '<summary>Waajiri wanapaswa kuwasilisha PAYE kwa DGI Niger lini?</summary>'],
  ["Unlike many anglophone African countries, Niger has no Skills Development Levy or Workers Compensation Fund equivalents — employer obligations are limited to CNSS. The top IRPP rate of 35% applies above XOF 2,000,000/month — significantly higher than most WAEMU peers' top thresholds. Employers must withhold IRPP monthly and remit to DGI by the 7th of the following month.", 'Tofauti na nchi nyingi za Afrika zinazotumia Kiingereza, Niger haina toleo la Skills Development Levy wala Workers Compensation Fund — wajibu wa mwajiri umewekewa CNSS pekee. Kiwango cha juu cha IRPP cha 35% hutumika juu ya XOF 2,000,000/mwezi — juu zaidi kuliko vizingiti vya juu vya wenzao wengi wa WAEMU. Waajiri lazima wakate IRPP kila mwezi na kuiwasilisha kwa DGI kufikia tarehe 7 ya mwezi unaofuata.'],
  ['Nine monthly bands under DGI IRPP: 0% on first XOF 25,000; 1% on 25,001–50,000; 2% on 50,001–80,000; 7.5% on 80,001–120,000; 11% on 120,001–200,000; 16% on 200,001–500,000; 22% on 500,001–1,000,000; 30% on 1,000,001–2,000,000; 35% above 2,000,000. Annual Kizingiti kisichotozwa kodi: XOF 300,000. Bands applied against taxable income after CNSS deduction.', 'Mabanda tisa ya kila mwezi chini ya DGI IRPP: 0% kwa XOF 25,000 za kwanza; 1% kwa 25,001–50,000; 2% kwa 50,001–80,000; 7.5% kwa 80,001–120,000; 11% kwa 120,001–200,000; 16% kwa 200,001–500,000; 22% kwa 500,001–1,000,000; 30% kwa 1,000,001–2,000,000; 35% juu ya 2,000,000. Kizingiti cha mwaka kisichotozwa kodi ni XOF 300,000. Mabanda hutumika kwa mapato yanayotozwa kodi baada ya punguzo la CNSS.'],
  ['IRPP (PAYE) must be filed and paid to DGI by the 7th day of the following month. CNSS contributions are remitted separately. Late payment attracts penalties under the Code Général des Impôts. Employers must file a monthly return even for nil-tax months.', 'IRPP (PAYE) lazima iwasilishwe na kulipwa kwa DGI ifikapo siku ya 7 ya mwezi unaofuata. Michango ya CNSS huwasilishwa kando. Malipo ya kuchelewa huvutia adhabu chini ya Code Général des Impôts. Waajiri lazima wawasilishe taarifa ya kila mwezi hata kwa miezi isiyo na kodi.'],
  ['5.25% employee retirement — capped at XOF 500,000 base', '5.25% ya pensheni ya mfanyakazi — kikomo cha msingi XOF 500,000'],
  ['Kokotoa mshahara wako kwanza — nitachambua your Niger IRPP position, kueleza CNSS deductibility, and give specific optimisation tips.', 'Kokotoa mshahara wako kwanza — nitachambua hali yako ya IRPP ya Niger, kueleza jinsi CNSS inavyopunguzwa kwenye kodi, na kutoa vidokezo mahsusi vya kuboresha kodi.'],
  ['Imehesabiwa kwa mwezi kwa mapato yanayotozwa kodi (gross minus deductible employee CNSS retirement contribution when applicable). Annual Kizingiti kisichotozwa kodi: XOF 300,000. Niger CNSS retirement contributions are subject to an official annual ceiling of XOF 6,000,000.', 'Imehesabiwa kwa mwezi kwa mapato yanayotozwa kodi (ghafi ukiondoa mchango wa pensheni wa CNSS wa mfanyakazi unapohusika). Kizingiti cha mwaka kisichotozwa kodi ni XOF 300,000. Michango ya pensheni ya CNSS ya Niger iko chini ya kikomo rasmi cha mwaka cha XOF 6,000,000.'],
  ['Salary-worker case: employee retirement 5.25% plus employer social charges about 16.9%, within the official annual ceiling of XOF 6,000,000. Detached civil servants use a special employer-only 10.15% case.', 'Mfano wa mfanyakazi wa mishahara: pensheni ya mfanyakazi ni 5.25% pamoja na michango ya kijamii ya mwajiri ya takriban 16.9%, ndani ya kikomo rasmi cha mwaka cha XOF 6,000,000. Watumishi wa umma waliopangiwa hutumia hali maalum ya 10.15% ya mwajiri pekee.'],
  ['Niger\'s personal income tax on employment (IRPP — Impôt sur le Revenu des Personnes Physiques) is administered by DGI (Direction Générale des Impôts). The system uses nine monthly progressive bands from 0% to 35%, making it one of the most graduated structures in WAEMU. Tax is calculated on taxable income after deducting the employee CNSS retirement contribution when the salary-worker CNSS case applies.', 'Kodi ya mapato ya ajira ya Niger (IRPP — Impôt sur le Revenu des Personnes Physiques) inasimamiwa na DGI (Direction Générale des Impôts). Mfumo hutumia mabanda tisa ya kila mwezi ya hatua kutoka 0% hadi 35%, na kuufanya kuwa mojawapo ya miundo iliyo na hatua nyingi zaidi ndani ya WAEMU. Kodi hukokotolewa kwenye mapato yanayotozwa kodi baada ya kuondoa mchango wa pensheni wa CNSS wa mfanyakazi unapohusika kwenye mfano wa mfanyakazi wa mishahara wa CNSS.'],
  ['Yes — the employee\'s CNSS retirement contribution (5.25%, within the official annual ceiling of XOF 6,000,000) is deductible from gross pay before calculating IRPP (Niger PAYE). This reduces taxable income and therefore your tax. CNSS is administered by the Caisse Nationale de Sécurité Sociale.', 'Ndiyo — mchango wa pensheni wa CNSS wa mfanyakazi (5.25%, ndani ya kikomo rasmi cha mwaka cha XOF 6,000,000) hupunguzwa kutoka malipo ghafi kabla ya kukokotoa IRPP (PAYE ya Niger). Hii hupunguza mapato yanayotozwa kodi na hivyo kodi yako. CNSS inasimamiwa na Caisse Nationale de Sécurité Sociale.'],
  ['Detached civil servants use the special employer-only 10.15% CNSS case in the CNSS employer guide. This page removes the employee CNSS deduction in that mode and keeps IRPP on gross salary.', 'Watumishi wa umma waliopangiwa hutumia hali maalum ya CNSS ya 10.15% ya mwajiri pekee katika mwongozo wa waajiri wa CNSS. Ukurasa huu huondoa punguzo la CNSS la mfanyakazi kwenye modi hiyo na kuacha IRPP kwenye mshahara ghafi.'],
  ['⚠ Secondary employment: flat 30% applied to full gross — no tax-free band, no CNSS deduction for IRPP purposes.', '⚠ Ajira ya pili: 30% ya moja kwa moja imetumika kwenye ghafi yote — hakuna bendi isiyotozwa kodi na hakuna punguzo la CNSS kwa madhumuni ya IRPP.'],
  ["<p>Niger's top IRPP rate is 35%, applying to monthly taxable income above XOF 2,000,000. The graduated structure starts very low (1% and 2%) for middle incomes, rising steeply to 22%, 30%, and 35% for higher earners. This multi-band structure is designed to protect lower-income workers.</p>", '<p>Kiwango cha juu cha IRPP nchini Niger ni 35%, na hutumika kwa mapato ya mwezi yanayotozwa kodi juu ya XOF 2,000,000. Muundo wa hatua huanza kwa viwango vya chini sana (1% na 2%) kwa mapato ya kati, kisha hupanda kwa kasi hadi 22%, 30%, na 35% kwa wanaopata zaidi. Muundo huu wa mabanda mengi umeundwa kulinda wafanyakazi wa kipato cha chini.</p>'],
  ["<p>Niger uses the West African CFA franc (XOF), shared with Mali, Senegal, Côte d'Ivoire, Burkina Faso, and other WAEMU members. XOF is fixed to the euro at 655.957. The Kizingiti kisichotozwa kodi is XOF 25,000/month (XOF 300,000/year), relatively low but partly offset by the very low initial rates of 1% and 2% in the early bands.</p>", "<p>Niger hutumia faranga ya CFA ya Afrika Magharibi (XOF), inayoshirikiwa na Mali, Senegal, Côte d'Ivoire, Burkina Faso, na wanachama wengine wa WAEMU. XOF imefungwa kwa euro kwa kiwango cha 655.957. Kizingiti kisichotozwa kodi ni XOF 25,000 kwa mwezi (XOF 300,000 kwa mwaka), kikiwa cha chini kiasi lakini sehemu yake inafidiwa na viwango vya mwanzo vya chini sana vya 1% na 2% katika mabanda ya awali.</p>"],
  ["<p>Niger uses the West African CFA franc (XOF), shared with seven other WAEMU states including Mali, Senegal, and Côte d'Ivoire. XOF is fixed to the euro at 655.957, providing exchange rate stability. All PAYE calculations in Niger are denominated in XOF.</p>", "<p>Niger hutumia faranga ya CFA ya Afrika Magharibi (XOF), inayoshirikiwa na nchi nyingine saba za WAEMU wakiwemo Mali, Senegal, na Côte d'Ivoire. XOF imefungwa kwa euro kwa kiwango cha 655.957, jambo linalosaidia uthabiti wa kiwango cha ubadilishaji. Hesabu zote za PAYE nchini Niger hufanywa kwa XOF.</p>"],
  ["<p>Niger uses the West African CFA franc (XOF), shared with Mali, Senegal, Côte d'Ivoire, Burkina Faso, and other WAEMU members. XOF is fixed to the euro at 655.957. The Kizingiti kisichotozwa kodi is XOF 25,000/month (XOF 300,000/year), relatively low but partly offset by the very low initial rates of 1% and 2% in the early bands.</p>", "<p>Niger hutumia faranga ya CFA ya Afrika Magharibi (XOF), inayoshirikiwa na Mali, Senegal, Côte d'Ivoire, Burkina Faso, na wanachama wengine wa WAEMU. XOF imefungwa kwa euro kwa kiwango cha 655.957. Kizingiti kisichotozwa kodi ni XOF 25,000 kwa mwezi (XOF 300,000 kwa mwaka), kikiwa cha chini kiasi lakini sehemu yake inafidiwa na viwango vya mwanzo vya chini sana vya 1% na 2% katika mabanda ya awali.</p>"],
  ["<p>Niger uses the West African CFA franc (XOF), shared with seven other WAEMU states including Mali, Senegal, and Côte d'Ivoire. XOF is fixed to the euro at 655.957, providing exchange rate stability. All PAYE calculations in Niger are denominated in XOF.</p>", "<p>Niger hutumia faranga ya CFA ya Afrika Magharibi (XOF), inayoshirikiwa na nchi nyingine saba za WAEMU wakiwemo Mali, Senegal, na Côte d'Ivoire. XOF imefungwa kwa euro kwa kiwango cha 655.957, jambo linalosaidia uthabiti wa kiwango cha ubadilishaji. Hesabu zote za PAYE nchini Niger hufanywa kwa XOF.</p>"],
  ['<p>CNSS employee retirement: 5.25% within the official annual ceiling of XOF 6,000,000, deductible before IRPP. Currency: XOF (WAEMU CFA franc), fixed to EUR at 655.957.</p>', '<p>Pensheni ya CNSS ya mfanyakazi: 5.25% ndani ya kikomo rasmi cha mwaka cha XOF 6,000,000, hupunguzwa kabla ya IRPP. Sarafu: XOF (faranga ya CFA ya WAEMU), iliyofungwa kwa EUR kwa kiwango cha 655.957.</p>'],
  ["<p>IRPP (Impôt sur le Revenu des Personnes Physiques) is Niger's personal income tax, applied to employment income as PAYE. It is administered by DGI (Direction Générale des Impôts).</p>", '<p>IRPP (Impôt sur le Revenu des Personnes Physiques) ni kodi ya mapato ya binafsi ya Niger, inayotumika kwa mapato ya ajira kama PAYE. Inasimamiwa na DGI (Direction Générale des Impôts).</p>'],
  ['<tr><td style="width:30%"><span class="src">CGI Niger</span>Code Général des Impôts</td><td style="color:#6b7280;font-size:8pt">Progressive IRPP on employment income. Nine monthly bands 0%–35%. CNSS contribution unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi. Administered by DGI Niger.</td></tr>', '<tr><td style="width:30%"><span class="src">CGI Niger</span>Code Général des Impôts</td><td style="color:#6b7280;font-size:8pt">IRPP ya hatua kwenye mapato ya ajira. Mabanda tisa ya kila mwezi kutoka 0% hadi 35%. Mchango wa CNSS unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi. Inasimamiwa na DGI Niger.</td></tr>'],
  ["<p style=\"font-size:0.85rem;color:#475569;line-height:1.65;margin-bottom:0;\">Niger uses the West African CFA franc (XOF), shared with Mali, Senegal, Côte d'Ivoire, Burkina Faso, and other WAEMU members. XOF is fixed to the euro at 655.957. The Kizingiti kisichotozwa kodi is XOF 25,000/mwezi (XOF 300,000/mwaka), relatively low but partly offset by the very low initial rates of 1% and 2% in the early bands.</p>", "<p style=\"font-size:0.85rem;color:#475569;line-height:1.65;margin-bottom:0;\">Niger hutumia faranga ya CFA ya Afrika Magharibi (XOF), inayoshirikiwa na Mali, Senegal, Côte d'Ivoire, Burkina Faso, na wanachama wengine wa WAEMU. XOF imefungwa kwa euro kwa kiwango cha 655.957. Kizingiti kisichotozwa kodi ni XOF 25,000 kwa mwezi (XOF 300,000 kwa mwaka), kikiwa cha chini kiasi lakini sehemu yake inafidiwa na viwango vya mwanzo vya chini sana vya 1% na 2% katika mabanda ya awali.</p>"],
  ['<p style="font-size:0.85rem;color:#475569;line-height:1.65;margin-bottom:0;">CNSS (Caisse Nationale de Sécurité Sociale) collects a 5.25% ya mfanyakazi retirement contribution, deductible from gross before IRPP calculation, plus employer charges for pensions, family benefits, work-injury cover, and ANPE. The CNSS employer guide applies an official annual ceiling of XOF 6,000,000 to the contribution base. Niger\'s nine-band structure differs from most WAEMU peers which typically use fewer, broader bands.</p>', '<p style="font-size:0.85rem;color:#475569;line-height:1.65;margin-bottom:0;">CNSS (Caisse Nationale de Sécurité Sociale) hukusanya mchango wa pensheni wa mfanyakazi wa 5.25%, unaopunguzwa kutoka mshahara ghafi kabla ya hesabu ya IRPP, pamoja na michango ya mwajiri kwa pensheni, mafao ya familia, bima ya ajali kazini, na ANPE. Mwongozo wa waajiri wa CNSS hutumia kikomo rasmi cha mwaka cha XOF 6,000,000 kwenye msingi wa michango. Muundo wa Niger wa mabanda tisa unatofautiana na nchi nyingi za WAEMU ambazo kwa kawaida hutumia mabanda machache na mapana zaidi.</p>'],
  ['<div class="band-row"><span class="band-range">CNSS ya Mfanyakazi retirement</span><span class="band-rate">5.25% up to XOF 500,000/mwezi equivalent</span></div>', '<div class="band-row"><span class="band-range">Pensheni ya CNSS ya mfanyakazi</span><span class="band-rate">5.25% hadi sawa na XOF 500,000 kwa mwezi</span></div>'],
  ['<div class="band-row"><span class="band-range">Employer social charges</span><span class="band-rate">16.9% standard salary-worker case</span></div>', '<div class="band-row"><span class="band-range">Michango ya kijamii ya mwajiri</span><span class="band-rate">16.9% kwa mfano wa kawaida wa mfanyakazi wa mishahara</span></div>'],
  ['<p class="band-note">CNSS (Caisse Nationale de Sécurité Sociale) employee retirement contribution is unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi before IRPP. The CNSS employer guide also shows a detached-civil-servant case with employer-only 10.15% charges.</p>', '<p class="band-note">Mchango wa pensheni wa CNSS wa mfanyakazi unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi kabla ya IRPP. Mwongozo wa waajiri wa CNSS pia unaonyesha hali ya mtumishi wa umma aliyepangiwa yenye michango ya 10.15% ya mwajiri pekee.</p>'],
  ['<p>IRPP (Impôt sur le Revenu des Personnes Physiques) is Niger\'s personal income tax, applied to employment income as PAYE. It is administered by DGI (Direction Générale des Impôts). The nine progressive monthly bands range from 0% to 35% — Niger has one of the most graduated systems among WAEMU members.</p>', '<p>IRPP (Impôt sur le Revenu des Personnes Physiques) ni kodi ya mapato ya binafsi ya Niger inayotumika kwa mapato ya ajira kama PAYE. Inasimamiwa na DGI (Direction Générale des Impôts). Mabanda tisa ya hatua ya kila mwezi yanatoka 0% hadi 35% — Niger ina mojawapo ya mifumo yenye hatua nyingi zaidi miongoni mwa wanachama wa WAEMU.</p>'],
];

const beninExact = [
  ['<p>The table below shows Benin\'s 2025/26 annual DGI income tax bands. Note that Benin\'s top rate is 25% — lower than many West African peers.</p>', '<p>Jedwali lililo hapa chini linaonyesha mabanda ya kodi ya mapato ya DGI ya Benin ya mwaka 2025/26. Kumbuka kwamba kiwango cha juu cha Benin ni 25% — chini kuliko nchi nyingi jirani za Afrika Magharibi.</p>'],
  ['<span class="eyebrow">Benin Tax FAQ</span>', '<span class="eyebrow">Maswali ya Kodi ya Benin</span>'],
  ['<summary>What are the Benin DGI progressive tax bands for 2025/26?</summary>', '<summary>Mabanda ya kodi ya hatua ya DGI ya Benin kwa 2025/26 ni yapi?</summary>'],
  ['<summary>Is CNPS contribution deductible from DGI taxable income?</summary>', '<summary>Je, mchango wa CNPS unapunguzwa kutoka mapato ya DGI yanayotozwa kodi?</summary>'],
  ['<summary>When are Benin PAYE taxes calculated and paid?</summary>', '<summary>Kodi za PAYE za Benin hukokotolewa na kulipwa lini?</summary>'],
  ['<summary>What is the total CNPS contribution rate in Benin?</summary>', '<summary>Jumla ya kiwango cha mchango wa CNPS nchini Benin ni kipi?</summary>'],
  ['<p>The total CNPS (Caisse Nationale de Prévoyance Sociale) contribution is 12% of gross salary: 2.5% paid by the employee (deductible from DGI taxable income) and 9.5% paid by the employer as an additional cost. There is no upper cap on CNPS contributions.</p>', '<p>Jumla ya mchango wa CNPS (Caisse Nationale de Prévoyance Sociale) ni 12% ya mshahara ghafi: 2.5% hulipwa na mfanyakazi (hupunguzwa kutoka mapato ya DGI yanayotozwa kodi) na 9.5% hulipwa na mwajiri kama gharama ya ziada. Hakuna kikomo cha juu cha michango ya CNPS.</p>'],
  ['<summary>Are there any other mandatory deductions in Benin?</summary>', '<summary>Je, kuna makato mengine ya lazima nchini Benin?</summary>'],
  ['<p>The ghafi ya mwaka salary you enter is divided by 12 to show a monthly equivalent salary. However, Benin income tax is calculated on annual total income, not monthly bands like some other countries. Use the monthly equivalent for salary planning purposes only.</p>', '<p>Mshahara ghafi wa mwaka unaoweka hugawanywa kwa 12 ili kuonyesha mshahara sawa wa mwezi. Hata hivyo, kodi ya mapato ya Benin hukokotolewa kwa jumla ya mapato ya mwaka, si kwa mabanda ya mwezi kama nchi nyingine. Tumia sawa ya mwezi kwa madhumuni ya kupanga mshahara tu.</p>'],
  ['CNPS employee contribution (2.5%) is fully unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi before DGI is calculated. Employer CNPS (9.5%) is an ni gharama ya ziada inayoonyeshwa kwenye chati ya mwajiri.', 'Mchango wa CNPS wa mfanyakazi (2.5%) unakubaliwa kikamilifu kama punguzo kutoka mapato yanayotozwa kodi kabla ya DGI kuhesabiwa. CNPS ya mwajiri (9.5%) ni gharama ya ziada inayoonyeshwa kwenye chati ya mwajiri.'],
  ['strip.innerHTML = `<strong>Jumla ya Gharama ya Mwajiri: ${fmt(RESULT.totalEmployerCostAnnual)}/year</strong><br>Gross + employer CNPS ${fmt(empCNPSCost)}/year (9.5%). VPS and other employer payroll items are excluded from this estimate.`;', 'strip.innerHTML = `<strong>Jumla ya Gharama ya Mwajiri: ${fmt(RESULT.totalEmployerCostAnnual)}/mwaka</strong><br>Ghafi + CNPS ya mwajiri ${fmt(empCNPSCost)}/mwaka (9.5%). VPS na vipengele vingine vya mishahara ya mwajiri havijajumuishwa kwenye makadirio haya.`;'],
  ['Employer CNPS (9.5%)', 'CNPS ya Mwajiri (9.5%)'],
  ['Employees contribute to <strong>CNPS</strong> (Caisse Nationale de Protection Sociale) at 2.5% of gross salary, with employers contributing 9.5%. CNPS contributions are unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi before DGI rates are applied. PAYE is remitted monthly to the DGI, while employer payroll filings can also include payroll items such as VPS that are not modeled in this employee take-home estimate.', 'Wafanyakazi huchangia <strong>CNPS</strong> (Caisse Nationale de Protection Sociale) kwa 2.5% ya mshahara ghafi, huku waajiri wakichangia 9.5%. Michango ya CNPS inakubaliwa kama punguzo kutoka mapato yanayotozwa kodi kabla ya viwango vya DGI kutumika. PAYE huwasilishwa kila mwezi kwa DGI, huku mafaili ya mishahara ya mwajiri yanaweza pia kujumuisha vipengele kama VPS ambavyo havijaonyeshwa kwenye makadirio haya ya mshahara halisi wa mfanyakazi.'],
  ['The annual gross salary you enter is divided by 12 to show a monthly equivalent salary. However, Benin income tax is calculated on annual total income, not monthly bands like some other countries. Use the monthly equivalent for salary planning purposes only.', 'Mshahara ghafi wa mwaka unaoweka hugawanywa kwa 12 ili kuonyesha mshahara sawa wa mwezi. Hata hivyo, kodi ya mapato ya Benin hukokotolewa kwa jumla ya mapato ya mwaka, si kwa mabanda ya mwezi kama nchi nyingine. Tumia sawa ya mwezi kwa madhumuni ya kupanga mshahara tu.'],
  ['This page estimates employee DGI and CNPS take-home only. Official employer payroll forms can also include VPS and other employer-side items that are excluded from the employer-cost figure shown here.', 'Ukurasa huu unakadiria tu mshahara halisi wa mfanyakazi baada ya DGI na CNPS. Fomu rasmi za mishahara za mwajiri zinaweza pia kujumuisha VPS na vipengele vingine vya upande wa mwajiri ambavyo havijajumuishwa kwenye hesabu ya gharama ya mwajiri iliyoonyeshwa hapa.'],
  ["Benin's PAYE system is administered by the <strong>DGI</strong> (Direction Générale des Impôts) using seven progressive annual bands from 0% to 25%. The Kizingiti kisichotozwa kodi is XOF 300,000 per year (XOF 25,000 per month). Benin uses the West African CFA Franc (XOF), shared with other UEMOA member states including Senegal and Côte d'Ivoire.", 'Mfumo wa PAYE wa Benin unasimamiwa na <strong>DGI</strong> (Direction Générale des Impôts) kwa kutumia mabanda saba ya mwaka ya hatua kutoka 0% hadi 25%. Kizingiti kisichotozwa kodi ni XOF 300,000 kwa mwaka (XOF 25,000 kwa mwezi). Benin hutumia faranga ya CFA ya Afrika Magharibi (XOF), inayoshirikiwa na nchi nyingine wanachama wa UEMOA kama Senegal na Côte d’Ivoire.'],
  ['<p>Seven annual bands: 0% on first XOF 300,000; 2% on XOF 300,001–600,000; 5% on XOF 600,001–1,200,000; 10% on XOF 1,200,001–2,400,000; 15% on XOF 2,400,001–4,800,000; 20% on XOF 4,800,001–9,600,000; 25% above XOF 9,600,000. All rates apply to taxable income after CNPS deduction.</p>', '<p>Kuna mabanda saba ya mwaka: 0% kwa XOF 300,000 za kwanza; 2% kwa XOF 300,001–600,000; 5% kwa XOF 600,001–1,200,000; 10% kwa XOF 1,200,001–2,400,000; 15% kwa XOF 2,400,001–4,800,000; 20% kwa XOF 4,800,001–9,600,000; na 25% juu ya XOF 9,600,000. Viwango vyote hutumika kwa mapato yanayotozwa kodi baada ya punguzo la CNPS.</p>'],
  ["<p>Yes — the employee's mandatory 2.5% CNPS contribution is fully deductible from gross pay before calculating DGI. This reduces your taxable income and therefore your DGI tax. The employer's 9.5% contribution is a separate employer cost, not deducted from your pay.</p>", '<p>Ndiyo — mchango wa lazima wa CNPS wa mfanyakazi wa 2.5% hupunguzwa kikamilifu kutoka mshahara ghafi kabla ya kukokotoa DGI. Hii hupunguza mapato yako yanayotozwa kodi na hivyo kodi yako ya DGI. Mchango wa mwajiri wa 9.5% ni gharama tofauti ya mwajiri na haukatwi kutoka kwenye malipo yako.</p>'],
  ['<p>Benin PAYE is calculated annually based on total employment income for the fiscal year. Employers withhold PAYE monthly from salaries and remit to DGI by the 15th of the following month. Annual reconciliation occurs at year-end.</p>', '<p>PAYE ya Benin hukokotolewa kwa mwaka kulingana na jumla ya mapato ya ajira ya mwaka wa fedha. Waajiri hukata PAYE kila mwezi kutoka mishahara na kuiwasilisha kwa DGI ifikapo tarehe 15 ya mwezi unaofuata. Usawazishaji wa mwaka hufanyika mwishoni mwa mwaka.</p>'],
  ['<p>Beyond DGI income tax and CNPS, official Benin payroll filings can also include employer-side payroll items such as VPS. This calculator focuses on employee DGI and CNPS, plus employer CNPS cost, so contract-specific deductions such as health insurance or union dues are not included.</p>', '<p>Mbali na kodi ya mapato ya DGI na CNPS, mafaili rasmi ya mishahara ya Benin yanaweza pia kujumuisha vipengele vya upande wa mwajiri kama VPS. Kikokotoo hiki kinazingatia DGI na CNPS ya mfanyakazi pamoja na gharama ya CNPS ya mwajiri, hivyo makato ya mkataba maalum kama bima ya afya au ada za chama hayajajumuishwa.</p>'],
];

const chadExact = [
  ['<p>The table below shows Chad\'s 2025/26 annual IRPP bands. Note the top rate of 40% — one of the highest in Central Africa. This calculator applies these bands after the CNPS deduction.</p>', '<p>Jedwali lililo hapa chini linaonyesha mabanda ya IRPP ya Chad ya mwaka 2025/26. Kumbuka kiwango cha juu cha 40% — mojawapo ya viwango vya juu zaidi Afrika ya Kati. Kikokotoo hiki hutumia mabanda haya baada ya punguzo la CNPS.</p>'],
  ['<span class="eyebrow">Chad Tax FAQ</span>', '<span class="eyebrow">Maswali ya Kodi ya Chad</span>'],
  ['<summary>What is CNPS and how much do employees contribute?</summary>', '<summary>CNPS ni nini na wafanyakazi huchangia kiasi gani?</summary>'],
  ['<p>The DGI (Direction Générale des Impôts) administers IRPP and all income taxes in Chad. Employers must withhold IRPP from employee salaries monthly and remit to the DGI by the 15th of the following month. CNPS contributions are administered separately by the CNPS office.</p>', '<p>DGI (Direction Générale des Impôts) husimamia IRPP na kodi zote za mapato nchini Chad. Waajiri lazima wakate IRPP kutoka mishahara ya wafanyakazi kila mwezi na kuiwasilisha kwa DGI ifikapo tarehe 15 ya mwezi unaofuata. Michango ya CNPS inasimamiwa kando na ofisi ya CNPS.</p>'],
  ['<summary>When must employers pay IRPP to the DGI?</summary>', '<summary>Waajiri wanapaswa kulipa IRPP kwa DGI lini?</summary>'],
  ['<summary>What is the Kizingiti kisichotozwa kodi in Chad?</summary>', '<summary>Kizingiti kisichotozwa kodi nchini Chad ni kipi?</summary>'],
  ['<p>The annual Kizingiti kisichotozwa kodi is XAF 800,000 (approximately XAF 66,667 per month). Employment income below this is msamaha from IRPP. Chad\'s top rate of 40% applies to annual income above XAF 23,200,000 — one of the highest marginal rates in Central Africa.</p>', '<p>Kizingiti cha mwaka kisichotozwa kodi ni XAF 800,000 (takriban XAF 66,667 kwa mwezi). Mapato ya ajira yaliyo chini ya kiwango hiki yana msamaha wa IRPP. Kiwango cha juu cha Chad cha 40% hutumika kwa mapato ya mwaka yanayozidi XAF 23,200,000 — mojawapo ya viwango vya juu zaidi vya ukingo Afrika ya Kati.</p>'],
  ['<summary>What currency does Chad use for payroll?</summary>', '<summary>Chad hutumia sarafu gani kwa mishahara?</summary>'],
  ['CNPS employee contribution (3.5%) is fully unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi before IRPP is calculated. Employer CNPS (16.5%) is an ni gharama ya ziada inayoonyeshwa kwenye chati ya mwajiri.', 'Mchango wa CNPS wa mfanyakazi (3.5%) unakubaliwa kikamilifu kama punguzo kutoka mapato yanayotozwa kodi kabla ya IRPP kuhesabiwa. CNPS ya mwajiri (16.5%) ni gharama ya ziada inayoonyeshwa kwenye chati ya mwajiri.'],
  ['Monthly equivalent of annual IRPP bands (annual ÷ 12). CNPS employee contribution (3.5%) is deductible before applying IRPP rates. Annual Kizingiti kisichotozwa kodi: XAF 800,000.', 'Sawa ya mwezi ya mabanda ya IRPP ya mwaka (mwaka ÷ 12). Mchango wa CNPS wa mfanyakazi (3.5%) hupunguzwa kabla ya kutumia viwango vya IRPP. Kizingiti cha mwaka kisichotozwa kodi ni XAF 800,000.'],
  ['Employee CNPS contribution', 'Mchango wa CNPS wa Mfanyakazi'],
  ['Employer CNPS contribution', 'Mchango wa CNPS wa Mwajiri'],
  ["CNPS (Caisse Nationale de Prévoyance Sociale) is Chad's mandatory social security fund. Employees contribute 3.5% of gross salary and employers contribute 16.5%. The employee 3.5% is unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi before IRPP is calculated, slightly reducing your income tax liability.", 'CNPS (Caisse Nationale de Prévoyance Sociale) ni mfuko wa lazima wa hifadhi ya jamii wa Chad. Wafanyakazi huchangia 3.5% ya mshahara ghafi na waajiri huchangia 16.5%. Asilimia 3.5 ya mfanyakazi inakubaliwa kama punguzo kutoka mapato yanayotozwa kodi kabla ya IRPP kuhesabiwa, hivyo hupunguza kidogo wajibu wako wa kodi ya mapato.'],
  ['<tr><td><span class="src">CNPS</span>Social Security</td><td style="color:#6b7280;font-size:8pt">Employee 3.5% + Employer 16.5% of gross salary. Caisse Nationale de Prévoyance Sociale covers all formal sector employees. No skills levy or workers compensation fund in Chad.</td></tr>', '<tr><td><span class="src">CNPS</span>Hifadhi ya Jamii</td><td style="color:#6b7280;font-size:8pt">3.5% ya mfanyakazi + 16.5% ya mwajiri kwenye mshahara ghafi. Caisse Nationale de Prévoyance Sociale inahudumia wafanyakazi wote wa sekta rasmi. Hakuna skills levy wala workers compensation fund nchini Chad.</td></tr>'],
  ['Chad uses the XAF (Central African CFA Franc), shared with five other CEMAC member states. All salary inputs, tax calculations, and CNPS contributions are denominated in XAF. The XAF is pegged to the Euro at a fixed rate managed by the BEAC central bank.', 'Chad hutumia XAF (faranga ya CFA ya Afrika ya Kati), inayoshirikiwa na nchi nyingine tano wanachama wa CEMAC. Ingizo zote za mishahara, hesabu za kodi, na michango ya CNPS hupimwa kwa XAF. XAF imefungwa kwa Euro kwa kiwango cha kudumu kinachosimamiwa na benki kuu ya BEAC.'],
  ["Chad's personal income tax (IRPP — Impôt sur le Revenu des Personnes Physiques) is administered by the <strong>DGI</strong> (Direction Générale des Impôts). The system uses six progressive annual bands from 0% to 40%, with a Kizingiti kisichotozwa kodi of XAF 800,000 per year (approximately XAF 66,667 per month). IRPP withheld by employers is due by the 15th of the following month.", 'Kodi ya mapato ya binafsi ya Chad (IRPP — Impôt sur le Revenu des Personnes Physiques) inasimamiwa na <strong>DGI</strong> (Direction Générale des Impôts). Mfumo huu hutumia mabanda sita ya mwaka ya hatua kutoka 0% hadi 40%, na kizingiti kisichotozwa kodi cha XAF 800,000 kwa mwaka (takriban XAF 66,667 kwa mwezi). IRPP inayokatwa na waajiri inapaswa kuwasilishwa ifikapo tarehe 15 ya mwezi unaofuata.'],
  ["All formal sector employees must contribute to <strong>CNPS</strong> (Caisse Nationale de Prévoyance Sociale) — 3.5% of gross salary, with employers contributing 16.5%. The employee's CNPS contribution is unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi before IRPP is calculated. Chad uses XAF (Central African CFA Franc), shared with other CEMAC member states.", 'Wafanyakazi wote wa sekta rasmi lazima wachangie <strong>CNPS</strong> (Caisse Nationale de Prévoyance Sociale) — 3.5% ya mshahara ghafi, huku waajiri wakichangia 16.5%. Mchango wa CNPS wa mfanyakazi unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi kabla ya IRPP kuhesabiwa. Chad hutumia XAF (faranga ya CFA ya Afrika ya Kati), inayoshirikiwa na nchi nyingine wanachama wa CEMAC.'],
  ['<tr><td style="width:30%"><span class="src">CGI Chad</span>Code Général des Impôts</td><td style="color:#6b7280;font-size:8pt">Progressive IRPP on employment income. Six annual bands 0%–40%. CNPS employee contribution (3.5%) unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi. Administered by DGI.</td></tr>', '<tr><td style="width:30%"><span class="src">CGI Chad</span>Code Général des Impôts</td><td style="color:#6b7280;font-size:8pt">IRPP ya hatua kwenye mapato ya ajira. Mabanda sita ya mwaka kutoka 0% hadi 40%. Mchango wa CNPS wa mfanyakazi (3.5%) unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi. Inasimamiwa na DGI.</td></tr>'],
  ['<span class="card-sub">Chad Currency · XAF</span>', '<span class="card-sub">Sarafu ya Chad · XAF</span>'],
  ['<div class="f-label"><span class="f-label-text">Sector</span><span class="f-hint">Huamua mfuko wa hifadhi ya jamii</span></div>', '<div class="f-label"><span class="f-label-text">Sekta</span><span class="f-hint">Huamua mfuko wa hifadhi ya jamii</span></div>'],
  ['<p class="band-note">CNPS (Caisse Nationale de Prévoyance Sociale) covers all formal sector employees. Employee 3.5% is unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi before IRPP calculation. IRPP due to DGI by 15th of following month.</p>', '<p class="band-note">CNPS (Caisse Nationale de Prévoyance Sociale) inahudumia wafanyakazi wote wa sekta rasmi. Asilimia 3.5 ya mfanyakazi inakubaliwa kama punguzo kutoka mapato yanayotozwa kodi kabla ya hesabu ya IRPP. IRPP inapaswa kuwasilishwa kwa DGI ifikapo tarehe 15 ya mwezi unaofuata.</p>'],
  ['<p>Employer withholding (IRPP) must be filed and paid to the DGI by the 15th of the month following the payroll month. Late payments attract penalty interest under the Code Général des Impôts. Employers must file monthly returns even when no tax is withheld.</p>', '<p>Ukataji wa mwajiri (IRPP) lazima uwasilishwe na kulipwa kwa DGI ifikapo tarehe 15 ya mwezi unaofuata baada ya mwezi wa mishahara. Malipo ya kuchelewa huvutia riba ya adhabu chini ya Code Général des Impôts. Waajiri lazima wawasilishe taarifa za kila mwezi hata kama hakuna kodi iliyokatwa.</p>'],
  ['strip.innerHTML = `<strong>Jumla ya Gharama ya Mwajiri: ${fmt(RESULT.totalEmployerCostMonthly)}/month</strong><br>Gross + CNPS ${fmt(empSocial)}/mo (16.5% employer).`;', 'strip.innerHTML = `<strong>Jumla ya Gharama ya Mwajiri: ${fmt(RESULT.totalEmployerCostMonthly)}/mwezi</strong><br>Ghafi + CNPS ya mwajiri ${fmt(empSocial)}/mwezi (16.5% ya mwajiri).`;'],
  ['<tr><td>Employer CNPS (16.5%)</td><td class="num red">XAF ${Math.round(R.empSocial).toLocaleString()}</td></tr>', '<tr><td>CNPS ya mwajiri (16.5%)</td><td class="num red">XAF ${Math.round(R.empSocial).toLocaleString()}</td></tr>'],
  ['<p>Six annual bands: 0% on first XAF 800,000; 8% on XAF 800,001–2,400,000; 15% on XAF 2,400,001–5,200,000; 25% on XAF 5,200,001–11,200,000; 35% on XAF 11,200,001–23,200,000; 40% above XAF 23,200,000. Monthly equivalent: msamaha up to XAF 66,667/mwezi. CNPS (3.5%) is deducted before applying these rates.</p>', '<p>Mabanda sita ya mwaka: 0% kwa XAF 800,000 za kwanza; 8% kwa XAF 800,001–2,400,000; 15% kwa XAF 2,400,001–5,200,000; 25% kwa XAF 5,200,001–11,200,000; 35% kwa XAF 11,200,001–23,200,000; na 40% juu ya XAF 23,200,000. Sawa ya mwezi: msamaha hadi XAF 66,667 kwa mwezi. CNPS (3.5%) hukatwa kabla ya kutumia viwango hivi.</p>'],
];

const senegalExact = [
  ['<span class="eyebrow">Senegal Tax FAQ</span>', '<span class="eyebrow">Maswali ya Kodi ya Senegal</span>'],
  ['<summary>What are the Senegal DGID tax bands for 2025?</summary>', '<summary>Mabanda ya kodi ya DGID ya Senegal kwa 2025 ni yapi?</summary>'],
  ['<p>This page uses six annual DGID bands: 0% on first XOF 630,000; 20% on XOF 630,001–1,500,000; 30% on XOF 1,500,001–4,000,000; 35% on XOF 4,000,001–8,000,000; 37% on XOF 8,000,001–13,500,000; 40% above XOF 13,500,000. It is a standard annual salary estimate after the employee CSS deduction.</p>', '<p>Ukurasa huu unatumia mabanda sita ya mwaka ya DGID: 0% kwa XOF 630,000 za kwanza; 20% kwa XOF 630,001–1,500,000; 30% kwa XOF 1,500,001–4,000,000; 35% kwa XOF 4,000,001–8,000,000; 37% kwa XOF 8,000,001–13,500,000; na 40% juu ya XOF 13,500,000. Haya ni makadirio ya kawaida ya mshahara wa mwaka baada ya punguzo la CSS ya mfanyakazi.</p>'],
  ['<summary>Is CSS contribution deductible from DGID taxable income?</summary>', '<summary>Je, mchango wa CSS unapunguzwa kutoka mapato ya DGID yanayotozwa kodi?</summary>'],
  ['<summary>What is the CSS in Senegal?</summary>', '<summary>CSS ni nini nchini Senegal?</summary>'],
  ['<summary>When must employers remit DGID to tax authorities?</summary>', '<summary>Waajiri wanapaswa kuwasilisha DGID kwa mamlaka ya kodi lini?</summary>'],
  ['<summary>How is PAYE calculated in Senegal?</summary>', '<summary>PAYE ya Senegal hukokotolewaje?</summary>'],
  ['<summary>What is the Kizingiti kisichotozwa kodi in Senegal?</summary>', '<summary>Kizingiti kisichotozwa kodi nchini Senegal ni kipi?</summary>'],
  ['<summary>What is the total employer cost in Senegal?</summary>', '<summary>Jumla ya gharama ya mwajiri nchini Senegal ni kiasi gani?</summary>'],
  ['<summary>Is the AfroTools Senegal PAYE calculator free?</summary>', '<summary>Je, kikokotoo cha PAYE cha AfroTools cha Senegal ni cha bure?</summary>'],
  ['The Caisse de Sécurité Sociale (CSS) manages social security contributions. This calculator deducts the employee CSS contribution at 5.6% before DGID is computed. The employer-cost section uses a 9.4% employer baseline because the page is not yet modeling every additional retirement or sector-specific charge that can apply in Senegalese payroll.', 'Caisse de Sécurité Sociale (CSS) husimamia michango ya hifadhi ya jamii. Kikokotoo hiki hukata mchango wa CSS wa mfanyakazi wa 5.6% kabla ya DGID kuhesabiwa. Sehemu ya gharama ya mwajiri hutumia msingi wa 9.4% kwa mwajiri kwa sababu ukurasa huu bado hauonyeshi kila tozo ya ziada ya pensheni au ya kisekta inayoweza kutumika kwenye mishahara ya Senegal.'],
  ["The Caisse de Sécurité Sociale (CSS) is the mandatory social security scheme in Senegal. This page models the employee deduction at 5.6% of gross salary, while the employer-cost section uses the calculator's current 9.4% baseline rather than a universal payroll rate for every scheme.", 'Caisse de Sécurité Sociale (CSS) ni mpango wa lazima wa hifadhi ya jamii nchini Senegal. Ukurasa huu unaonyesha punguzo la mfanyakazi la 5.6% ya mshahara ghafi, huku sehemu ya gharama ya mwajiri ikitumia msingi wa sasa wa 9.4% wa kikokotoo badala ya kiwango cha jumla cha mishahara kwa kila mpango.'],
  ['This page annualises gross salary, deducts the employee CSS contribution when toggled on, applies the page\'s six-band DGID schedule, and returns annual take-home pay. It is a standard salary estimate rather than a full employer-by-employer payroll compliance engine.', 'Ukurasa huu hugeuza mshahara ghafi kuwa wa mwaka, hukata mchango wa CSS wa mfanyakazi unapowashwa, hutumia ratiba ya DGID ya mabanda sita ya ukurasa huu, na kurudisha mshahara halisi wa mwaka. Ni makadirio ya kawaida ya mshahara badala ya mfumo kamili wa ulinganifu wa mishahara wa mwajiri kwa mwajiri.'],
  ["<p>In the page's current model, the first XOF 630,000 of annual taxable income after the employee CSS deduction is taxed at 0%.</p>", '<p>Katika modeli ya sasa ya ukurasa huu, XOF 630,000 za kwanza za mapato ya mwaka yanayotozwa kodi baada ya punguzo la CSS ya mfanyakazi hutozwa kwa 0%.</p>'],
  ['<p style="font-size:0.85rem;color:#475569;line-height:1.65;margin-bottom:0;">Senegal uses the West African CFA Franc (XOF, FCFA), which is fixed at 655.957 XOF per Euro — providing currency stability for businesses. Senegal is one of Francophone Africa\'s most stable and diversified economies, with a population of approximately 17 million and a GDP of around $27 billion. The country is a member of ECOWAS and UEMOA, and cross-border trade with Côte d\'Ivoire, Mali, Mauritania, and Guinea is significant. Wave mobile money has disrupted the market with its flat 1% fee model.</p>', '<p style="font-size:0.85rem;color:#475569;line-height:1.65;margin-bottom:0;">Senegal hutumia faranga ya CFA ya Afrika Magharibi (XOF, FCFA), iliyofungwa kwa 655.957 XOF kwa Euro — jambo linalotoa uthabiti wa sarafu kwa biashara. Senegal ni mojawapo ya uchumi thabiti na uliotofautiana zaidi katika Afrika ya Kifaransa, ikiwa na idadi ya watu takriban milioni 17 na GDP ya karibu dola bilioni 27. Nchi hii ni mwanachama wa ECOWAS na UEMOA, na biashara ya kuvuka mipaka na Côte d\'Ivoire, Mali, Mauritania, na Guinea ni kubwa. Wave mobile money imevuruga soko kwa mfumo wake wa ada ya moja kwa moja ya 1%.</p>'],
  ["${bandRows || '<tr><td colspan=\"2\" style=\"color:#94A3B8;padding-left:14px\">Income in 0% band — no DGID due</td></tr>'}", "${bandRows || '<tr><td colspan=\"2\" style=\"color:#94A3B8;padding-left:14px\">Mapato yako yako kwenye bendi ya 0% — hakuna DGID inayodaiwa</td></tr>'}"],
  ['<p style="font-size:0.85rem;color:#475569;line-height:1.65;margin-bottom:0;">Senegal uses the West African CFA Franc (XOF, FCFA), which is fixed at 655.957 XOF per Euro — providing currency stability for businesses. Senegal is one of Francophone Africa\'s most stable and diversified economies, with a population of approximately 17 million and a GDP of around $27 billion. The country is a member of ECOWAS and UEMOA, and cross-border trade with Côte d\'Ivoire, Mali, Mauritania, and Guinea is significant. Wave mobile money has disrupted the market with its flat 1% fee model.</p>', '<p style="font-size:0.85rem;color:#475569;line-height:1.65;margin-bottom:0;">Senegal hutumia faranga ya CFA ya Afrika Magharibi (XOF, FCFA), iliyofungwa kwa 655.957 XOF kwa Euro — jambo linalotoa uthabiti wa sarafu kwa biashara. Senegal ni mojawapo ya uchumi thabiti na uliotofautiana zaidi katika Afrika ya Kifaransa, ikiwa na idadi ya watu takriban milioni 17 na GDP ya karibu dola bilioni 27. Nchi hii ni mwanachama wa ECOWAS na UEMOA, na biashara ya kuvuka mipaka na Côte d\'Ivoire, Mali, Mauritania, na Guinea ni kubwa. Wave mobile money imevuruga soko kwa mfumo wake wa ada ya moja kwa moja ya 1%.</p>'],
  ['<p style="font-size:0.85rem;color:#475569;line-height:1.65;margin-bottom:0;">Senegal\'s salary tax is administered by the Direction Générale des Impôts et Domaines (DGID) under the Code Général des Impôts. Employers withhold tax from salaries during the year and the final income tax is assessed on an annual basis. This page uses the site\'s current six-band annual model: 0% on the first XOF 630,000, then 20%, 30%, 35%, 37%, and 40% bands after the employee CSS deduction.</p>', '<p style="font-size:0.85rem;color:#475569;line-height:1.65;margin-bottom:0;">Kodi ya mshahara ya Senegal inasimamiwa na Direction Générale des Impôts et Domaines (DGID) chini ya Code Général des Impôts. Waajiri hukata kodi kutoka mishahara wakati wa mwaka na kodi ya mwisho ya mapato hutathminiwa kwa msingi wa mwaka. Ukurasa huu hutumia modeli ya sasa ya tovuti ya mabanda sita ya mwaka: 0% kwa XOF 630,000 za kwanza, kisha mabanda ya 20%, 30%, 35%, 37%, na 40% baada ya punguzo la CSS ya mfanyakazi.</p>'],
  ['<p>On this page, total employer cost is calculated as gross salary plus the calculator\'s 9.4% employer CSS baseline. Actual payroll cost can be higher if additional retirement, IPRES, or sector-specific charges apply.</p>', '<p>Kwenye ukurasa huu, jumla ya gharama ya mwajiri hukokotolewa kama mshahara ghafi pamoja na msingi wa CSS wa mwajiri wa 9.4% unaotumiwa na kikokotoo. Gharama halisi ya mishahara inaweza kuwa juu zaidi ikiwa pensheni ya ziada, IPRES, au tozo maalum za sekta zinatumika.</p>'],
  ['<p>Yes — the AfroTools Senegal PAYE calculator is completely free with no account required. It includes real-time DGID tax computation, CSS deductions, employer-cost estimates, charts, AI analysis, and downloadable summaries.</p>', '<p>Ndiyo — kikokotoo cha PAYE cha AfroTools cha Senegal ni cha bure kabisa bila kuhitaji akaunti. Kinajumuisha hesabu za kodi za DGID za papo hapo, makato ya CSS, makadirio ya gharama ya mwajiri, chati, uchambuzi wa AI, na muhtasari wa kupakua.</p>'],
  ['<p>Article 117 requires salary-tax withholdings for a given month to be paid within the first fifteen days of the following month. Employers should confirm their exact filing workflow with DGID and the applicable declarations for CSS and any retirement scheme.</p>', '<p>Kifungu cha 117 kinahitaji ukataji wa kodi ya mishahara wa mwezi fulani kulipwa ndani ya siku kumi na tano za kwanza za mwezi unaofuata. Waajiri wanapaswa kuthibitisha utaratibu wao halisi wa uwasilishaji na DGID pamoja na matamko yanayotumika kwa CSS na mpango wowote wa pensheni.</p>'],
  ['<p>This page currently shows employer cost with a 9.4% baseline employer CSS model rather than a universal Senegal payroll rate. Actual employer payroll cost can be higher where additional retirement or sector-specific contributions apply.</p>', '<p>Ukurasa huu kwa sasa unaonyesha gharama ya mwajiri kwa kutumia modeli ya msingi ya CSS ya mwajiri ya 9.4% badala ya kiwango cha jumla cha mishahara cha Senegal. Gharama halisi ya mishahara ya mwajiri inaweza kuwa juu zaidi pale ambapo pensheni ya ziada au michango maalum ya sekta hutumika.</p>'],
  ['<p class="f-note">CSS employee contribution (5.6%) is fully unakubaliwa kama punguzo kutoka mapato yanayotozwa kodi before DGID is calculated. This reduces your taxable income and therefore your DGID tax.</p>', '<p class="f-note">Mchango wa CSS wa mfanyakazi (5.6%) unakubaliwa kikamilifu kama punguzo kutoka mapato yanayotozwa kodi kabla ya DGID kuhesabiwa. Hii hupunguza mapato yako yanayotozwa kodi na hivyo kodi yako ya DGID.</p>'],
  ['<p class="band-note">Imehesabiwa kwa mwaka kwa mapato yanayotozwa kodi after the employee CSS deduction in this calculator. Salary-tax withholdings are paid within the first 15 days of the following month under Article 117.</p>', '<p class="band-note">Imehesabiwa kwa mwaka kwa mapato yanayotozwa kodi baada ya punguzo la CSS ya mfanyakazi katika kikokotoo hiki. Ukataji wa kodi ya mishahara hulipwa ndani ya siku 15 za kwanza za mwezi unaofuata chini ya Kifungu cha 117.</p>'],
  ['<div class="band-row"><span class="band-range">Employee CSS</span><span class="band-rate">5.6% of gross (tax-deductible)</span></div>', '<div class="band-row"><span class="band-range">CSS ya mfanyakazi</span><span class="band-rate">5.6% ya ghafi (inapunguzwa kwenye kodi)</span></div>'],
  ['<div class="band-row"><span class="band-range">Employer CSS</span><span class="band-rate">9.4% of gross</span></div>', '<div class="band-row"><span class="band-range">CSS ya mwajiri</span><span class="band-rate">9.4% ya ghafi</span></div>'],
  ['<p class="band-note">CSS employee contribution is fully deductible from gross salary before calculating taxable income. Employer contribution is a separate employer cost.</p>', '<p class="band-note">Mchango wa CSS wa mfanyakazi hupunguzwa kikamilifu kutoka mshahara ghafi kabla ya kukokotoa mapato yanayotozwa kodi. Mchango wa mwajiri ni gharama tofauti ya mwajiri.</p>'],
  ['<p style="font-size:0.85rem;color:#475569;line-height:1.65;margin-bottom:0;">Senegal\'s salary tax is administered by the Direction Générale des Impôts et Domaines (DGID) under the Code Général des Impôts. Employers withhold tax from salaries during the year and, under Article 117, pay the retenues for a given month within the first fifteen days of the following month. Article 118 also governs the related bordereau and salary reporting flow.</p>', '<p style="font-size:0.85rem;color:#475569;line-height:1.65;margin-bottom:0;">Kodi ya mshahara ya Senegal inasimamiwa na Direction Générale des Impôts et Domaines (DGID) chini ya Code Général des Impôts. Waajiri hukata kodi kutoka mishahara wakati wa mwaka na, chini ya Kifungu cha 117, hulipa ukataji wa mwezi husika ndani ya siku kumi na tano za kwanza za mwezi unaofuata. Kifungu cha 118 pia kinasimamia bordereau husika na utaratibu wa kuripoti mishahara.</p>'],
  ['<h3>Senegal IRPP Mabanda ya Kodi 2025 (Annual)</h3>', '<h3>Mabanda ya Kodi ya IRPP ya Senegal 2025 (Mwaka)</h3>'],
  ['<p>Yes. This calculator deducts the employee CSS contribution from gross pay before estimating DGID tax. The employer-side amount shown elsewhere on the page is a separate baseline employer-cost model.</p>', '<p>Ndiyo. Kikokotoo hiki hukata mchango wa CSS wa mfanyakazi kutoka mshahara ghafi kabla ya kukadiria kodi ya DGID. Kiasi cha upande wa mwajiri kinachoonyeshwa sehemu nyingine ya ukurasa ni modeli tofauti ya msingi ya gharama ya mwajiri.</p>'],
  ['<p>Article 117 states that salary-tax withholdings for a given month are paid within the first fifteen days of the following month. Article 118 governs the related bordereau, and year-end regularisations follow the annual salary-state deadlines published by DGID.</p>', '<p>Kifungu cha 117 kinasema kwamba ukataji wa kodi ya mishahara wa mwezi fulani hulipwa ndani ya siku kumi na tano za kwanza za mwezi unaofuata. Kifungu cha 118 kinasimamia bordereau husika, na usawazishaji wa mwisho wa mwaka hufuata muda wa mwisho wa taarifa ya mishahara ya mwaka uliochapishwa na DGID.</p>'],
  ['<p>On this page, total employer cost is calculated as gross salary plus the calculator\'s 9.4% employer CSS baseline. Actual payroll cost can be higher where additional retirement, injury, or sector-specific schemes apply, so treat this section as a baseline estimate rather than a full Senegal payroll cost engine.</p>', '<p>Kwenye ukurasa huu, jumla ya gharama ya mwajiri hukokotolewa kama mshahara ghafi pamoja na msingi wa CSS wa mwajiri wa 9.4% unaotumiwa na kikokotoo. Gharama halisi ya mishahara inaweza kuwa juu zaidi pale ambapo pensheni ya ziada, bima ya ajali, au mipango maalum ya sekta hutumika, hivyo chukulia sehemu hii kama makadirio ya msingi badala ya injini kamili ya gharama ya mishahara ya Senegal.</p>'],
  ['<p>Yes — the AfroTools Senegal PAYE calculator is completely free with no account required. It includes real-time DGID tax computation, CSS deductions, employer cost breakdown, interactive charts, AI tax analysis, and downloadable PDF summaries.</p>', '<p>Ndiyo — kikokotoo cha PAYE cha AfroTools cha Senegal ni cha bure kabisa bila kuhitaji akaunti. Kinajumuisha hesabu za kodi za DGID za papo hapo, makato ya CSS, uchanganuzi wa gharama ya mwajiri, chati shirikishi, uchambuzi wa kodi wa AI, na muhtasari wa PDF unaoweza kupakuliwa.</p>'],
];

const zimbabweExact = [
  // Preserve the source phrases used as keys by the runtime translation map.
  ["\"Monthly Take-Mwanzo Pay\"", "\"Monthly Take-Home Pay\""],
  ["\"Annual Take-Mwanzo Pay\"", "\"Annual Take-Home Pay\""],
  ["\"Required Ghafi ya Mwezi\"", "\"Required Monthly Gross\""],
  ["\"Required Ghafi ya Mwaka\"", "\"Required Annual Gross\""],
  ["\"Desired Monthly Take-Mwanzo\"", "\"Desired Monthly Take-Home\""],
  ["\"Desired halisi amount\"", "\"Desired take-home amount\""],
  ['monthlyGhafi: monthly(gross)', 'monthlyGross: monthly(gross)'],
  ['monthlyKodi: monthly(annualPAYE)', 'monthlyTax: monthly(annualPAYE)'],
  ['<tr><td><span class="src">NSSA</span>Social Security</td><td style="color:#6b7280;font-size:8pt">4.5% employee + 4.5% employer on pensionable earnings, capped at the USD 700/month ceiling used by this calculator.</td></tr>', '<tr><td><span class="src">NSSA</span>Hifadhi ya Jamii</td><td style="color:#6b7280;font-size:8pt">4.5% ya mfanyakazi + 4.5% ya mwajiri kwenye mapato ya pensheni, yakiwa na kikomo cha USD 700/mwezi kinachotumiwa na kikokotoo hiki.</td></tr>'],
  ['<span class="badge b-blue">NSSA · AIDS Levy</span>', '<span class="badge b-blue">NSSA · Tozo ya AIDS</span>'],
  ['<p class="f-note">NSSA is modeled at 4.5% for the employee and 4.5% for the employer on pensionable earnings, capped at USD 700/month. A 3% AIDS levy is added after income tax is calculated.</p>', '<p class="f-note">NSSA inaonyeshwa kwa 4.5% kwa mfanyakazi na 4.5% kwa mwajiri kwenye mapato ya pensheni, ikiwa na kikomo cha USD 700 kwa mwezi. Tozo ya AIDS ya 3% huongezwa baada ya kodi ya mapato kuhesabiwa.</p>'],
  ['<p class="band-note">Imehesabiwa kwa mwaka kwa mapato yanayotozwa kodi after deductible NSSA. A 3% AIDS levy is then added to the income tax payable. This page uses the official USD table.</p>', '<p class="band-note">Imehesabiwa kwa mwaka kwa mapato yanayotozwa kodi baada ya punguzo la NSSA. Kisha tozo ya AIDS ya 3% huongezwa kwenye kodi ya mapato inayolipwa. Ukurasa huu unatumia jedwali rasmi la kodi la USD.</p>'],
  ['<div class="band-row"><span class="band-range">Employee NSSA</span><span class="band-rate">4.5% of pensionable earnings (deductible, capped at $700/mo)</span></div>', '<div class="band-row"><span class="band-range">NSSA ya mfanyakazi</span><span class="band-rate">4.5% ya mapato ya pensheni (inapunguzwa, kikomo $700/mwezi)</span></div>'],
  ['<div class="band-row"><span class="band-range">Employer NSSA</span><span class="band-rate">4.5% of pensionable earnings (capped at $700/mo)</span></div>', '<div class="band-row"><span class="band-range">NSSA ya mwajiri</span><span class="band-rate">4.5% ya mapato ya pensheni (kikomo $700/mwezi)</span></div>'],
  ['<div class="band-row"><span class="band-range">NSSA ya mfanyakazi</span><span class="band-rate">4.5% of pensionable earnings (deductible, capped at $700/mo)</span></div>', '<div class="band-row"><span class="band-range">NSSA ya mfanyakazi</span><span class="band-rate">4.5% ya mapato ya pensheni (inapunguzwa, kikomo $700/mwezi)</span></div>'],
  ['<div class="band-row"><span class="band-range">NSSA ya mwajiri</span><span class="band-rate">4.5% of pensionable earnings (capped at $700/mo)</span></div>', '<div class="band-row"><span class="band-range">NSSA ya mwajiri</span><span class="band-rate">4.5% ya mapato ya pensheni (kikomo $700/mwezi)</span></div>'],
  ['<p class="band-note">NSSA employee contribution is deducted before PAYE in this calculator. Employer NSSA is shown as a separate employer cost. AIDS levy is computed separately from NSSA.</p>', '<p class="band-note">Mchango wa NSSA wa mfanyakazi hukatwa kabla ya PAYE katika kikokotoo hiki. NSSA ya mwajiri huonyeshwa kama gharama tofauti ya mwajiri. Tozo ya AIDS hukokotolewa kando na NSSA.</p>'],
  ['<p style="font-size:0.85rem;color:#475569;line-height:1.72;margin-bottom:0;">NSSA (National Social Security Authority) ni mfuko wa hifadhi ya jamii wa Zimbabwe unaotoa mafao ya pensheni, ulemavu, na msaada kwa familia. Mwajiriwa na mwajiri wanaweza kulipa 3.5% kila mmoja ya mshahara ghafi. Mchango huu ni lazima kwa wafanyakazi wote wa sekta rasmi na unakatwa kabla ya kuhesabu PAYE.</p>', '<p style="font-size:0.85rem;color:#475569;line-height:1.72;margin-bottom:0;">NSSA (National Social Security Authority) ni mfuko wa hifadhi ya jamii wa Zimbabwe unaotoa mafao ya pensheni, ulemavu, na msaada kwa familia. Mfanyakazi na mwajiri hulipa 4.5% kila mmoja ya mapato ya pensheni. Mchango huu ni wa lazima kwa wafanyakazi wote wa sekta rasmi na hukatwa kabla ya kuhesabu PAYE.</p>'],
  ['<p>NSSA (National Social Security Authority) ni mchango wa lazima wa hifadhi ya jamii. Mwajiriwa na mwajiri wanaweza kulipa 3.5% kila mmoja ya mshahara ghafi. Mchango wa mwajiriwa unakatwa kutoka mshahara ghafi kabla ya kuhesabu PAYE.</p>', '<p>NSSA (National Social Security Authority) ni mchango wa lazima wa hifadhi ya jamii. Mfanyakazi na mwajiri hulipa 4.5% kila mmoja ya mapato ya pensheni. Mchango wa mfanyakazi hukatwa kutoka mshahara ghafi kabla ya kuhesabu PAYE.</p>'],
  ['strip.innerHTML = `<strong>Jumla ya Gharama ya Mwajiri: ${fmt(RESULT.totalEmployerCostAnnual)}/year</strong><br>Gross + employer NSSA ${fmt(empNSSA)}/year (4.5%, capped at $700/month pensionable earnings).`;', 'strip.innerHTML = `<strong>Jumla ya Gharama ya Mwajiri: ${fmt(RESULT.totalEmployerCostAnnual)}/mwaka</strong><br>Ghafi + NSSA ya mwajiri ${fmt(empNSSA)}/mwaka (4.5%, kikomo cha mapato ya pensheni cha $700/mwezi).`;'],
  ['<tr><td style="width:30%"><span class="src">ITA</span>Income Tax Act</td><td style="color:#6b7280;font-size:8pt">Official 2025 USD PAYE table from ZIMRA plus 3% AIDS levy on income tax payable. Employee NSSA is deducted before PAYE in this model.</td></tr>', '<tr><td style="width:30%"><span class="src">ITA</span>Sheria ya Kodi ya Mapato</td><td style="color:#6b7280;font-size:8pt">Jedwali rasmi la PAYE la USD la 2025 kutoka ZIMRA pamoja na tozo ya AIDS ya 3% kwenye kodi ya mapato inayolipwa. NSSA ya mfanyakazi hukatwa kabla ya PAYE katika modeli hii.</td></tr>'],
  ['{"@type":"Question","name":"2. NSSA ni nini na inaathiri vipi mshahara wangu?","acceptedAnswer":{"@type":"Answer","text":"NSSA (National Social Security Authority) ni mchango wa lazima wa hifadhi ya jamii. Mwajiriwa na mwajiri wanaweza kulipa 3.5% kila mmoja ya mshahara ghafi. Mchango wa mwajiriwa unakatwa kutoka mshahara ghafi kabla ya kuhesabu PAYE."}}', '{"@type":"Question","name":"2. NSSA ni nini na inaathiri vipi mshahara wangu?","acceptedAnswer":{"@type":"Answer","text":"NSSA (National Social Security Authority) ni mchango wa lazima wa hifadhi ya jamii. Mfanyakazi na mwajiri hulipa 4.5% kila mmoja ya mapato ya pensheni. Mchango wa mfanyakazi unakatwa kutoka mshahara ghafi kabla ya kuhesabu PAYE."}}'],
  ['<p class="f-note">NSSA is modeled at 4.5% for the employee and 4.5% for the employer on pensionable earnings, capped at USD 700/month. A 3% tozo ya AIDS is added after income tax is calculated.</p>', '<p class="f-note">NSSA inaonyeshwa kwa 4.5% kwa mfanyakazi na 4.5% kwa mwajiri kwenye mapato ya pensheni, ikiwa na kikomo cha USD 700 kwa mwezi. Tozo ya AIDS ya 3% huongezwa baada ya kodi ya mapato kuhesabiwa.</p>'],
  ['<p class="band-note">Imehesabiwa kwa mwaka kwa mapato yanayotozwa kodi after deductible NSSA. A 3% tozo ya AIDS is then added to the income tax payable. This page uses the official USD table.</p>', '<p class="band-note">Imehesabiwa kwa mwaka kwa mapato yanayotozwa kodi baada ya punguzo la NSSA. Kisha tozo ya AIDS ya 3% huongezwa kwenye kodi ya mapato inayolipwa. Ukurasa huu unatumia jedwali rasmi la kodi la USD.</p>'],
  ['<p class="band-note">NSSA employee contribution is deducted before PAYE in this calculator. NSSA ya mwajiri is shown as a separate employer cost. tozo ya AIDS is computed separately from NSSA.</p>', '<p class="band-note">Mchango wa NSSA wa mfanyakazi hukatwa kabla ya PAYE katika kikokotoo hiki. NSSA ya mwajiri huonyeshwa kama gharama tofauti ya mwajiri. Tozo ya AIDS hukokotolewa kando na NSSA.</p>'],
  ['<tr><td style="width:30%"><span class="src">ITA</span>Income Tax Act</td><td style="color:#6b7280;font-size:8pt">Official 2025 USD PAYE table from ZIMRA plus 3% tozo ya AIDS on income tax payable. NSSA ya mfanyakazi is deducted before PAYE in this model.</td></tr>', '<tr><td style="width:30%"><span class="src">ITA</span>Sheria ya Kodi ya Mapato</td><td style="color:#6b7280;font-size:8pt">Jedwali rasmi la PAYE la USD la 2025 kutoka ZIMRA pamoja na tozo ya AIDS ya 3% kwenye kodi ya mapato inayolipwa. NSSA ya mfanyakazi hukatwa kabla ya PAYE katika modeli hii.</td></tr>'],
  ['Mchango wa NSSA wa mwajiriwa (3.5%)', 'Mchango wa NSSA wa mfanyakazi (4.5%)'],
  ['{"@type":"Question","name":"4. Je, NSSA inakatwa kutoka mapato yanayotozwa kodi?","acceptedAnswer":{"@type":"Answer","text":"Ndiyo — mchango wa NSSA wa mwajiriwa (3.5%) unakatwa kutoka mshahara ghafi kabla ya kuhesabu kodi ya PAYE. Hii inapunguza kiasi cha kodi unachopaswa kulipa kidogo."}}', '{"@type":"Question","name":"4. Je, NSSA inakatwa kutoka mapato yanayotozwa kodi?","acceptedAnswer":{"@type":"Answer","text":"Ndiyo — mchango wa NSSA wa mfanyakazi (4.5%) unakatwa kutoka mshahara ghafi kabla ya kuhesabu kodi ya PAYE. Hii hupunguza kiasi cha kodi unachopaswa kulipa kidogo."}}'],
  ['<p>Ndiyo — mchango wa NSSA wa mwajiriwa (3.5%) unakatwa kutoka mshahara ghafi kabla ya kuhesabu kodi ya PAYE. Hii inapunguza kiasi cha kodi unachopaswa kulipa kidogo.</p>', '<p>Ndiyo — mchango wa NSSA wa mfanyakazi (4.5%) unakatwa kutoka mshahara ghafi kabla ya kuhesabu kodi ya PAYE. Hii hupunguza kiasi cha kodi unachopaswa kulipa kidogo.</p>'],
];

const fileSpecificFixes = new Map([
  [ghanaPath, { exact: ghanaExact, regex: ghanaRegex }],
  [southAfricaPath, { exact: southAfricaExact, regex: southAfricaRegex }],
  [nigeriaPath, { exact: nigeriaExact, regex: [] }],
  [egyptPath, { exact: egyptExact, regex: [] }],
  [angolaPath, { exact: angolaExact, regex: [] }],
  [beninPath, { exact: beninExact, regex: [] }],
  [burkinaPath, { exact: burkinaExact, regex: [] }],
  [ethiopiaPath, { exact: ethiopiaExact, regex: [] }],
  [eritreaPath, { exact: eritreaExact, regex: [] }],
  [djiboutiPath, { exact: djiboutiExact, regex: [] }],
  [eswatiniPath, { exact: eswatiniExact, regex: [] }],
  [malawiPath, { exact: malawiExact, regex: [] }],
  [madagascarPath, { exact: madagascarExact, regex: [] }],
  [mauritiusPath, { exact: mauritiusExact, regex: [] }],
  [seychellesPath, { exact: seychellesExact, regex: [] }],
  [zambiaPath, { exact: zambiaExact, regex: [] }],
  [cameroonPath, { exact: cameroonExact, regex: [] }],
  [carPath, { exact: carExact, regex: [] }],
  [chadPath, { exact: chadExact, regex: [] }],
  [coteDivoirePath, { exact: coteDivoireExact, regex: [] }],
  [equatorialGuineaPath, { exact: equatorialGuineaExact, regex: [] }],
  [gabonPath, { exact: gabonExact, regex: [] }],
  [guineaPath, { exact: guineaExact, regex: [] }],
  [lesothoPath, { exact: lesothoExact, regex: [] }],
  [maliPath, { exact: maliExact, regex: [] }],
  [nigerPath, { exact: nigerExact, regex: [] }],
  [saoTomePath, { exact: saoTomeExact, regex: [] }],
  [senegalPath, { exact: senegalExact, regex: [] }],
  [togoPath, { exact: togoExact, regex: [] }],
  [zimbabwePath, { exact: zimbabweExact, regex: [] }],
]);

function fixFile(filePath) {
  const before = read(filePath);
  const spec = fileSpecificFixes.get(filePath) || { exact: [], regex: [] };

  let after = applyExactMap(before, globalExact);
  after = applyRegexMap(after, globalRegex);
  after = applyExactMap(after, spec.exact);
  after = applyRegexMap(after, spec.regex);
  after = normalizeHeadMeta(after);

  if (after !== before) {
    write(filePath, after);
    console.log(`UPDATED ${path.relative(ROOT, filePath).replace(/\\/g, '/')}`);
    return 1;
  }

  console.log(`NOCHANGE ${path.relative(ROOT, filePath).replace(/\\/g, '/')}`);
  return 0;
}

function main() {
  const countriesArg = process.argv.find((arg) => arg.startsWith('--countries='));
  const requestedCountries = countriesArg
    ? new Set(countriesArg.slice('--countries='.length).split(',').map((value) => value.trim()).filter(Boolean))
    : null;
  const checkOnly = process.argv.includes('--check');
  const files = collectSwPayeFiles().filter((filePath) => {
    if (!requestedCountries) return true;
    const relative = path.relative(path.join(ROOT, 'sw'), filePath);
    const [country] = relative.split(path.sep);
    return requestedCountries.has(country);
  });

  if (requestedCountries) {
    const foundCountries = new Set(files.map((filePath) => (
      path.relative(path.join(ROOT, 'sw'), filePath).split(path.sep)[0]
    )));
    const missingCountries = [...requestedCountries].filter((country) => !foundCountries.has(country));
    if (missingCountries.length) {
      throw new Error(`Missing requested SW PAYE pages: ${missingCountries.join(', ')}`);
    }
  }

  let updated = 0;

  for (const filePath of files) {
    if (checkOnly) {
      const before = read(filePath);
      const spec = fileSpecificFixes.get(filePath) || { exact: [], regex: [] };
      let after = applyExactMap(before, globalExact);
      after = applyRegexMap(after, globalRegex);
      after = applyExactMap(after, spec.exact);
      after = applyRegexMap(after, spec.regex);
      after = normalizeHeadMeta(after);
      if (after !== before) {
        updated += 1;
        console.log(`STALE ${path.relative(ROOT, filePath).replace(/\\/g, '/')}`);
      } else {
        console.log(`CURRENT ${path.relative(ROOT, filePath).replace(/\\/g, '/')}`);
      }
      continue;
    }
    updated += fixFile(filePath);
  }

  if (checkOnly && updated) {
    throw new Error(`${updated}/${files.length} selected SW PAYE pages are stale`);
  }
  console.log(`\nDone. ${checkOnly ? 'Verified' : 'Updated'} ${files.length} SW PAYE pages${checkOnly ? '' : ` (${updated} changed)`}.`);
}

main();
