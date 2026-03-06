// ATUALIZAR SESSION DO NEXTAUTH
// Execute no console do navegador (F12)

// Força atualização da session
fetch('/api/auth/session').then(res => res.json()).then(session => {
  console.log('Session atual:', session);
  // Recarrega a página para pegar session atualizada
  window.location.reload();
});
