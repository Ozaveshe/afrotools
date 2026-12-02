!function() {
  "use strict";
  var a = {
    CI: {
      name: "Côte d'Ivoire",
      nameLocal: "Côte d'Ivoire",
      slug: "cote-divoire",
      flag: "🇨🇮",
      currency: "XOF",
      currencySymbol: "FCFA",
      taxAuthority: "DGI",
      taxAuthorityFull: "Direction Générale des Impôts",
      incomeTaxBands: [ {
        min: 0,
        max: 3e5,
        rate: 0
      }, {
        min: 300001,
        max: 526e3,
        rate: .016
      }, {
        min: 526001,
        max: 942e3,
        rate: .0367
      }, {
        min: 942001,
        max: 162e4,
        rate: .075
      }, {
        min: 1620001,
        max: 27e5,
        rate: .14
      }, {
        min: 2700001,
        max: 486e4,
        rate: .185
      }, {
        min: 4860001,
        max: 9e6,
        rate: .25
      }, {
        min: 9000001,
        max: 15e6,
        rate: .3
      }, {
        min: 15000001,
        max: 1 / 0,
        rate: .35
      } ],
      socialSecurity: {
        name: "CNPS",
        employeeRate: .063,
        ceiling: 84e4
      },
      additionalTaxes: [ {
        name: "Contribution Nationale (CN)",
        rate: .015,
        onTax: !1
      } ]
    },
    SN: {
      name: "Senegal",
      nameLocal: "Sénégal",
      slug: "senegal",
      flag: "🇸🇳",
      currency: "XOF",
      currencySymbol: "FCFA",
      taxAuthority: "DGID",
      taxAuthorityFull: "Direction Générale des Impôts et des Domaines",
      incomeTaxBands: [ {
        min: 0,
        max: 63e4,
        rate: 0
      }, {
        min: 630001,
        max: 15e5,
        rate: .2
      }, {
        min: 1500001,
        max: 4e6,
        rate: .3
      }, {
        min: 4000001,
        max: 8e6,
        rate: .35
      }, {
        min: 8000001,
        max: 135e5,
        rate: .37
      }, {
        min: 13500001,
        max: 1 / 0,
        rate: .4
      } ],
      socialSecurity: {
        name: "IPRES",
        employeeRate: .056,
        ceiling: 0
      },
      additionalTaxes: [ {
        name: "CSS (Caisse de Sécurité Sociale)",
        rate: .056,
        onTax: !1
      } ]
    },
    CM: {
      name: "Cameroon",
      nameLocal: "Cameroun",
      slug: "cameroun",
      flag: "🇨🇲",
      currency: "XAF",
      currencySymbol: "FCFA",
      taxAuthority: "DGI",
      taxAuthorityFull: "Direction Générale des Impôts",
      incomeTaxBands: [ {
        min: 0,
        max: 2e6,
        rate: .1
      }, {
        min: 2000001,
        max: 3e6,
        rate: .15
      }, {
        min: 3000001,
        max: 5e6,
        rate: .25
      }, {
        min: 5000001,
        max: 1 / 0,
        rate: .35
      } ],
      socialSecurity: {
        name: "CNPS",
        employeeRate: .042,
        ceiling: 9e6
      },
      additionalTaxes: [ {
        name: "Centimes Additionnels Communaux (CAC)",
        rate: .1,
        onTax: !0
      } ]
    },
    CD: {
      name: "DR Congo",
      nameLocal: "République Démocratique du Congo",
      slug: "rdc",
      flag: "🇨🇩",
      currency: "CDF",
      currencySymbol: "FC",
      taxAuthority: "DGI",
      taxAuthorityFull: "Direction Générale des Impôts",
      incomeTaxBands: [ {
        min: 0,
        max: 524160,
        rate: .03
      }, {
        min: 524161,
        max: 1428e3,
        rate: .15
      }, {
        min: 1428001,
        max: 27e5,
        rate: .3
      }, {
        min: 2700001,
        max: 1 / 0,
        rate: .4
      } ],
      socialSecurity: {
        name: "CNSS",
        employeeRate: .05,
        ceiling: 0
      },
      additionalTaxes: []
    },
    MA: {name:'Morocco',nameLocal:'Maroc',slug:'maroc',flag:'🇲🇦',currency:'MAD',currencySymbol:'MAD',taxAuthority:'DGI',taxAuthorityFull:'Direction Générale des Impôts',owner:'morocco-paye.js'},
    DZ: {
      name: "Algeria",
      nameLocal: "Algérie",
      slug: "algerie",
      flag: "🇩🇿",
      currency: "DZD",
      currencySymbol: "DA",
      taxAuthority: "DGI",
      taxAuthorityFull: "Direction Générale des Impôts",
      incomeTaxBands: [ {
        min: 0,
        max: 24e4,
        rate: 0
      }, {
        min: 240001,
        max: 48e4,
        rate: .23
      }, {
        min: 480001,
        max: 96e4,
        rate: .27
      }, {
        min: 960001,
        max: 192e4,
        rate: .3
      }, {
        min: 1920001,
        max: 384e4,
        rate: .33
      }, {
        min: 3840001,
        max: 1 / 0,
        rate: .35
      } ],
      socialSecurity: {
        name: "CNAS",
        employeeRate: .09,
        ceiling: 0
      },
      additionalTaxes: []
    },
    TN: {
      name: "Tunisia",
      nameLocal: "Tunisie",
      slug: "tunisie",
      flag: "🇹🇳",
      currency: "TND",
      currencySymbol: "DT",
      taxAuthority: "DGI",
      taxAuthorityFull: "Direction Générale des Impôts",
      incomeTaxBands: [ {
        min: 0,
        max: 5e3,
        rate: 0
      }, {
        min: 5001,
        max: 2e4,
        rate: .26
      }, {
        min: 20001,
        max: 3e4,
        rate: .28
      }, {
        min: 30001,
        max: 5e4,
        rate: .32
      }, {
        min: 50001,
        max: 1 / 0,
        rate: .35
      } ],
      socialSecurity: {
        name: "CNSS",
        employeeRate: .0918,
        ceiling: 0
      },
      additionalTaxes: []
    },
    ML: {
      name: "Mali",
      nameLocal: "Mali",
      slug: "mali",
      flag: "🇲🇱",
      currency: "XOF",
      currencySymbol: "FCFA",
      taxAuthority: "DGI",
      taxAuthorityFull: "Direction Générale des Impôts",
      incomeTaxBands: [ {
        min: 0,
        max: 33e4,
        rate: 0
      }, {
        min: 330001,
        max: 63e4,
        rate: .05
      }, {
        min: 630001,
        max: 15e5,
        rate: .13
      }, {
        min: 1500001,
        max: 36e5,
        rate: .3
      }, {
        min: 3600001,
        max: 1 / 0,
        rate: .4
      } ],
      socialSecurity: {
        name: "INPS",
        employeeRate: .036,
        ceiling: 0
      },
      additionalTaxes: []
    },
    BF: {
      name: "Burkina Faso",
      nameLocal: "Burkina Faso",
      slug: "burkina-faso",
      flag: "🇧🇫",
      currency: "XOF",
      currencySymbol: "FCFA",
      taxAuthority: "DGI",
      taxAuthorityFull: "Direction Générale des Impôts",
      incomeTaxBands: [ {
        min: 0,
        max: 3e5,
        rate: 0
      }, {
        min: 300001,
        max: 6e5,
        rate: .0825
      }, {
        min: 600001,
        max: 9e5,
        rate: .1375
      }, {
        min: 900001,
        max: 15e5,
        rate: .165
      }, {
        min: 1500001,
        max: 3e6,
        rate: .22
      }, {
        min: 3000001,
        max: 1 / 0,
        rate: .275
      } ],
      socialSecurity: {
        name: "CNSS",
        employeeRate: .055,
        ceiling: 72e5
      },
      additionalTaxes: []
    },
    NE: {
      name: "Niger",
      nameLocal: "Niger",
      slug: "niger",
      flag: "🇳🇪",
      currency: "XOF",
      currencySymbol: "FCFA",
      taxAuthority: "DGI",
      taxAuthorityFull: "Direction Générale des Impôts",
      incomeTaxBands: [ {
        min: 0,
        max: 3e5,
        rate: 0
      }, {
        min: 300001,
        max: 55e4,
        rate: .01
      }, {
        min: 550001,
        max: 1e6,
        rate: .1
      }, {
        min: 1000001,
        max: 16e5,
        rate: .15
      }, {
        min: 1600001,
        max: 4e6,
        rate: .25
      }, {
        min: 4000001,
        max: 1 / 0,
        rate: .35
      } ],
      socialSecurity: {
        name: "CNSS",
        employeeRate: .0417,
        ceiling: 0
      },
      additionalTaxes: []
    },
    GN: {
      name: "Guinea",
      nameLocal: "Guinée",
      slug: "guinee",
      flag: "🇬🇳",
      currency: "GNF",
      currencySymbol: "FG",
      taxAuthority: "DNI",
      taxAuthorityFull: "Direction Nationale des Impôts",
      incomeTaxBands: [ {
        min: 0,
        max: 5e6,
        rate: 0
      }, {
        min: 5000001,
        max: 1e7,
        rate: .05
      }, {
        min: 10000001,
        max: 15e6,
        rate: .1
      }, {
        min: 15000001,
        max: 2e7,
        rate: .15
      }, {
        min: 20000001,
        max: 5e7,
        rate: .2
      }, {
        min: 50000001,
        max: 1e8,
        rate: .25
      }, {
        min: 100000001,
        max: 1 / 0,
        rate: .35
      } ],
      socialSecurity: {
        name: "CNSS",
        employeeRate: .05,
        ceiling: 0
      },
      additionalTaxes: []
    },
    CG: {
      name: "Congo",
      nameLocal: "Congo-Brazzaville",
      slug: "congo",
      flag: "🇨🇬",
      currency: "XAF",
      currencySymbol: "FCFA",
      taxAuthority: "DGI",
      taxAuthorityFull: "Direction Générale des Impôts",
      incomeTaxBands: [ {
        min: 0,
        max: 464e3,
        rate: .01
      }, {
        min: 464001,
        max: 1e6,
        rate: .1
      }, {
        min: 1000001,
        max: 3e6,
        rate: .25
      }, {
        min: 3000001,
        max: 8e6,
        rate: .4
      }, {
        min: 8000001,
        max: 1 / 0,
        rate: .45
      } ],
      socialSecurity: {
        name: "CNSS",
        employeeRate: .04,
        ceiling: 0
      },
      additionalTaxes: []
    },
    GA: {
      name: "Gabon",
      nameLocal: "Gabon",
      slug: "gabon",
      flag: "🇬🇦",
      currency: "XAF",
      currencySymbol: "FCFA",
      taxAuthority: "DGI",
      taxAuthorityFull: "Direction Générale des Impôts",
      incomeTaxBands: [ {
        min: 0,
        max: 15e5,
        rate: 0
      }, {
        min: 1500001,
        max: 192e4,
        rate: .05
      }, {
        min: 1920001,
        max: 25e5,
        rate: .1
      }, {
        min: 2500001,
        max: 35e5,
        rate: .15
      }, {
        min: 3500001,
        max: 5e6,
        rate: .2
      }, {
        min: 5000001,
        max: 75e5,
        rate: .25
      }, {
        min: 7500001,
        max: 1e7,
        rate: .3
      }, {
        min: 10000001,
        max: 1 / 0,
        rate: .35
      } ],
      socialSecurity: {
        name: "CNSS",
        employeeRate: .025,
        ceiling: 18e6
      },
      additionalTaxes: [ {
        name: "CNAMGS (Assurance maladie)",
        rate: .02,
        onTax: !1
      } ]
    },
    TG: {
      name: "Togo",
      nameLocal: "Togo",
      slug: "togo",
      flag: "🇹🇬",
      currency: "XOF",
      currencySymbol: "FCFA",
      taxAuthority: "OTR",
      taxAuthorityFull: "Office Togolais des Recettes",
      incomeTaxBands: [ {
        min: 0,
        max: 9e5,
        rate: 0
      }, {
        min: 900001,
        max: 4e6,
        rate: .07
      }, {
        min: 4000001,
        max: 6e6,
        rate: .15
      }, {
        min: 6000001,
        max: 1e7,
        rate: .25
      }, {
        min: 10000001,
        max: 1 / 0,
        rate: .35
      } ],
      socialSecurity: {
        name: "CNSS",
        employeeRate: .04,
        ceiling: 0
      },
      additionalTaxes: []
    },
    MG: {
      name: "Madagascar",
      nameLocal: "Madagascar",
      slug: "madagascar",
      flag: "🇲🇬",
      currency: "MGA",
      currencySymbol: "Ar",
      taxAuthority: "DGI",
      taxAuthorityFull: "Direction Générale des Impôts",
      incomeTaxBands: [ {
        min: 0,
        max: 42e5,
        rate: 0
      }, {
        min: 4200001,
        max: 48e5,
        rate: .05
      }, {
        min: 4800001,
        max: 6e6,
        rate: .1
      }, {
        min: 6000001,
        max: 72e5,
        rate: .15
      }, {
        min: 7200001,
        max: 1 / 0,
        rate: .2
      } ],
      socialSecurity: {
        name: "CNaPS",
        employeeRate: .01,
        ceiling: 0
      },
      additionalTaxes: [ {
        name: "OSIE (Santé)",
        rate: .01,
        onTax: !1
      } ]
    },
    BJ: {
      name: "Benin",
      nameLocal: "Bénin",
      slug: "benin",
      flag: "🇧🇯",
      currency: "XOF",
      currencySymbol: "FCFA",
      taxAuthority: "DGI",
      taxAuthorityFull: "Direction Générale des Impôts",
      incomeTaxBands: [ {
        min: 0,
        max: 72e4,
        rate: 0
      }, {
        min: 720001,
        max: 18e5,
        rate: .1
      }, {
        min: 1800001,
        max: 3e6,
        rate: .15
      }, {
        min: 3000001,
        max: 6e6,
        rate: .19
      }, {
        min: 6000001,
        max: 12e6,
        rate: .25
      }, {
        min: 12000001,
        max: 36e6,
        rate: .3
      }, {
        min: 36000001,
        max: 1 / 0,
        rate: .35
      } ],
      socialSecurity: {
        name: "CNSS",
        employeeRate: .036,
        ceiling: 0
      },
      additionalTaxes: []
    },
    TD: {
      name: "Chad",
      nameLocal: "Tchad",
      slug: "tchad",
      flag: "🇹🇩",
      currency: "XAF",
      currencySymbol: "FCFA",
      taxAuthority: "DGI",
      taxAuthorityFull: "Direction Générale des Impôts",
      incomeTaxBands: [ {
        min: 0,
        max: 3e6,
        rate: 0
      }, {
        min: 3000001,
        max: 6e6,
        rate: .1
      }, {
        min: 6000001,
        max: 18e6,
        rate: .15
      }, {
        min: 18000001,
        max: 36e6,
        rate: .2
      }, {
        min: 36000001,
        max: 72e6,
        rate: .3
      }, {
        min: 72000001,
        max: 1 / 0,
        rate: .4
      } ],
      socialSecurity: {
        name: "CNPS",
        employeeRate: .035,
        ceiling: 0
      },
      additionalTaxes: []
    },
    BI: {
      name: "Burundi",
      nameLocal: "Burundi",
      slug: "burundi",
      flag: "🇧🇮",
      currency: "BIF",
      currencySymbol: "FBu",
      taxAuthority: "OBR",
      taxAuthorityFull: "Office Burundais des Recettes",
      incomeTaxBands: [ {
        min: 0,
        max: 18e5,
        rate: 0
      }, {
        min: 1800001,
        max: 6e6,
        rate: .2
      }, {
        min: 6000001,
        max: 12e6,
        rate: .25
      }, {
        min: 12000001,
        max: 36e6,
        rate: .3
      }, {
        min: 36000001,
        max: 1 / 0,
        rate: .35
      } ],
      socialSecurity: {
        name: "INSS",
        employeeRate: .04,
        ceiling: 0
      },
      additionalTaxes: []
    },
    MR: {
      name: "Mauritania",
      nameLocal: "Mauritanie",
      slug: "mauritanie",
      flag: "🇲🇷",
      currency: "MRU",
      currencySymbol: "UM",
      taxAuthority: "DGI",
      taxAuthorityFull: "Direction Générale des Impôts",
      incomeTaxBands: [ {
        min: 0,
        max: 72e4,
        rate: 0
      }, {
        min: 720001,
        max: 108e4,
        rate: .15
      }, {
        min: 1080001,
        max: 252e4,
        rate: .25
      }, {
        min: 2520001,
        max: 42e5,
        rate: .3
      }, {
        min: 4200001,
        max: 1 / 0,
        rate: .4
      } ],
      socialSecurity: {
        name: "CNSS",
        employeeRate: .01,
        ceiling: 0
      },
      additionalTaxes: []
    },
    CF: {
      name: "Central African Republic",
      nameLocal: "République Centrafricaine",
      slug: "centrafrique",
      flag: "🇨🇫",
      currency: "XAF",
      currencySymbol: "FCFA",
      taxAuthority: "DGI",
      taxAuthorityFull: "Direction Générale des Impôts",
      incomeTaxBands: [ {
        min: 0,
        max: 24e5,
        rate: 0
      }, {
        min: 2400001,
        max: 6e6,
        rate: .08
      }, {
        min: 6000001,
        max: 12e6,
        rate: .15
      }, {
        min: 12000001,
        max: 24e6,
        rate: .25
      }, {
        min: 24000001,
        max: 36e6,
        rate: .3
      }, {
        min: 36000001,
        max: 6e7,
        rate: .35
      }, {
        min: 60000001,
        max: 12e7,
        rate: .4
      }, {
        min: 120000001,
        max: 1 / 0,
        rate: .5
      } ],
      socialSecurity: {
        name: "CNPS",
        employeeRate: .03,
        ceiling: 0
      },
      additionalTaxes: []
    },
    DJ: {
      name: "Djibouti",
      nameLocal: "Djibouti",
      slug: "djibouti",
      flag: "🇩🇯",
      currency: "DJF",
      currencySymbol: "FDj",
      taxAuthority: "DGI",
      taxAuthorityFull: "Direction Générale des Impôts",
      incomeTaxBands: [ {
        min: 0,
        max: 36e4,
        rate: .02
      }, {
        min: 360001,
        max: 6e5,
        rate: .1
      }, {
        min: 600001,
        max: 18e5,
        rate: .15
      }, {
        min: 1800001,
        max: 36e5,
        rate: .2
      }, {
        min: 3600001,
        max: 72e5,
        rate: .25
      }, {
        min: 7200001,
        max: 1 / 0,
        rate: .3
      } ],
      socialSecurity: {
        name: "CNSS",
        employeeRate: .04,
        ceiling: 0
      },
      additionalTaxes: []
    },
    KM: {
      name: "Comoros",
      nameLocal: "Comores",
      slug: "comores",
      flag: "🇰🇲",
      currency: "KMF",
      currencySymbol: "FC",
      taxAuthority: "DGI",
      taxAuthorityFull: "Direction Générale des Impôts",
      incomeTaxBands: [ {
        min: 0,
        max: 18e5,
        rate: 0
      }, {
        min: 1800001,
        max: 6e6,
        rate: .1
      }, {
        min: 6000001,
        max: 24e6,
        rate: .2
      }, {
        min: 24000001,
        max: 6e7,
        rate: .3
      }, {
        min: 60000001,
        max: 1 / 0,
        rate: .5
      } ],
      socialSecurity: {
        name: "CNSS",
        employeeRate: .02,
        ceiling: 0
      },
      additionalTaxes: []
    }
  };
  window.FrancoPayeEngine = {
    calculate: function(e, n) {
      if(e==='MA'){
        var api=window.AfroTools&&window.AfroTools.moroccoPaye;
        if(!api)throw new Error('Load morocco-paye.js before calculating Morocco');
        var r=api.calculate(n,'annual');
        return {country:'Morocco',countryLocal:'Maroc',countryCode:'MA',flag:'🇲🇦',taxAuthorityFull:'Direction Générale des Impôts',currency:'MAD',currencySymbol:'MAD',taxAuthority:'DGI',grossAnnual:n,grossMonthly:n/12,socialSecurity:{name:'CNSS + AMO',rate:null,components:{cnss:r.cnss,amo:r.amo},annual:r.mandatory,monthly:r.mandatory/12},taxableAnnual:r.taxable,incomeTax:{annual:r.incomeTax,monthly:r.incomeTax/12},bandBreakdown:r.bands,additionalTaxes:[],totalTax:{annual:r.incomeTax,monthly:r.incomeTax/12},totalDeductions:{annual:r.mandatory+r.incomeTax,monthly:(r.mandatory+r.incomeTax)/12},netAnnual:r.annualNet,netMonthly:r.annualNet/12,effectiveRate:n?r.incomeTax/n:0,assumptions:r.contributionEvidence};
      }
      var i = a[e];
      if (!i) {
        return {
          error: "Country not configured"
        };
      }
      var t = n;
      i.socialSecurity.ceiling > 0 && (t = Math.min(n, i.socialSecurity.ceiling));
      var m = t * i.socialSecurity.employeeRate;
      var r = Math.max(0, n - m);
      if (e === 'CM') r = Math.max(0, r - Math.min(n * .30, 4800000) - 500000);
      var withholdingBase = e === 'CM' && n < 744000 ? 0 : r;
      for (var o = 0, l = [], c = 0; c < i.incomeTaxBands.length; c++) {
        var x = i.incomeTaxBands[c];
        if (withholdingBase > (e === "CM" && x.min ? x.min - 1 : x.min)) {
          var from = e === "CM" ? Math.max(0, x.min - 1) : x.min - 1;
          var u = Math.min(withholdingBase, x.max) - from, y = u * x.rate;
          o += y, l.push({
            rate: x.rate,
            income: u,
            tax: y
          });
        }
      }
      for (var s = 0, d = [], g = 0; g < i.additionalTaxes.length; g++) {
        var S, A = i.additionalTaxes[g];
        s += S = A.onTax ? o * A.rate : n * A.rate, d.push({
          name: A.name,
          annual: S,
          monthly: S / 12
        });
      }
      var F = o + s, T = m + F, h = n - T;
      return {
        country: i.name,
        countryLocal: i.nameLocal,
        countryCode: e,
        currency: i.currency,
        currencySymbol: i.currencySymbol,
        taxAuthority: i.taxAuthority,
        taxAuthorityFull: i.taxAuthorityFull,
        flag: i.flag,
        grossAnnual: n,
        grossMonthly: n / 12,
        socialSecurity: {
          name: i.socialSecurity.name,
          rate: i.socialSecurity.employeeRate,
          annual: m,
          monthly: m / 12
        },
        taxableAnnual: r,
        incomeTax: {
          annual: o,
          monthly: o / 12
        },
        bandBreakdown: l,
        additionalTaxes: d,
        totalTax: {
          annual: F,
          monthly: F / 12
        },
        totalDeductions: {
          annual: T,
          monthly: T / 12
        },
        netAnnual: h,
        netMonthly: h / 12,
        effectiveRate: n > 0 ? F / n : 0
      };
    },
    COUNTRY_CONFIG: a
  };
}();
