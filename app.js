'use strict';

(() => {
  const byId = id => document.getElementById(id);
  const drawing = document.querySelector('.blueprint');
  const views = document.querySelectorAll('button[data-view]');
  const quantity = byId('quantity');
  const formatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
  const money = cents => formatter.format(cents / 100);
  const change = cents => (cents > 0 ? '+' : '') + money(cents);
  const basis = { blank: 'mm', drill: 'holes', finish: 'coat' };
  const legend = {
    a: 'Approved drawing · 120 mm wide',
    b: 'Revised drawing · 150 mm wide',
    overlay: 'Gold shows changes. Dashes show Rev A.'
  };
  let state = Quote.start();

  function element(tag, text, className) {
    const el = document.createElement(tag);
    el.textContent = text;
    if (className) el.className = className;
    return el;
  }

  function describeFeature(line) {
    const { before, after, deltaCents } = line;
    const price = item => item.operations + ' ' + basis[item.id] + ' × '
      + money(item.rateCents) + ' × ' + item.source.quantity + ' plates';
    return 'A · ' + price(before) + ' = ' + money(before.totalCents)
      + '. B · ' + price(after) + ' = ' + money(after.totalCents)
      + '. Order change ' + change(deltaCents) + '.';
  }

  function renderDrawing(report) {
    const { view, focus } = drawing.dataset;
    const selected = report.lines.find(line => line.id === focus);
    const part = view === 'a' ? report.original : report.proposal;
    byId('drawing-description').textContent = 'Revision ' + part.revision + ', '
      + part.width + ' by 80 mm with ' + part.holes + ' through holes of diameter 8 mm.'
      + (view === 'overlay' ? ' The previous edge and original right hole centers are dashed.' : '');
    byId('legend').textContent = legend[view];
    for (const button of views) {
      button.setAttribute('aria-pressed', String(button.dataset.view === view));
    }
    byId('note-heading').textContent = selected
      ? 'MP-204 · ' + selected.after.label
      : 'What changed on MP-204?';
    byId('note').textContent = selected ? describeFeature(selected)
      : 'Width increases from 120 to 150 mm. The right pair moves out and two new holes sit on the centerline. The finish stays the same.';
  }

  function makeRow(line) {
    const row = element('div', '', 'line');
    const source = element('button', '', 'source');
    source.id = 'trace-' + line.id;
    source.setAttribute('aria-expanded', 'false');
    source.setAttribute('aria-controls', 'detail-' + line.id);
    source.dataset.feature = line.id;
    source.append(element('span', line.after.label), element('small', line.after.detail));
    source.addEventListener('click', () => {
      drawing.dataset.focus = drawing.dataset.focus === line.id ? 'all' : line.id;
      render();
    });
    const review = element('label', '', 'review');
    const check = document.createElement('input');
    check.id = 'review-' + line.id;
    check.type = 'checkbox';
    check.setAttribute('aria-label', 'Reviewed ' + line.after.label);
    check.addEventListener('change', () => {
      state = Quote.toggleReview(state, line.id);
      render();
    });
    review.append(check);
    const original = element('span', money(line.before.unitCents), 'before');
    original.setAttribute('aria-label', 'Rev A unit cost ' + original.textContent);
    const proposal = element('div', '', 'after');
    proposal.append(element('span', money(line.after.unitCents)), element('small', ''));
    const detail = element('div', '', 'detail');
    detail.id = 'detail-' + line.id;
    row.append(source, original, proposal, review, element('span', 'Same', 'same'), detail);
    byId('lines').append(row);
  }

  function updateRow(line) {
    const source = byId('trace-' + line.id);
    const row = source.parentElement;
    const active = drawing.dataset.focus === line.id;
    source.setAttribute('aria-expanded', String(active));
    const check = byId('review-' + line.id);
    check.checked = line.reviewed;
    check.disabled = state.approved || !line.changed;
    check.parentElement.hidden = !line.changed;
    row.querySelector('.same').hidden = line.changed;
    const delta = row.querySelector('.after small');
    delta.textContent = change(line.deltaCents);
    delta.hidden = !line.changed;
    const detail = byId('detail-' + line.id);
    detail.hidden = !active;
    detail.textContent = 'Drawing ' + line.after.source.drawing + ' · ' + line.before.detail
      + ' → ' + line.after.detail + '. ' + describeFeature(line);
  }

  function download(quote) {
    const content = JSON.stringify(quote, null, 2) + '\n';
    const href = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = href;
    link.download = quote.number + '-rev-' + quote.revision + '-' + quote.quantity + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  }

  function historyRow(quote) {
    const row = document.createElement('li');
    const downloadButton = element('button', 'Download JSON');
    downloadButton.setAttribute('aria-label', 'Download JSON for revision ' + quote.revision);
    downloadButton.addEventListener('click', () => download(quote));
    row.append(
      element('strong', quote.drawing + ' · Rev ' + quote.revision),
      element('span', quote.quantity + ' plates × ' + money(quote.unitCents)),
      element('b', money(quote.totalCents)), downloadButton
    );
    return row;
  }

  function render(message) {
    const report = Quote.compare(state);
    const { original, proposal } = report;
    const affected = report.lines.filter(line => line.changed).length;
    const reviewed = state.reviewed.length;
    quantity.value = String(proposal.quantity);
    quantity.disabled = state.approved;
    const volume = proposal.quantity - original.quantity;
    byId('summary').textContent = volume
      ? 'Rev B adds ' + volume + ' plates to the order and ' + money(proposal.unitCents - original.unitCents) + ' to each plate.'
      : 'A wider blank and two extra holes add ' + money(proposal.unitCents - original.unitCents)
        + ' per plate on a ' + proposal.quantity + '-plate order.';
    byId('delta').textContent = change(report.deltaCents);
    byId('unit-a').textContent = money(original.unitCents);
    byId('unit-b').textContent = money(proposal.unitCents);
    byId('total-a').textContent = money(original.totalCents);
    byId('total-b').textContent = money(proposal.totalCents);
    renderDrawing(report);
    report.lines.forEach(updateRow);
    byId('progress').textContent = state.approved ? 'Rev B approved'
      : reviewed + ' of ' + affected + ' changes reviewed';
    byId('message').textContent = message || (state.approved ? 'Both quotes are saved below.'
      : report.canApprove ? 'Ready for approval.' : 'Rev A remains approved for 50 plates.');
    byId('approve').disabled = !report.canApprove;
    byId('approve').textContent = state.approved ? 'Approved' : 'Approve Rev B';
    byId('history').replaceChildren(...state.history.map(historyRow));
  }

  for (const count of Quote.quantities) quantity.add(new Option(count, count));
  for (const line of Quote.compare(state).lines) makeRow(line);
  for (const button of views) {
    button.addEventListener('click', () => {
      drawing.dataset.view = button.dataset.view;
      renderDrawing(Quote.compare(state));
    });
  }
  quantity.addEventListener('change', () => {
    state = Quote.setQuantity(state, Number(quantity.value));
    render('Quantity changed. Review the revised totals.');
  });
  byId('approve').addEventListener('click', () => {
    state = Quote.approve(state);
    render();
    byId('history').querySelector('li:last-child button').focus();
  });
  byId('reset').addEventListener('click', () => {
    state = Quote.start();
    drawing.dataset.view = 'overlay';
    drawing.dataset.focus = 'all';
    render('Demo reset. Rev A covers 50 plates.');
  });
  render();
})();
