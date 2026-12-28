/* Reload revenue layers (Dec 2026).
   1. Applies outbound links from data/affiliate-config.json (one central file).
   2. Tariff and battery optimiser calculator (illustrative model, not a quote).
   3. Battery retrofit checker quiz.
   No data is sent anywhere; everything runs in the browser. */
(function () {
  "use strict";

  var REL = "sponsored noopener";

  function safeUrl(url) {
    return typeof url === "string" && /^https:\/\//i.test(url) && url.indexOf("stewraw" + "25-21") === -1;
  }

  function applyLinks(config) {
    var links = (config && config.links) || {};
    Array.prototype.forEach.call(document.querySelectorAll("a[data-aff]"), function (a) {
      var item = links[a.getAttribute("data-aff")];
      if (item && safeUrl(item.url)) a.href = item.url;
      a.rel = REL;
      a.target = "_blank";
    });
    var slots = document.getElementById("supplier-slots");
    var referrals = config && Array.isArray(config.supplierReferrals) ? config.supplierReferrals : [];
    if (slots && referrals.length) {
      slots.innerHTML = "";
      referrals.forEach(function (ref) {
        if (!ref || !safeUrl(ref.url)) return;
        var card = document.createElement("div");
        card.className = "rv-slot";
        var h = document.createElement("h3");
        h.textContent = ref.name || "Energy supplier";
        var p = document.createElement("p");
        p.textContent = ref.note || "Supplier site. Check current tariffs for your postcode.";
        var a = document.createElement("a");
        a.href = ref.url;
        a.rel = REL;
        a.target = "_blank";
        a.textContent = "Visit " + (ref.name || "supplier") + " (opens in a new tab)";
        card.appendChild(h);
        card.appendChild(p);
        card.appendChild(a);
        slots.appendChild(card);
      });
    }
    if (config && config.affiliateLinksLive === true) {
      Array.prototype.forEach.call(document.querySelectorAll("[data-aff-status]"), function (el) {
        el.textContent = "Some links on this page are affiliate links. If you buy through them, Reload may earn a commission, at no extra cost to you.";
      });
    }
  }

  if (document.querySelector("a[data-aff], #supplier-slots") && window.fetch) {
    fetch("data/affiliate-config.json", { credentials: "omit" })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (config) { if (config) applyLinks(config); })
      .catch(function () { /* keep the plain links written in the page */ });
  }

  /* ---------- Tariff and battery optimiser ---------- */
  var form = document.getElementById("tariff-form");
  if (form) {
    var YIELD = 980; // kWh per kWp, the local model already used on this site
    var $ = function (id) { return document.getElementById(id); };
    var num = function (id) { var v = parseFloat($(id).value); return isFinite(v) ? v : NaN; };
    var gbp = function (v) { return "£" + Math.round(v).toLocaleString("en-GB"); };
    var kwh = function (v) { return Math.round(v).toLocaleString("en-GB") + " kWh"; };

    // Simple, transparent model. Assumptions are listed on the page.
    // Daytime use is taken as 35% of annual usage, evening and overnight use as 65%.
    // Battery: 90% usable, 90% round-trip efficiency, up to 300 useful cycles a year.
    function flows(gen, usage, battery, smart) {
      var dayUse = usage * 0.35;
      var eveningUse = usage * 0.65;
      var direct = Math.min(gen, dayUse);
      var surplus = gen - direct;
      var capacity = battery > 0 ? battery * 0.9 * 300 : 0;
      var stored = Math.min(surplus, eveningUse, capacity);
      var delivered = stored * 0.9;
      var spare = Math.max(0, capacity - stored);
      var gridCharge = smart && battery > 0 ? Math.min(spare, Math.max(0, eveningUse - delivered)) : 0;
      var offPeakDelivered = gridCharge * 0.9;
      var exported = surplus - stored;
      var imported = Math.max(0, usage - direct - delivered - offPeakDelivered);
      return { direct: direct, stored: delivered, exported: exported, imported: imported, offPeak: gridCharge, selfUsed: direct + delivered };
    }

    function scenario(gen, usage, battery, dayRate, offRate, exportRate, smart) {
      var f = flows(gen, usage, battery, smart);
      var cost = (f.imported * dayRate + f.offPeak * offRate - f.exported * exportRate) / 100;
      return { cost: cost, flows: f };
    }

    function run(e) {
      if (e) e.preventDefault();
      var err = $("tariff-error");
      var kwp = num("t-kwp");
      var noBattery = $("t-nobattery").checked;
      var battery = noBattery ? 0 : num("t-battery");
      var usage = num("t-usage");
      var curImport = num("t-import");
      var curExport = num("t-export");
      var smartDay = num("t-smart-day");
      var smartOff = num("t-smart-off");
      var smartExport = num("t-smart-export");
      var battCost = $("t-batt-cost").value === "" ? NaN : num("t-batt-cost");
      var problems = [];
      if (!(kwp >= 0 && kwp <= 50)) problems.push("system size between 0 and 50 kWp");
      if (!noBattery && !(battery > 0 && battery <= 100)) problems.push("battery size between 0.1 and 100 kWh, or tick “No battery”");
      if (!(usage > 0 && usage <= 50000)) problems.push("annual usage between 1 and 50,000 kWh");
      [curImport, curExport, smartDay, smartOff, smartExport].forEach(function (v) {
        if (!(v >= 0 && v <= 150)) problems.push("rates between 0 and 150p per kWh");
      });
      if (problems.length) {
        var uniq = problems.filter(function (p, i) { return problems.indexOf(p) === i; });
        err.textContent = "Please check: " + uniq.join("; ") + ".";
        err.hidden = false;
        $("tariff-results").hidden = true;
        return;
      }
      err.hidden = true;

      var gen = kwp * YIELD;
      var current = scenario(gen, usage, battery, curImport, curImport, curExport, false);
      var smart = scenario(gen, usage, battery, smartDay, smartOff, smartExport, true);
      var saving = current.cost - smart.cost;

      $("r-saving").textContent = (saving >= 0 ? "" : "−") + gbp(Math.abs(saving)) + " a year";
      $("r-saving-sub").textContent = saving >= 0
        ? "Estimated difference in yearly electricity cost, smart tariff compared with your current rates."
        : "On these figures the smart tariff example costs more than your current rates.";
      $("r-current").textContent = gbp(current.cost);
      $("r-smart").textContent = gbp(smart.cost);
      $("r-gen").textContent = kwh(gen);

      var paybackText, paybackSub;
      if (battery > 0) {
        var smartNoBatt = scenario(gen, usage, 0, smartDay, smartOff, smartExport, true);
        var benefit = smartNoBatt.cost - smart.cost;
        $("r-batt-benefit").textContent = gbp(Math.max(0, benefit)) + " a year";
        if (battCost > 0 && benefit > 0) {
          paybackText = (battCost / benefit).toFixed(1) + " years";
          paybackSub = "Guide battery cost divided by the estimated yearly benefit of having the battery on the smart tariff.";
        } else if (benefit <= 0) {
          paybackText = "No clear benefit";
          paybackSub = "On these figures the battery does not reduce the yearly cost on the smart tariff example.";
        } else {
          paybackText = "Add a guide cost";
          paybackSub = "Enter a guide installed battery cost to see a simple payback indication.";
        }
      } else {
        var withBatt = scenario(gen, usage, 5, smartDay, smartOff, smartExport, true);
        var gain = smart.cost - withBatt.cost;
        $("r-batt-benefit").textContent = gbp(Math.max(0, gain)) + " a year";
        if (battCost > 0 && gain > 0) {
          paybackText = (battCost / gain).toFixed(1) + " years";
          paybackSub = "Example: adding a 5 kWh battery. Guide cost divided by its estimated yearly benefit on the smart tariff.";
        } else {
          paybackText = gain > 0 ? "Add a guide cost" : "No clear benefit";
          paybackSub = "Example based on adding a 5 kWh battery. Enter a guide installed cost to see a simple payback indication.";
        }
      }
      $("r-payback").textContent = paybackText;
      $("r-payback-sub").textContent = paybackSub;
      $("r-batt-label").textContent = battery > 0 ? "Estimated yearly benefit of your battery" : "Estimated yearly benefit of adding a 5 kWh battery";

      $("r-detail").textContent = "Modelled generation " + kwh(gen) + " (about " + YIELD + " kWh per kWp). "
        + "Estimated solar used in the home " + kwh(smart.flows.selfUsed) + ", exported " + kwh(smart.flows.exported)
        + ", imported from the grid " + kwh(smart.flows.imported) + "."
        + (smart.flows.stored > 0 ? " About " + kwh(smart.flows.stored / 0.9 - smart.flows.stored) + " is lost in battery charging and discharging." : "")
        + (smart.flows.offPeak > 0 ? " About " + kwh(smart.flows.offPeak) + " is charged from the grid at the off-peak rate." : "");
      $("tariff-results").hidden = false;
    }

    form.addEventListener("submit", run);
    $("t-nobattery").addEventListener("change", function () {
      $("t-battery").disabled = this.checked;
    });
    form.addEventListener("reset", function () {
      window.setTimeout(function () {
        $("t-battery").disabled = $("t-nobattery").checked;
        $("tariff-results").hidden = true;
        $("tariff-error").hidden = true;
      }, 0);
    });
    run();
  }

  /* ---------- Battery retrofit checker ---------- */
  var quiz = document.getElementById("retrofit-quiz");
  if (quiz) {
    var steps = [
      { key: "solar", q: "Do you already have solar panels?", options: [
        ["yes", "Yes, solar is already fitted"],
        ["no", "No solar yet"]
      ] },
      { key: "age", q: "Roughly how old is the solar system?", options: [
        ["under5", "Under 5 years"],
        ["5to10", "5 to 10 years"],
        ["over10", "Over 10 years"],
        ["unknown", "Not sure"]
      ] },
      { key: "inverter", q: "Is the current inverter working?", options: [
        ["yes", "Yes, working normally"],
        ["no", "No, it shows a fault or has stopped"],
        ["unknown", "Not sure"]
      ] },
      { key: "battery", q: "Do you already have a battery?", options: [
        ["no", "No battery"],
        ["yes", "Yes, a battery is fitted"]
      ] },
      { key: "loads", q: "Do you have, or plan to get, an electric vehicle or a heat pump?", options: [
        ["ev", "Electric vehicle"],
        ["hp", "Heat pump"],
        ["both", "Both"],
        ["neither", "Neither"]
      ] }
    ];
    var answers = {};
    var index = 0;
    var stepBox = document.getElementById("quiz-step");
    var resultBox = document.getElementById("quiz-result");
    var progress = document.getElementById("quiz-progress");
    var backBtn = document.getElementById("quiz-back");

    function label(stepKey, value) {
      var step = steps.filter(function (s) { return s.key === stepKey; })[0];
      var found = step.options.filter(function (o) { return o[0] === value; })[0];
      return found ? found[1] : "";
    }

    function recommend() {
      var a = answers;
      var loads = a.loads === "neither" ? "" : " With an EV or heat pump, a battery and a smart off-peak tariff can store cheaper overnight electricity as well as spare solar.";
      if (a.solar === "no") {
        return {
          title: "Start with a full solar and battery design",
          text: "Without solar already fitted, the right next step is a full design that looks at the roof, usage and whether a battery makes sense from day one. The OpenSolar quotation form is the place to start." + loads,
          cta: { href: "contact.html?enquiry=solar,battery#quote", text: "Open the solar and battery quotation form" },
          alt: null
        };
      }
      if (a.inverter === "no") {
        return {
          title: "Inverter check first, then consider a hybrid inverter swap",
          text: "A faulty inverter needs checking before anything is added. If the inverter is at the end of its life, swapping to a hybrid inverter that can run a battery is often the tidy route, and a battery can be fitted at the same time or later. If it turns out to be a simple fault, our Inverter Fault Rescue may be enough." + loads,
          cta: { href: "contact.html?enquiry=battery#quote", text: "Ask about an inverter swap and battery" },
          alt: { href: "solar-services.html#inverter-rescue", text: "See Inverter Fault Rescue" }
        };
      }
      if (a.battery === "yes") {
        return {
          title: "Review the battery and tariff you already have",
          text: "You already have solar and a battery. The useful next step is usually to check the battery is charging and discharging as expected and that the tariff suits how you use power. If the system is older or the inverter is uncertain, a health check can confirm it." + loads,
          cta: { href: "contact.html?enquiry=tariff-tune-up#quote", text: "Ask about a tariff and battery tune-up" },
          alt: { href: "tariff-optimiser.html", text: "Try the tariff optimiser" }
        };
      }
      if (a.age === "over10" || a.inverter === "unknown") {
        return {
          title: "Survey first: AC-coupled battery or hybrid inverter swap",
          text: "On an older system, or where the inverter condition is not known, a survey decides the route. If the existing inverter is healthy, an AC-coupled battery can often be added alongside it. If the inverter is near the end of its life, a hybrid inverter swap may suit better." + loads,
          cta: { href: "contact.html?enquiry=battery#quote", text: "Request a battery retrofit survey" },
          alt: { href: "solar-services.html#solar-mot", text: "See the Solar MOT and health check" }
        };
      }
      return {
        title: "AC-coupled battery retrofit is likely to suit",
        text: "With working solar and a healthy inverter, an AC-coupled battery can usually be added without replacing the existing inverter. It stores spare solar for the evening and can charge on off-peak rates. A survey confirms compatibility, the consumer unit and the battery size." + loads,
        cta: { href: "contact.html?enquiry=battery#quote", text: "Request a battery retrofit survey" },
        alt: { href: "battery.html", text: "Read about battery storage" }
      };
    }

    function renderProgress() {
      progress.innerHTML = "";
      steps.forEach(function (_, i) {
        var s = document.createElement("span");
        if (i <= index && resultBox.hidden) s.className = "is-done";
        if (!resultBox.hidden) s.className = "is-done";
        progress.appendChild(s);
      });
    }

    function renderStep() {
      var step = steps[index];
      resultBox.hidden = true;
      stepBox.hidden = false;
      stepBox.innerHTML = "";
      var lab = document.createElement("p");
      lab.className = "rv-step-label";
      lab.textContent = "Question " + (index + 1) + " of " + steps.length;
      var h = document.createElement("h2");
      h.id = "quiz-question";
      h.tabIndex = -1;
      h.textContent = step.q;
      var opts = document.createElement("div");
      opts.className = "rv-options";
      opts.setAttribute("role", "group");
      opts.setAttribute("aria-labelledby", "quiz-question");
      step.options.forEach(function (o) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "rv-option";
        b.textContent = o[1];
        b.setAttribute("aria-pressed", answers[step.key] === o[0] ? "true" : "false");
        b.addEventListener("click", function () {
          answers[step.key] = o[0];
          if (index < steps.length - 1) {
            index += 1;
            renderStep();
          } else {
            renderResult();
          }
        });
        opts.appendChild(b);
      });
      stepBox.appendChild(lab);
      stepBox.appendChild(h);
      stepBox.appendChild(opts);
      backBtn.hidden = index === 0;
      renderProgress();
      if (index > 0 || Object.keys(answers).length) h.focus();
    }

    function renderResult() {
      var r = recommend();
      stepBox.hidden = true;
      resultBox.hidden = false;
      resultBox.innerHTML = "";
      var lab = document.createElement("p");
      lab.className = "rv-step-label";
      lab.textContent = "Your guide result";
      var h = document.createElement("h2");
      h.tabIndex = -1;
      h.textContent = r.title;
      var p = document.createElement("p");
      p.textContent = r.text;
      var note = document.createElement("p");
      note.className = "rv-help";
      note.textContent = "This is a guide based on your answers, not a survey or a quote. Compatibility is confirmed on survey.";
      var actions = document.createElement("div");
      actions.className = "rv-actions";
      var cta = document.createElement("a");
      cta.className = "rv-btn rv-btn--primary";
      cta.href = r.cta.href;
      cta.textContent = r.cta.text;
      actions.appendChild(cta);
      if (r.alt) {
        var alt = document.createElement("a");
        alt.className = "rv-btn rv-btn--ghost";
        alt.href = r.alt.href;
        alt.textContent = r.alt.text;
        actions.appendChild(alt);
      }
      var again = document.createElement("button");
      again.type = "button";
      again.className = "rv-btn rv-btn--ghost";
      again.textContent = "Start again";
      again.addEventListener("click", function () {
        answers = {};
        index = 0;
        renderStep();
        document.getElementById("quiz-question").focus();
      });
      actions.appendChild(again);
      var ul = document.createElement("ul");
      ul.className = "rv-answers";
      steps.forEach(function (s) {
        var li = document.createElement("li");
        li.textContent = s.q + " " + label(s.key, answers[s.key]);
        ul.appendChild(li);
      });
      resultBox.appendChild(lab);
      resultBox.appendChild(h);
      resultBox.appendChild(p);
      resultBox.appendChild(note);
      resultBox.appendChild(actions);
      resultBox.appendChild(ul);
      backBtn.hidden = false;
      renderProgress();
      h.focus();
    }

    backBtn.addEventListener("click", function () {
      if (!resultBox.hidden) {
        index = steps.length - 1;
      } else if (index > 0) {
        index -= 1;
      }
      renderStep();
    });

    renderStep();
  }
})();
