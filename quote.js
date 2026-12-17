'use strict';

const Quote = (() => {
  const quantities = Object.freeze([50, 75, 100]);

  function buildQuote(revision, quantity) {
    const width = revision === 'A' ? 120 : 150;
    const holes = revision === 'A' ? 4 : 6;
    const drawing = 'MP-204';

    function price(id, label, detail, operations, rateCents) {
      const source = Object.freeze({ drawing, revision, feature: id, quantity });
      const unitCents = operations * rateCents;
      return Object.freeze({
        id, label, detail, source, operations, rateCents,
        unitCents, totalCents: quantity * unitCents
      });
    }

    const lines = Object.freeze([
      price('blank', 'Aluminum blank', width + ' × 80 mm', width, 10),
      price('drill', 'Through holes', holes + ' × Ø8 mm', holes, 75),
      price('finish', 'Surface finish', 'Clear anodize', 1, 300)
    ]);
    const unitCents = lines.reduce((sum, line) => sum + line.unitCents, 0);
    return Object.freeze({
      number: 'Q-1048', drawing, revision, quantity, width, holes, currency: 'USD',
      lines, unitCents, totalCents: unitCents * quantity
    });
  }

  function start() {
    return Object.freeze({
      history: Object.freeze([buildQuote('A', 50)]),
      proposal: buildQuote('B', 50),
      reviewed: Object.freeze([]),
      approved: false
    });
  }

  function compare(state) {
    const { history, proposal, reviewed, approved } = state;
    const original = history[0];
    const lines = proposal.lines.map(after => {
      const before = original.lines.find(line => line.id === after.id);
      const changed = before.detail !== after.detail || before.unitCents !== after.unitCents
        || original.quantity !== proposal.quantity;
      return Object.freeze({
        id: after.id, before, after, changed, reviewed: reviewed.includes(after.id),
        deltaCents: after.totalCents - before.totalCents
      });
    });
    const canApprove = !approved && lines.every(line => !line.changed || line.reviewed);
    return Object.freeze({
      original, proposal, lines: Object.freeze(lines), canApprove,
      deltaCents: proposal.totalCents - original.totalCents
    });
  }

  function requireDraft(state) {
    if (state.approved) throw new Error('This quote is already approved.');
  }

  function setQuantity(state, quantity) {
    requireDraft(state);
    if (!quantities.includes(quantity)) throw new RangeError('Unsupported order quantity.');
    if (quantity === state.proposal.quantity) return state;
    // A review concerns the entire priced batch, including its quantity.
    return Object.freeze({
      ...state, proposal: buildQuote('B', quantity), reviewed: Object.freeze([])
    });
  }

  function toggleReview(state, id) {
    requireDraft(state);
    const line = compare(state).lines.find(item => item.id === id);
    if (!line?.changed) throw new RangeError('Only changed lines can be reviewed.');
    const reviewed = line.reviewed
      ? state.reviewed.filter(existing => existing !== id)
      : [...state.reviewed, id];
    return Object.freeze({ ...state, reviewed: Object.freeze(reviewed) });
  }

  function approve(state) {
    requireDraft(state);
    if (!compare(state).canApprove) throw new Error('Review all changed lines first.');
    return Object.freeze({
      ...state, approved: true, history: Object.freeze([...state.history, state.proposal])
    });
  }

  return Object.freeze({ start, compare, setQuantity, toggleReview, approve, quantities });
})();

if (typeof module !== 'undefined') module.exports = Quote;
