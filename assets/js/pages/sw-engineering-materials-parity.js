(function(root){
  "use strict";
  root.AfroLocalOnly=true;
  var config=root.SW_ENGINEERING_MATERIALS_CONFIG, engine=root.EngineeringMaterialsEngine;
  if(!config||!engine)return;
  if(!root.AfroTools||!root.AfroTools.pdf){var pdfLoader=document.createElement("script");pdfLoader.src="/assets/js/lib/pdf-template.js";document.head.appendChild(pdfLoader);}
  var form=document.getElementById("swemForm"),resultBox=document.getElementById("swemResult"),metrics=document.getElementById("swemMetrics"),table=document.getElementById("swemTable"),status=document.getElementById("swemStatus"),exportStatus=document.getElementById("swemExportStatus"),lastRecord=null;
  function n(name){return Number(form.elements[name]&&form.elements[name].value);}
  function val(name){return String(form.elements[name]&&form.elements[name].value||"");}
  function checked(name){return Boolean(form.elements[name]&&form.elements[name].checked);}
  function setStatus(node,text,error){node.textContent=text;node.dataset.state=error?"error":"ok";}
  function concreteInput(){var shape=val("shape"),a=n("a"),b=n("b"),c=n("c"),qty=n("qty")||1,volume=0;if(shape==="direct")volume=a;else if(shape==="circular")volume=Math.PI*Math.pow(a/2,2)*b*qty;else volume=a*b*c*qty;return{wetVolume:volume,ratio:val("ratio").split(":").map(Number),bagSize:n("bagSize"),wastagePct:n("wastage"),waterCementRatio:n("wc")};}
  function tileInput(){var tile=val("tileSize").split("x").map(Number);return{roomLength:n("roomLength"),roomWidth:n("roomWidth"),surface:val("surface"),wallHeight:n("wallHeight"),doors:n("doors"),windows:n("windows"),tileLengthCm:tile[0],tileWidthCm:tile[1],groutWidthMm:n("grout"),wastagePct:n("wastage"),pricePerTile:n("price"),tilesPerBox:n("tilesPerBox")};}
  function tankInput(){return{people:n("people"),propertyType:val("propertyType"),backupDays:n("backupDays"),garden:checked("garden"),carwash:checked("carwash"),laundry:checked("laundry"),cooking:checked("cooking"),rainwater:checked("rainwater"),roofArea:n("roofArea")};}
  function rebarInput(){var sizes=Array.from(form.querySelectorAll('[name="barSize"]')),lengths=Array.from(form.querySelectorAll('[name="barLength"]')),qtys=Array.from(form.querySelectorAll('[name="barQty"]')),descs=Array.from(form.querySelectorAll('[name="barDesc"]'));return{rows:sizes.map(function(el,i){return{size:el.value,length:Number(lengths[i].value),quantity:Number(qtys[i].value),description:descs[i].value};}),wastagePct:n("wastage"),pricePerTonne:n("pricePerTonne")};}
  function calculate(){var input,output;if(config.id==="concrete-calc"){input=concreteInput();output=engine.concrete(input);}else if(config.id==="tiles-calc"){input=tileInput();output=engine.tiles(input);}else if(config.id==="water-tank"){input=tankInput();output=engine.waterTank(input);}else{input=rebarInput();output=engine.rebar(input);}return{input:input,output:output};}
  function metric(label,value){return'<div class="swem-metric"><span>'+label+'</span><strong>'+value+'</strong></div>';}
  function render(record){var o=record.output,html="",rows=[];if(config.id==="concrete-calc"){html=metric("Ujazo wa zege",o.wetVolume.toFixed(2)+" mÂ³")+metric("Mifuko ya saruji",o.cementBags)+metric("Mchanga",o.sandVolume.toFixed(2)+" mÂ³")+metric("Kokoto",o.aggregateVolume.toFixed(2)+" mÂ³")+metric("Maji",o.waterLitres+" L")+metric("Ujazo mkavu",o.dryVolume.toFixed(2)+" mÂ³");}
    else if(config.id==="tiles-calc"){html=metric("Eneo lote",o.totalArea.toFixed(1)+" mÂ²")+metric("Vigae kamili",Math.ceil(o.tilesExact))+metric("Vigae vya upotevu",o.wasteTiles)+metric("Jumla ya kununua",o.totalTiles)+metric("Vigae kwa boksi",o.tilesPerBox)+metric("Maboksi mazima",o.boxesNeeded)+metric("Vigae katika maboksi mazima",o.boxedTiles)+metric("Gharama ya vigae kwa kimoja",o.cost.toLocaleString("sw",{maximumFractionDigits:2}))+metric("Gharama ya maboksi mazima",o.boxCost.toLocaleString("sw",{maximumFractionDigits:2}));}
    else if(config.id==="water-tank"){html=metric("Matumizi kwa siku",o.dailyTotal.toLocaleString()+" L")+metric("Mahitaji yote",o.totalNeeded.toLocaleString()+" L")+metric("Tangi linalopendekezwa",o.recommendedTank.toLocaleString()+" L")+metric("Tangi litadumu",o.tankLastsDays.toFixed(1)+" siku")+metric("Mvua kwa mwaka",o.annualRainCatchment.toLocaleString()+" L")+metric("Sehemu ya mahitaji ya mvua",o.rainCoveragePct+"%");}
    else{html=metric("Uzito halisi",o.totalWeight.toFixed(1)+" kg")+metric("Pamoja na upotevu",o.weightWithWaste.toFixed(1)+" kg")+metric("Tani",o.tonnes.toFixed(3))+metric("Urefu wote",o.totalLength.toFixed(1)+" m")+metric("Nondo za mita 12",o.barsToOrder)+metric("Gharama",Math.round(o.cost).toLocaleString());rows=o.schedule;}
    metrics.innerHTML=html;table.innerHTML="";if(rows.length){table.innerHTML='<thead><tr><th>Alama</th><th>Nondo</th><th>Maelezo</th><th>Urefu</th><th>Idadi</th><th>Uzito</th></tr></thead><tbody>'+rows.map(function(r){return'<tr><td>'+r.mark+'</td><td>'+r.size+'</td><td>'+r.description+'</td><td>'+r.length.toFixed(2)+' m</td><td>'+r.quantity+'</td><td>'+r.weight.toFixed(1)+' kg</td></tr>';}).join("")+'</tbody>';}
    resultBox.hidden=false;
  }
  function run(options){options=options||{};if(!form.checkValidity()){form.reportValidity();resultBox.hidden=true;lastRecord=null;setStatus(status,"Kagua vipimo vyote vinavyohitajika.",true);return false;}var calc=calculate();if(!calc.output||calc.output.error){resultBox.hidden=true;lastRecord=null;setStatus(status,"Hesabu haikukamilika. Kagua vipimo.",true);return false;}lastRecord={schemaVersion:1,toolId:config.id,locale:"sw",calculatedAt:new Date().toISOString(),input:calc.input,output:calc.output,boundary:"Makadirio ya vifaa pekee; si mix design, structural design, nukuu ya msambazaji au idhini ya mtaalamu."};render(lastRecord);setStatus(status,options.reopen?"Rekodi imefunguliwa na kukokotolewa tena.":"Makadirio yamekamilika kwenye kifaa hiki.");return true;}
  function report(){return config.title+"\nTarehe: "+lastRecord.calculatedAt+"\n\n"+metrics.innerText+"\n\n"+lastRecord.boundary+"\nFaragha: hakuna data iliyotumwa kwa seva au AI.";}
  function download(name,type,data){var blob=data instanceof Blob?data:new Blob([data],{type:type}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},30000);}
  function exportFile(kind){if(!lastRecord){setStatus(exportStatus,"Kokotoa kwanza.",true);return;}var base=config.id+"-sw";if(kind==="json")download(base+".json","application/json",JSON.stringify(lastRecord,null,2));if(kind==="txt")download(base+".txt","text/plain;charset=utf-8",report());if(kind==="csv"){var csv='"kipimo","thamani"\r\n'+Array.from(metrics.querySelectorAll(".swem-metric")).map(function(el){return'"'+el.querySelector("span").textContent.replace(/"/g,'""')+'","'+el.querySelector("strong").textContent.replace(/"/g,'""')+'"';}).join("\r\n");download(base+".csv","text/csv;charset=utf-8","\ufeff"+csv);}if(kind==="pdf"){if(!root.AfroToolsEngineeringPdf)return setStatus(exportStatus,"PDF haipatikani.",true);root.AfroToolsEngineeringPdf.download({title:config.title,sections:[{title:"Makadirio",rows:Array.from(metrics.querySelectorAll(".swem-metric")).map(function(el){return{label:el.querySelector("span").textContent,value:el.querySelector("strong").textContent};})}],disclaimer:lastRecord.boundary,filename:base+".pdf"});}setStatus(exportStatus,"Faili ya "+kind.toUpperCase()+" imeundwa.");}
  if (config.id === "tiles-calc") {
    function invalidateTileRecord() {
      if (!lastRecord) return;
      lastRecord = null;
      resultBox.hidden = true;
      metrics.replaceChildren();
      table.replaceChildren();
      exportStatus.textContent = "";
      setStatus(status, "Hesabu tena baada ya kubadilisha vipimo au bei.", false);
    }
    form.addEventListener("input", invalidateTileRecord);
    form.addEventListener("change", invalidateTileRecord);
  }
  form.addEventListener("invalid",function(){lastRecord=null;resultBox.hidden=true;setStatus(status,"Kagua vipimo vyote vinavyohitajika.",true);},true);form.addEventListener("submit",function(e){e.preventDefault();run();});form.addEventListener("reset",function(){setTimeout(function(){lastRecord=null;resultBox.hidden=true;metrics.innerHTML="";table.innerHTML="";setStatus(status,"Fomu imerejeshwa.");},0);});document.querySelectorAll("[data-export]").forEach(function(b){b.addEventListener("click",function(){exportFile(b.dataset.export);});});document.getElementById("importJson").addEventListener("change",function(){var file=this.files&&this.files[0];if(!file)return;var reader=new FileReader();reader.onload=function(){var record;try{record=JSON.parse(String(reader.result));}catch(e){record=null;}if(!record||record.toolId!==config.id||!record.input||typeof record.input!=="object")return setStatus(exportStatus,"Rekodi si halali.",true);if(config.id==="tiles-calc" && record.input){
      const input=record.input;
      form.elements.tilesPerBox.value=input.tilesPerBox ?? 8;
      form.elements.tileSize.value=input.tileLengthCm+"x"+input.tileWidthCm;
      form.elements.grout.value=input.groutWidthMm;
      form.elements.wastage.value=input.wastagePct;
      form.elements.price.value=input.pricePerTile;
    }
    Object.keys(record.input).forEach(function(name){var el=form.elements[name];if(el&&typeof record.input[name]!=="object")el.value=record.input[name];});if(config.id!=="rebar-calc")run({reopen:true});else{lastRecord=record;render(record);setStatus(status,"Rekodi ya BBS imefunguliwa tena.");}};reader.readAsText(file);});document.querySelector("[data-theme-toggle]").addEventListener("click",function(){var dark=document.documentElement.dataset.theme!=="dark";document.documentElement.dataset.theme=dark?"dark":"light";this.setAttribute("aria-pressed",String(dark));});
})(window);
