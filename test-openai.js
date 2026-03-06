// Teste simples para verificar API key OpenAI
const testOpenAI = async () => {
  const response = await fetch('https://api.openai.com/v1/models', {
    headers: {
      'Authorization': 'Bearer sk-sua-api-key-aqui'
    }
  });
  
  if (response.ok) {
    console.log('✅ API key válida!');
    const data = await response.json();
    console.log('Modelos disponíveis:', data.data.length);
  } else {
    console.log('❌ API key inválida ou sem créditos');
    console.log('Status:', response.status);
  }
};

// Para testar, cole no console do navegador:
// testOpenAI();
