// O n8n está achatando os dados, vamos reconstruir
const items = [];
for (let i = 0; i < 20; i++) {
  if ($input.first().json[`items[${i}].id`]) {
    items.push({
      id: $input.first().json[`items[${i}].id`],
      type: $input.first().json[`items[${i}].type`] || 'UNKNOWN',
      amount: $input.first().json[`items[${i}].amount`],
      date: $input.first().json[`items[${i}].date`],
      note: $input.first().json[`items[${i}].note`],
      categoryId: $input.first().json[`items[${i}].categoryId`],
      categoryName: $input.first().json[`items[${i}].categoryName`],
      ok: $input.first().json.ok,
      nextCursor: $input.first().json.nextCursor
    });
  }
}

return items;
