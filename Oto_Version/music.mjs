// Referans yalnızca yönetim panelindeki bağlantıdır. Sunucu bu adresi açmaz.
export function reference(value) {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  if (raw.length <= 2048 && URL.canParse(raw)) {
    const url = new URL(raw);
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
  }
  throw Error('Referans için https:// ile başlayan tam bağlantıyı yazın veya alanı boş bırakın.');
}
