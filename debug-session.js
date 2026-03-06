// DEBUG DA SESSION
// Execute no console do navegador (F12)

fetch('/api/auth/session')
  .then(res => res.json())
  .then(session => {
    console.log('Session completa:', session);
    console.log('isPremium:', session.user?.isPremium);
    console.log('User:', session.user);
  })
  .catch(err => console.error('Erro:', err));
