// ATIVAÇÃO MANUAL DE PREMIUM - TEMPORÁRIO
// Execute no console do navegador (F12) com o usuário logado

fetch('/api/manual-premium', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    email: 'teste+ano@exemplo.com' // Substitua pelo email do usuário
  })
})
.then(res => res.json())
.then(data => console.log('Resultado:', data))
.catch(err => console.error('Erro:', err));
