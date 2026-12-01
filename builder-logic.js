"use strict";

function builderDecisions(choices) {
  const draft = withDefaults(choices);
  return DECISIONS.filter(decision => !decision.skip(draft));
}

function currentDecision(choices, activeId, questions = builderDecisions(choices)) {
  return questions.find(decision => decision.id === activeId) ||
    questions.find(decision => choices[decision.id] === undefined);
}

function builderFlow(choices, activeId, reviewing = false) {
  const questions = builderDecisions(choices);
  const current = reviewing ? undefined : currentDecision(choices, activeId, questions);
  const index = current ? questions.indexOf(current) : questions.length;
  const answered = questions.filter(decision => choices[decision.id] !== undefined);
  const previous = questions[index - 1];
  const next = questions[index + 1];
  const continueLabel = !current ? undefined : choices[current.id] === undefined
    ? "Use the default and continue" : "Next decision";
  return { questions, current, previous, next, answered, continueLabel };
}

/* Drop choices invalidated by an edit and keep compatible later answers. */
function applyBuilderChoice(choices, id, value) {
  const next = { ...choices, [id]: value };
  const draft = withDefaults(next);
  for (const key of Object.keys(next)) {
    if (draft[key] !== next[key]) delete next[key];
  }
  return next;
}

/* Clear both sources that could restore the previous plan. */
function resetBuilderPlan() {
  forgetPlan();
  state.choice = {};
  state.view = "hk";
  history.replaceState(null, "", location.pathname + location.search);
}
