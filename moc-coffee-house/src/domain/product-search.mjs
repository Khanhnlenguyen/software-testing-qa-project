/** Bỏ dấu tiếng Việt và chữ hoa để tìm kiếm không phân biệt cách gõ. */
export function foldVietnamese(text) {
  return String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

const comparators = {
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
  name: (a, b) => a.name.localeCompare(b.name, 'vi'),
};

export function selectProducts(
  products,
  { category = 'all', query = '', sort = 'default', saved = new Set() } = {},
) {
  const needle = foldVietnamese(query).trim();
  const matches = products.filter((product) => {
    const inCategory =
      category === 'all' ||
      (category === 'saved' ? saved.has(product.id) : product.category === category);
    return inCategory && foldVietnamese(`${product.name} ${product.short}`).includes(needle);
  });
  return comparators[sort] ? matches.sort(comparators[sort]) : matches;
}
