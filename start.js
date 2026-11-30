"use strict";
/* Start here: a short, friendly tour of the pages and of how they depend on each other. Static text; links carry the answers in the URL. */

const TOUR = [
  { file: "index.html", name: "Builder", tag: "Step 1", line: "Build your plan, one question at a time.",
    body: "Seven short steps, from \"what do employees get?\" to \"what does each country need?\". Every question shows its choices in plain words, who each choice is good for, and how risky it is in Hong Kong, Finland and China. A star marks the safest choice. The contract grows on the right as you answer.",
    use: "Start here if you are making a plan from scratch. Not sure? Press \"Use the recommended answers\" and change only what you disagree with." },
  { file: "terms.html", name: "Terms table", tag: "The overview", line: "Every decision on one screen.",
    body: "The same questions as the builder, laid out as a table. Compare options side by side, switch on tags, scores and details, or try a ready-made preset (Simple, Standard, Risk optimised, Tax optimised) and see what it does to your scores.",
    use: "Use it to see the whole picture, to compare, or to change one answer without scrolling through seven steps." },
  { file: "explainer.html", name: "Explainer", tag: "Understand it", line: "Your contract in plain English.",
    body: "Goes through your contract clause by clause: what it says, why it is there, and what it means for the employee and for the company. Also shows the one-page notice each person signs, a vesting timeline and quick answers to the usual questions.",
    use: "Read it before you sign, or send it to someone who has to approve the plan." },
  { file: "outcome.html", name: "How it applies to me", tag: "Make it personal", line: "One typical employee, start to finish.",
    body: "Pick a country, then describe an employee: how many units, what they cost, what they are worth at the exit. See what they earn when, what happens if they leave early, and roughly what they keep after tax.",
    use: "Use it to answer \"but what do I actually get?\". Figures are illustrations, not tax advice." },
  { file: "scenarios.html", name: "Scenarios", tag: "What if...?", line: "Real-life events, tested against your plan.",
    body: "Someone resigns, is made redundant or is dismissed; the company is sold or listed. Each event shows what your contract does, from the employee's or the employer's side, with a green, amber or red light for how well it holds up.",
    use: "Use it to find the weak spots while they are still cheap to fix." },
  { file: "operations.html", name: "Running the plan", tag: "After you sign", line: "The to-do list for living with the plan.",
    body: "A checklist of what has to happen to keep the plan working: before the first grant, every hire, every quarter and year, before a funding round, when someone leaves or moves country, at a sale. Tick tasks off as you go; they stay ticked on your device.",
    use: "Hand it to whoever will run the plan day to day." },
  { file: "contract.html", name: "Contract", tag: "The result", line: "The final text, ready to use.",
    body: "The complete plan rules and the grant notice, assembled from your answers. Copy it, download it as a Markdown file or print it. Anything still blank is highlighted yellow.",
    use: "Use it last, and give it to your lawyers for review." }
];

const LINKS = [
  ["You change the vesting period in the builder", "The contract text changes, the Explainer's vesting timeline and the \"How it applies to me\" payout change, the \"Leaves after two years\" scenario changes, and the quarterly vesting tasks in \"Running the plan\" follow."],
  ["You switch on the China terms", "The China score changes, a China schedule appears in the contract, the China scenarios change, and \"Running the plan\" adds the China-specific tasks."],
  ["You pick a preset in the terms table", "All the builder's answers change to match it, so the contract and every other page change with them."],
  ["You choose cash units instead of options", "Tax and risk change in each country, the contract uses different words, and the question about paying the exercise price disappears."]
];

function render() {
  document.getElementById("head").innerHTML = siteHeader("start.html");
  const cards = TOUR.map((p, i) => `<article class="card tour">
      <div class="tour-n" aria-hidden="true">${i + 1}</div>
      <div class="tour-b"><span class="tag ${i % 2 ? "teal" : ""}">${esc(p.tag)}</span>
        <h3>${esc(p.name)}: <span class="tour-l">${esc(p.line)}</span></h3>
        <p>${esc(p.body)}</p>
        <p class="tour-u"><b>When to use it.</b> ${esc(p.use)}</p>
        <a class="btn-link" href="${p.file}" data-page>Open ${esc(p.name)} &rarr;</a></div>
    </article>`).join("");
  document.getElementById("main").innerHTML = `
    <section class="hero" style="grid-template-columns:1fr">
      <div class="card big">
        <div class="kicker">Start here</div>
        <h1 class="page">Your employee equity plan, in plain English</h1>
        <p class="lead">This tool helps a company with a Hong Kong parent and staff in Hong Kong, Finland and China give its people a share in its success, without a pile of legal jargon first. You answer plain questions. The tool writes the contract, checks it against each country and explains it.</p>
        <div class="callout"><b>The only thing to remember.</b> Everything is connected. Your answers sit in one place and every page reads from them, so a change anywhere shows up everywhere. The pages cannot get out of step.</div>
      </div>
    </section>

    <section class="section">
      <div class="kicker">The big picture</div><h2>One set of answers, seven views</h2>
      <div class="hub" role="img" aria-label="Your answers feed the contract, the explainer, the personal example, the scenarios, the task list and the terms table">
        <div class="hub-c"><b>Your answers</b><span>plain questions, one by one</span></div>
        <div class="hub-r">${["Contract", "Explainer", "How it applies to me", "Scenarios", "Running the plan", "Terms table"].map(n => `<span>${n}</span>`).join("")}</div>
      </div>
      <p class="muted" style="max-width:75ch">Change an answer in the builder or the terms table and the other pages follow at once. Open a page and it already reflects what you decided.</p>
    </section>

    <section class="section">
      <div class="kicker">The tour</div><h2>What each page is for</h2>
      <p class="muted" style="max-width:75ch">Read them in this order the first time. After that, jump to whichever one you need.</p>
      <div class="tour-list">${cards}</div>
    </section>

    <section class="section">
      <div class="kicker">Everything affects everything</div><h2>What that looks like in practice</h2>
      <p class="muted" style="max-width:75ch">That is on purpose. A decision about vesting is also a decision about tax, about what happens when someone leaves, and about what you must do every quarter. The tool shows you those knock-on effects instead of leaving you to discover them later.</p>
      <div class="links-grid">${LINKS.map(([a, b]) => `<div class="card"><b>${esc(a)}</b><p>${esc(b)}</p></div>`).join("")}</div>
    </section>

    <section class="section">
      <div class="kicker">Handy to know</div><h2>Four things that make it easier</h2>
      <div class="boxes" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">
        <div class="box emp"><h4>Nothing to save</h4><ul><li>Your answers live in the page address. Bookmark it, or send the link, and others see the same plan.</li></ul></div>
        <div class="box co"><h4>Private</h4><ul><li>Nothing is sent anywhere. Everything runs in your browser.</li></ul></div>
        <div class="box trade"><h4>No dead ends</h4><ul><li>Skipped a question? The standard answer fills in. You can change it at any time.</li></ul></div>
        <div class="box"><h4>A draft, not advice</h4><ul><li>It does the heavy lifting; a lawyer in each country should still review the result.</li></ul></div>
      </div>
      <p style="margin-top:22px"><a class="btn-link big" href="index.html" data-page>Start the builder &rarr;</a></p>
    </section>`;
  const fix = () => document.querySelectorAll("a[data-page]").forEach(a => a.href = a.getAttribute("href").split("#")[0] + location.hash);
  fix();
}
render();
