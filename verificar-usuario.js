// ATIVAÇÃO PREMIUM DIRETA (sem endpoint)
// Se o manual-premium não funcionar, use este

fetch('/api/auth/session')
  .then(res => res.json())
  .then(session => {
    console.log('Usuário logado:', session.user?.email);
    // Verifique se está logado com gui.sisto@exemplo.com
  });
