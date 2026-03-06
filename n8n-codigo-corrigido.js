// CÓDIGO CORRIGIDO PARA N8N
// Substitua o código do nó que está dando erro

const userId = $input.first().json.userId;
const kpis = $input.first().json;

return [
  {
    json: {
      userId,
      kpisJson: JSON.stringify(kpis),
    },
  },
];
