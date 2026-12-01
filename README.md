# ESOP planner

A browser tool for drafting an employee equity plan for a group with a Hong Kong parent company and staff in Hong Kong, Finland and mainland China. It is plain HTML and JavaScript: no build step, no server, nothing leaves the browser.

**Draft generator, not legal or tax advice.** Have the result reviewed by counsel in each country. Risk ratings and tax figures come from desk research and are marked with a confidence level where known.

Start here: https://pasiaj.com/esop-planner/

The directory and `index.html` open the introduction. For the Builder, open `builder.html`. Old Builder links that include a plan still open the Builder. The `start.html` address redirects to the introduction.

## Pages

| Page | What it does |
|------|--------------|
| `index.html` | Introduction, sample contracts and links organised by what you want to do |
| `builder.html` | Builder: answer the questions, see the Plan rules and a per-person Grant Notice, with compatibility scores for HK, FI and CN |
| `explainer.html` | The plan explained in plain language |
| `outcome.html` | **How it applies to me**: Understand your award and try an example with your own numbers |
| `scenarios.html` | Scenarios from the employee's or the employer's side |
| `operations.html` | Duties and deadlines of running the plan, by trigger |
| `terms.html` | Compact terms table with presets |
| `contract.html` | The final contract text, ready to copy, download or print |

Your answers live in the URL hash, so a link carries a whole configuration. Company and subsidiary names are filled in on the builder page.

## Run locally

```sh
python3 -m http.server 8000
```

then open http://localhost:8000/.

## Release

`tools/publish.sh <path to xpost checkout>` copies the static files into `nginx/www/pasiaj.com/esop-planner/` of the site repo; merging that change deploys it.
