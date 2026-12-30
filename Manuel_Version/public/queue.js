export function waitingRenderer(document) {
  const $ = (id) => document.getElementById(id);
  let queueKey;
  function showWaiting(queue) {
    const visible = queue.slice(0, 6);
    const key = JSON.stringify([queue.length, visible]);
    if (key === queueKey) return;
    queueKey = key;
    $('waitingCount').textContent = queue.length + ' kişi';
    const list = $('waitingList');
    list.replaceChildren();
    for (let i = 0; i < 6; i++) {
      const row = document.createElement('li');
      const rank = document.createElement('b');
      rank.textContent = String(i + 1);
      const label = document.createElement('bdi');
      label.textContent = visible[i]?.name || '—';
      if (!visible[i]) row.className = 'empty';
      row.append(rank, label);
      list.append(row);
    }
  }
  return showWaiting;
}
