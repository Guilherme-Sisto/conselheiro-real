// DEBUG DO BANCO
// Execute no console do navegador (F11)

fetch('/api/user/premium-status')
  .then(res => res.json())
  .then(data => {
    console.log('Status no banco:', data);
  })
  .catch(err => console.error('Erro:', err));
