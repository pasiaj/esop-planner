"use strict";

function builderDecisions(choices) {
  const draft = withDefaults(choices);
  return DECISIONS.filter(decision => !decision.skip(draft));
}

/* Every applicable decision, in question order, grouped by step (the Builder lists them all on one page),
   with the ones the user has actually answered. A default that was never chosen is not an answer. */
function builderSections(choices) {
  const questions = builderDecisions(choices);
  const answered = questions.filter(decision => choices[decision.id] !== undefined);
  const sections = [];
  for (const decision of questions) {
    let section = sections[sections.length - 1];
    if (!section || section.step !== decision.step) {
      section = { step: decision.step, title: FLOW[decision.step], decisions: [] };
      sections.push(section);
    }
    section.decisions.push(decision);
  }
  return { questions, answered, sections };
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
