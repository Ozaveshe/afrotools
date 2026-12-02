(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const form = byId('harvest');
  const {countryData,cropGrowthData,CountryHarvestDateEngine} = window.AfroTools || {};
  const stageNames = {
    emergence:'Levée',vegetative:'Croissance végétative',tasseling_silking:'Floraison du maïs',grain_fill:'Remplissage des grains',maturity:'Maturité',tillering:'Tallage',booting_heading:'Gonflement et épiaison',flowering:'Floraison',grain_fill_maturity:'Remplissage des grains et maturité',heading:'Épiaison',germination:'Germination',stem_ext:'Montaison',establishment:'Implantation',canopy:'Développement du couvert',tuber_bulking:'Grossissement des tubercules',sprouting:'Germination',vine_growth:'Croissance des tiges',vine_spread:'Étalement des tiges',tuber_set:'Tubérisation',pod_fill:'Remplissage des gousses',boll_develop:'Développement des capsules',fruit_dev:'Développement des fruits',bulbing:'Formation du bulbe'
  };
  const work = {
    maize:['Contrôler la levée et ressemer les manques','Premier désherbage','Premier apport azoté de couverture','Deuxième désherbage','Deuxième apport azoté à la floraison','Surveiller les foreurs et la chenille légionnaire','Contrôler la couche noire à la base du grain'],
    rice:['Premier désherbage','Apport azoté au tallage','Drainer la parcelle avant la récolte','Contrôler la maturité des panicules'],
    sorghum:['Premier désherbage','Éclaircir à un ou deux plants par poquet','Deuxième désherbage et fertilisation de couverture','Surveiller les moisissures à l’épiaison','Protéger les grains contre les oiseaux'],
    millet:['Premier désherbage','Deuxième désherbage et éclaircissage','Protéger les épis contre les oiseaux'],
    wheat:['Contrôler la levée et les adventices','Apport azoté au tallage','Évaluer le risque de rouille','Vérifier l’humidité du grain'],
    teff:['Éclaircir les semis à la volée','Désherber soigneusement','Récolter dès maturité pour limiter la verse et l’égrenage'],
    barley:['Contrôler l’implantation et les adventices','Apport azoté au tallage','Vérifier l’humidité avant stockage'],
    cassava:['Contrôler la reprise des boutures','Premier désherbage','Deuxième désherbage et contrôle de la fertilité','Contrôler la fermeture du couvert','Prélever une racine pour vérifier la taille et la teneur en amidon'],
    yam:['Installer les tuteurs','Premier désherbage et paillage','Deuxième désherbage','Évaluer une récolte partielle des variétés précoces','Observer le dessèchement des tiges'],
    sweet_potato:['Vérifier la reprise des boutures','Désherber et guider les tiges','Désherber avant fermeture du couvert','Prélever un tubercule pour vérifier son calibre'],
    potato:['Premier buttage','Deuxième buttage','Surveiller le mildiou par temps frais et humide','Défaner avant la récolte pour laisser durcir la peau'],
    groundnut:['Premier désherbage','Vérifier les besoins en calcium à la floraison','Deuxième désherbage','Prélever des gousses pour vérifier leur maturité'],
    cowpea:['Premier désherbage','Deuxième désherbage en préservant les nodosités','Cueillir les gousses sèches ou couper les plants pour le séchage'],
    soybean:['Premier désherbage','Contrôler les nodosités','Prévoir l’inoculation la saison suivante si nécessaire','Observer les feuilles, les gousses et les graines'],
    common_bean:['Premier désherbage','Deuxième désherbage','Prélever des plants pour le séchage si de la pluie est prévue'],
    cotton:['Premier désherbage et éclaircissage','Deuxième désherbage','Surveiller les chenilles des capsules à la floraison','Réévaluer la pression des ravageurs','Commencer la cueillette des capsules ouvertes'],
    sesame:['Premier désherbage et éclaircissage','Deuxième désherbage','Couper les plants avant l’ouverture des capsules et les sécher sur bâche'],
    tomato:['Repiquer les plants de pépinière','Tuteurer et désherber','Fertiliser en couverture et surveiller ravageurs et maladies','Vérifier les premiers fruits des variétés précoces'],
    onion:['Repiquer les plants de pépinière le cas échéant','Premier désherbage et apport azoté','Réduire l’irrigation à l’approche de la maturité','Arrêter l’irrigation avant la récolte']
  };
  const signs = {
    maize:'Des spathes sèches et une couche noire à la base des grains indiquent la maturité.', rice:'Environ 80 % des grains des panicules prennent une couleur paille. En cas de repiquage, ajoutez les 21 à 30 jours passés en pépinière au calendrier.',
    sorghum:'Le grain dur et sec ne se marque plus sous l’ongle.', millet:'Les épis brunissent et les graines durcissent.',wheat:'La paille dore et le grain ne se marque plus sous l’ongle.',teff:'La panicule vire au jaune paille ou au rouge et la graine durcit.',barley:'Les épis s’inclinent, la paille dore et les grains durcissent.',cassava:'Vérifiez le calibre d’une racine lorsque les feuilles basses jaunissent.',yam:'Les feuilles jaunissent et les tiges sèchent. Déterrez les tubercules avec précaution.',sweet_potato:'Vérifiez le calibre des tubercules quand les tiges jaunissent et que le sol se fissure.',potato:'Vérifiez que la peau résiste au frottement du pouce après le dessèchement des fanes.',groundnut:'Ouvrez quelques gousses : leur paroi interne fonce à maturité.',cowpea:'Les gousses brunissent et les graines sèches s’entrechoquent.',soybean:'Les feuilles tombent et les graines s’entrechoquent dans les gousses brunes.',common_bean:'Les gousses jaunissent ou brunissent et les graines durcissent.',cotton:'Les capsules s’ouvrent et la fibre blanche apparaît. Prévoyez plusieurs cueillettes.',sesame:'Les capsules basses brunissent. Coupez avant leur ouverture pour éviter les pertes.',tomato:'Vérifiez la couleur propre à la variété et la souplesse du fruit. Si vous repiquez, ajoutez environ 21 jours de pépinière.',onion:'Le collet ramollit et les feuilles se couchent. Séchez les bulbes à l’ombre avant stockage.'
  };
  const lateRisk = {
    maize:'Une récolte tardive expose les épis aux oiseaux, aux insectes et aux moisissures.',
    rice:'Les grains peuvent tomber, être consommés par les oiseaux ou verser sous la pluie.',
    sorghum:'Les oiseaux et l’égrenage peuvent fortement réduire la récolte.',
    millet:'Les oiseaux et l’égrenage menacent les épis mûrs.',
    wheat:'La pluie peut faire germer le grain sur pied ; l’égrenage et la qualité sont à surveiller.',
    teff:'Une attente de quelques jours peut entraîner des pertes importantes par verse et égrenage.',
    barley:'La verse, l’égrenage et les intempéries peuvent dégrader le grain.',
    cassava:'Au-delà de 12 à 14 mois, les racines peuvent devenir ligneuses et leur teneur en composés cyanogènes peut augmenter.',
    yam:'Après maturité, les sols humides favorisent la pourriture des tubercules.',
    sweet_potato:'Les tubercules trop mûrs deviennent fibreux, moins sucrés et plus vulnérables aux dommages.',
    potato:'En sol humide, les tubercules trop longtemps en terre peuvent pourrir.',
    groundnut:'Les gousses mûres laissées en sol humide présentent un risque accru d’aflatoxines.',
    cowpea:'À surmaturité, les gousses sèches éclatent et les insectes peuvent les endommager.',
    soybean:'Par temps chaud et sec, les gousses s’ouvrent et les graines tombent.',
    common_bean:'Une récolte tardive favorise l’éclatement des gousses et les moisissures par temps humide.',
    cotton:'La pluie, le soleil et les insectes peuvent endommager la fibre exposée.',
    sesame:'Les capsules ouvertes perdent rapidement leurs graines. Séchez les plants tête en bas sur bâche.',
    tomato:'Les fruits trop mûrs se fendent et pourrissent rapidement, surtout par forte chaleur.',
    onion:'Les bulbes peuvent ramollir, germer de nouveau et subir des infections par le collet.'
  };
  const dates = new Intl.DateTimeFormat('fr',{dateStyle:'long'});
  const format = value => dates.format(value);
  function list(id, texts) {
    byId(id).replaceChildren(...texts.map(text => {const li=document.createElement('li');li.textContent=text;return li;}));
  }
  form.addEventListener('input',()=>{byId('result').hidden=true;byId('error').textContent='';});
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if (!CountryHarvestDateEngine || !countryData || !cropGrowthData) {byId('error').textContent='Les données de calcul sont indisponibles. Rechargez la page.';return;}
    const cropId=byId('crop').value, regionId=byId('region').value;
    const plantingDate=new Date(byId('planting').value+'T12:00:00');
    const r=CountryHarvestDateEngine.calculate({cropId,regionId,plantingDate,variety:byId('variety').value,irrigation:byId('irrigation').value},countryData,cropGrowthData);
    if(r.error){byId('error').textContent='Vérifiez la culture, la zone et la date de semis.';return;}
    byId('summary').textContent=byId('crop').selectedOptions[0].text+' — '+byId('region').selectedOptions[0].text+' : récolte estimée le '+format(r.harvestDate)+'.';
    byId('window').textContent='Du '+format(r.harvestWindowStart)+' au '+format(r.harvestWindowEnd)+'.';
    byId('detail').textContent='Semis le '+format(plantingDate)+'. Durée de référence : '+r.baseDays+' jours. Durée ajustée : '+r.adjustedDays+' jours. Température moyenne du modèle : '+r.avgTempC+' °C.';
    if (r.adjustmentNote) {
      const adjustments = [...r.adjustmentNote.matchAll(/([+-]?\d+)% \((temperature|altitude|irrigated)\)/g)]
        .map(([,value,kind])=>({temperature:'température',altitude:'altitude',irrigated:'irrigation'}[kind])+' : '+value+' %');
      if (adjustments.length) byId('detail').textContent+=' Ajustements du modèle : '+adjustments.join(' ; ')+'.';
    }
    byId('season').textContent=r.seasonCtx?'Fin de la saison des pluies du modèle : '+new Intl.DateTimeFormat('fr',{month:'long'}).format(new Date(2020,r.seasonCtx.endMonth-1,1))+'.'+(r.lateWarning?' Risque de baisse du rendement pour ce semis tardif : '+(r.lateWarning.match(/\d+%/) || [''])[0]+'.':''):'';
    list('stages',r.stages.map((s,i)=>stageNames[s.key]+' : du '+format(s.startDate)+' au '+format(s.endDate)+(i===r.currentStageIdx?' (stade estimé aujourd’hui)':'')));
    const activities=new Map(cropGrowthData[cropId].keyActivities.map((a,i)=>[a.label,work[cropId][i]]));
    list('activities',r.keyDates.map(k=>format(k.date)+' — '+(k.isHarvest?'Récolte prévue':activities.get(k.label))));
    byId('signs').textContent=signs[cropId]+' '+lateRisk[cropId];byId('result').hidden=false;byId('result-title').focus();
  });
})();
