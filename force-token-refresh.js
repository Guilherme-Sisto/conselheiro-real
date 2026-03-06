// FORÇAR REFRESH DO TOKEN NEXTAUTH
// Execute no console (F12)

// 1. Pega session atual
fetch('/api/auth/session').then(async res => {
  const session = await res.json();
  console.log('Session antes:', session);
  
  // 2. Força update do session
  await fetch('/api/auth/signin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      csrfToken: session.csrfToken,
      callbackUrl: '/',
      json: 'true'
    })
  });
  
  // 3. Recarrega
  setTimeout(() => window.location.reload(), 1000);
});
