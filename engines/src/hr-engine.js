!function() {
  "use strict";
  window.AfroTools = window.AfroTools || {};
  var e = {
    NGN: "₦",
    KES: "KES ",
    ZAR: "R",
    GHS: "GHS ",
    EGP: "EGP ",
    TZS: "TZS ",
    UGX: "UGX ",
    RWF: "RWF ",
    XOF: "FCFA ",
    XAF: "FCFA ",
    MAD: "MAD ",
    TND: "TND ",
    AOA: "Kz ",
    ZMW: "ZMW ",
    ZWG: "ZWG ",
    MUR: "MUR ",
    BWP: "BWP ",
    NAD: "N$",
    MWK: "MWK ",
    MZN: "MZN ",
    MGA: "MGA ",
    LSL: "LSL ",
    SZL: "SZL ",
    GNF: "GNF ",
    SLE: "SLE ",
    LRD: "LRD ",
    GMD: "GMD ",
    CVE: "CVE ",
    MRU: "MRU ",
    DJF: "DJF ",
    KMF: "KMF ",
    SCR: "SCR ",
    SOS: "SOS ",
    SDG: "SDG ",
    SSP: "SSP ",
    LYD: "LYD ",
    DZD: "DZD ",
    ETB: "ETB ",
    BIF: "BIF ",
    ERN: "ERN ",
    CDF: "CDF ",
    STN: "STN "
  };
  function n(n, t) {
    return null == n || isNaN(n) ? "—" : (e[t] || t + " ") + Number(n).toLocaleString("en", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    });
  }
  window.AfroTools.HREngine = {
    getMinimumWage: function(t) {
      if ("undefined" == typeof MINIMUM_WAGES || !MINIMUM_WAGES[t]) {
        return null;
      }
      var r = MINIMUM_WAGES[t], o = r.nationalMinimum || {};
      return {
        country: r.name,
        flag: r.flag,
        currency: r.currency,
        symbol: e[r.currency] || r.currency + " ",
        monthly: o.monthly,
        daily: o.daily,
        hourly: o.hourly,
        effectiveDate: o.effectiveDate,
        law: o.law,
        notes: o.notes || r.notes,
        sectorRates: r.sectorRates || null,
        previousRates: r.previousRates || null,
        livingWage: r.livingWage || null,
        noMinimumWage: !!r.noMinimumWage,
        compliance: r.compliance || null,
        fMonthly: o.monthly ? n(o.monthly, r.currency) : null,
        fDaily: o.daily ? n(o.daily, r.currency) : null,
        fHourly: o.hourly ? n(o.hourly, r.currency) : null
      };
    },
    calculateOvertime: function(t) {
      if ("undefined" == typeof OVERTIME_RULES || !OVERTIME_RULES[t.country]) {
        return null;
      }
      var r = OVERTIME_RULES[t.country], o = r.standardHours.weekly || 40, a = t.monthlySalary / (4.33 * o), l = r.overtimeRate, u = 1.5, c = t.dayType || "weekday";
      "weekday" === c ? u = l.weekday || l.daytime || l.first8hrs || l.day || 1.5 : "weekend" === c || "restDay" === c ? u = l.weekend || l.restDay || l.sunday || l.restDayDay || 2 : "publicHoliday" === c ? u = l.publicHoliday || l.restDay || 2 : "night" === c && (u = l.night || l.nighttime || l.nightWeekday || 1.5);
      var overrides = t.agreedTerms || {};
      for (var key of ["weeklyHours", "multiplier", "dailyHours"]) {
        if (overrides[key] != null && (!Number.isFinite(overrides[key]) || overrides[key] <= 0)) {
          return { error: "Enter a positive number for each agreed term." };
        }
      }
      if (overrides.weeklyHours != null) {
        o = overrides.weeklyHours;
        a = t.monthlySalary / (4.33 * o);
      }
      if (overrides.multiplier != null) u = overrides.multiplier;
      var y = a * u * t.overtimeHours, i = t.monthlySalary + y, m = i / (4.33 * o + t.overtimeHours);
      var dailyHours = Number(r.standardHours.daily);
      var dailyHoursAssumed = !(dailyHours > 0 && Number.isFinite(dailyHours));
      if (dailyHoursAssumed) dailyHours = 8;
      if (overrides.dailyHours != null) {
        dailyHours = overrides.dailyHours;
        dailyHoursAssumed = false;
      }
      return {
        country: r.name,
        currency: r.currency,
        symbol: e[r.currency] || r.currency + " ",
        standardHours: r.standardHours,
        hourlyRate: a,
        otMultiplier: u,
        weeklyHoursUsed: o,
        overtimeHours: t.overtimeHours,
        overtimePay: y,
        totalPay: i,
        effectiveHourly: m,
        timeOffEquivalent: {
          hours: t.overtimeHours * u,
          days: t.overtimeHours * u / dailyHours,
          hoursPerDay: dailyHours,
          hoursPerDayAssumed: dailyHoursAssumed,
          dailyValue: a * dailyHours,
          cashEquivalent: y
        },
        maxOvertime: r.maxOvertime || null,
        notes: r.notes || "",
        exemptions: r.exemptions || null,
        timeOff: r.timeOff || null,
        fHourlyRate: n(a, r.currency),
        fOvertimePay: n(y, r.currency),
        fTotalPay: n(i, r.currency),
        fEffectiveHourly: n(m, r.currency)
      };
    },
    getLeaveEntitlements: function(e) {
      if ("undefined" == typeof LEAVE_ENTITLEMENTS || !LEAVE_ENTITLEMENTS[e]) {
        return null;
      }
      var n = LEAVE_ENTITLEMENTS[e], t = (n.annualLeave && n.annualLeave.days || 0) + (n.publicHolidays || 0);
      return {
        country: n.name,
        flag: n.flag,
        currency: n.currency,
        annualLeave: n.annualLeave || {
          days: 0
        },
        sickLeave: n.sickLeave || {
          days: null,
          notes: "Not specified"
        },
        maternityLeave: n.maternityLeave || {
          weeks: 0
        },
        paternityLeave: n.paternityLeave || {
          days: 0,
          notes: "Not specified"
        },
        publicHolidays: n.publicHolidays || 0,
        compassionateLeave: n.compassionateLeave || null,
        familyResponsibility: n.familyResponsibility || null,
        totalDaysOff: t
      };
    },
    calculateSocialSecurity: function(t, r) {
      if ("undefined" == typeof SOCIAL_SECURITY || !SOCIAL_SECURITY[t]) {
        return null;
      }
      for (var o = SOCIAL_SECURITY[t], a = 0, l = 0, u = [], c = 0; c < o.schemes.length; c++) {
        var y = o.schemes[c], i = "number" == typeof y.employeeRate ? y.employeeRate : 0, m = "number" == typeof y.employerRate ? y.employerRate : 0, f = r;
        y.cap && y.cap.monthly && r > y.cap.monthly && (f = y.cap.monthly);
        var s = f * (i / 100), p = f * (m / 100);
        a += s, l += p, u.push({
          name: y.name,
          employeeRate: i,
          employerRate: m,
          employeeAmount: s,
          employerAmount: p,
          cap: y.cap || null,
          notes: y.notes || "",
          law: y.law || "",
          fEmployeeAmount: n(s, o.currency),
          fEmployerAmount: n(p, o.currency)
        });
      }
      return {
        country: o.name,
        flag: o.flag,
        currency: o.currency,
        symbol: e[o.currency] || o.currency + " ",
        monthlySalary: r,
        totalEmployee: a,
        totalEmployer: l,
        totalContribution: a + l,
        netAfterDeductions: r - a,
        totalCostToEmployer: r + l,
        breakdown: u,
        annualEmployee: 12 * a,
        annualEmployer: 12 * l,
        annualTotal: 12 * (a + l),
        fTotalEmployee: n(a, o.currency),
        fTotalEmployer: n(l, o.currency),
        fTotalContribution: n(a + l, o.currency),
        fNetAfterDeductions: n(r - a, o.currency),
        fTotalCostToEmployer: n(r + l, o.currency)
      };
    },
    projectPension: function(t) {
      if ("undefined" == typeof PENSION_SYSTEMS) {
        return null;
      }
      var r = PENSION_SYSTEMS[t.country] || {}, o = t.currentAge || 30, a = t.retirementAge || r.retirementAge || 60, l = a - o;
      if (l <= 0) {
        return null;
      }
      for (var u = t.currentSalary || 0, c = (t.salaryGrowth || 3) / 100, y = (t.contributionRate || r.defaultContribution || 10) / 100, i = (t.growthRate || 8) / 100, m = t.currentBalance || 0, f = [], s = 0; s < l; s++) {
        var p = 12 * u * y, E = m * i;
        m += p + E, u *= 1 + c, f.push({
          year: o + s + 1,
          balance: m,
          contribution: p,
          growth: E
        });
      }
      var S = .04 * m / 12, d = u, R = d > 0 ? S / d * 100 : 0, M = r.currency || "USD";
      return {
        country: r.name || t.country,
        flag: r.flag || "",
        currency: M,
        symbol: e[M] || M + " ",
        retirementAge: a,
        yearsToRetirement: l,
        finalBalance: m,
        monthlyPension: S,
        replacementRatio: R,
        finalSalary: d,
        totalContributed: f.reduce(function(e, n) {
          return e + n.contribution;
        }, 0),
        totalGrowth: f.reduce(function(e, n) {
          return e + n.growth;
        }, 0),
        yearlyProjection: f,
        pensionType: r.pensionType || "contributory",
        notes: r.notes || "",
        fFinalBalance: n(m, M),
        fMonthlyPension: n(S, M),
        fReplacementRatio: R.toFixed(1) + "%"
      };
    },
    formatCurrency: n,
    formatNumber: function(e) {
      return null == e || isNaN(e) ? "—" : Number(e).toLocaleString("en", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
      });
    },
    getAllCountryCodes: function() {
      return "undefined" == typeof MINIMUM_WAGES ? [] : Object.keys(MINIMUM_WAGES).sort(function(e, n) {
        return MINIMUM_WAGES[e].name.localeCompare(MINIMUM_WAGES[n].name);
      });
    },
    CURRENCY_SYMBOLS: e
  };
}(), function(e) {
  "use strict";
  var n = e.AfroTools && e.AfroTools.HREngine;
  if (n) {
    var t = n.calculateOvertime, r = n.formatCurrency;
    n.calculateOvertime = function(e) {
      return e && "holiday" === e.dayType && (e = Object.assign({}, e, {
        dayType: "publicHoliday"
      })), t.call(this, e);
    }, n.calculateSocialSecurity = function(e, t) {
      if ("undefined" == typeof SOCIAL_SECURITY || !SOCIAL_SECURITY[e]) {
        return null;
      }
      var o, a = SOCIAL_SECURITY[e], l = 0, u = 0, c = [];
      for (o = 0; o < (a.schemes || []).length; o += 1) {
        var y = a.schemes[o], i = "number" == typeof y.employeeRate ? y.employeeRate : 0, m = "number" == typeof y.employerRate ? y.employerRate : 0, f = t;
        y.cap && "object" == typeof y.cap && "number" == typeof y.cap.monthly && (f = Math.min(f, y.cap.monthly),
        "number" == typeof y.cap.deductFromTierI && (f = Math.max(0, f - y.cap.deductFromTierI)));
        var s = f * (i / 100), p = f * (m / 100);
        l += s, u += p, c.push({
          name: y.name,
          employeeRate: i,
          employerRate: m,
          employeeAmount: s,
          employerAmount: p,
          cap: y.cap || null,
          notes: y.notes || "",
          law: y.law || "",
          fEmployeeAmount: r(s, a.currency),
          fEmployerAmount: r(p, a.currency)
        });
      }
      return {
        country: a.name,
        flag: a.flag,
        currency: a.currency,
        symbol: n.CURRENCY_SYMBOLS[a.currency] || a.currency + " ",
        monthlySalary: t,
        totalEmployee: l,
        totalEmployer: u,
        totalContribution: l + u,
        netAfterDeductions: t - l,
        totalCostToEmployer: t + u,
        breakdown: c,
        annualEmployee: 12 * l,
        annualEmployer: 12 * u,
        annualTotal: 12 * (l + u),
        fTotalEmployee: r(l, a.currency),
        fTotalEmployer: r(u, a.currency),
        fTotalContribution: r(l + u, a.currency),
        fNetAfterDeductions: r(t - l, a.currency),
        fTotalCostToEmployer: r(t + u, a.currency)
      };
    };
  }
}(window);
