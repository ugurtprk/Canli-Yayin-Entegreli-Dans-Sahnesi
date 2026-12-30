import test from 'node:test';
import assert from 'node:assert/strict';
import { waitingRenderer } from '../public/queue.js';
test('Yayında ilk 6 isim ve toplam sayı, sıra ilerlemesi, boş liste', () => {
  const element = () => ({
    children: [],
    append(...els) {
      this.children.push(...els);
    },
    replaceChildren() {
      this.children = [];
    },
  });
  const elements = { waitingList: element(), waitingCount: element() };
  const render = waitingRenderer({ createElement: element, getElementById: (id) => elements[id] });
  const queue = Array.from({ length: 8 }, (_, i) => ({ name: 'Kişi ' + (i + 1) }));
  render(queue);
  assert.equal(elements.waitingCount.textContent, '8 kişi');
  const list = elements.waitingList;
  assert.equal(list.children.length, 6);
  assert.equal(list.children[5].children[1].textContent, 'Kişi 6');
  render(queue.slice(1));
  assert.equal(list.children[0].children[1].textContent, 'Kişi 2');
  assert.equal(list.children[5].children[1].textContent, 'Kişi 7');
  render([]);
  assert.equal(elements.waitingCount.textContent, '0 kişi');
  assert.ok(list.children.every((x) => x.children[1].textContent === '—'));
});
