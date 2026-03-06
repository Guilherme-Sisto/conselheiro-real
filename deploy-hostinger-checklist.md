# CHECKLIST DEPLOY HOSTINGER

## 🛠️ PREPARAÇÃO LOCAL
- [ ] Fazer build final: npm run build
- [ ] Testar build local: npm start
- [ ] Limpar arquivos temporários
- [ ] Backup do projeto

## 📦 VARIÁVEIS AMBIENTE HOSTINGER
- [ ] DATABASE_URL (produção)
- [ ] NEXTAUTH_URL (domínio real)
- [ ] NEXTAUTH_SECRET (novo segredo)
- [ ] EMAIL_SERVER_* (configurar email real)
- [ ] STRIPE_SECRET_KEY (chave produção)
- [ ] STRIPE_WEBHOOK_SECRET (novo segredo)
- [ ] STRIPE_PRICE_ID (preço produção)
- [ ] OPENAI_API_KEY (mesma chave)
- [ ] N8N_WEBHOOK_URL (URL produção n8n)
- [ ] N8N_WEBHOOK_SECRET (mesmo segredo)

## 🔧 STRIPE PRODUÇÃO
- [ ] Mudar para modo produção
- [ ] Configurar webhook: https://seu-dominio.com/api/webhooks/stripe
- [ ] Secret: whsec_4b0bd8802d5f80434b12938ae3f797393351cec49a98db7006275f811609c7f0
- [ ] Events: checkout.session.completed, customer.subscription.updated, customer.subscription.deleted
- [ ] Ativar webhook

## 🚀 DEPLOY HOSTINGER
- [ ] Fazer upload dos arquivos
- [ ] Configurar Node.js 18+
- [ ] Instalar dependências: npm install
- [ ] Configurar variáveis ambiente
- [ ] Fazer build: npm run build
- [ ] Iniciar aplicação

## ✅ TESTES PRODUÇÃO
- [ ] Acessar domínio
- [ ] Criar novo usuário
- [ ] Testar compra Premium
- [ ] Verificar webhook Stripe
- [ ] Testar chat com dados reais
- [ ] Configurar SSL (se necessário)

## 🌟 PÓS-LANÇAMENTO
- [ ] Monitorar logs
- [ ] Verificar performance
- [ ] Testar em dispositivos móveis
- [ ] Configurar analytics (opcional)
- [ ] Preparar documentação
