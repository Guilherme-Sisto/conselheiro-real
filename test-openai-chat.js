// Teste rápido da OpenAI API
// Copie e cole no console do navegador (F12)

async function testOpenAI() {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message: 'teste openai'
    })
  });
  
  const result = await response.json();
  console.log('Resposta do chat:', result);
}

// Execute: testOpenAI();
