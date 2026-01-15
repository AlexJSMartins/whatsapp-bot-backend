// backend/src/auth/whatsapp-auth.service.ts
import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { WhatsappSessionService } from 'src/whatsapp-session/whatsapp-session.service';
import axios from 'axios';

@Injectable()
export class WhatsappAuthService {
  constructor(private whatsappSessionService: WhatsappSessionService) {}

  async handleFacebookCallback(code: string, redirectUriFromFront: string, wabaId?: string, phoneId?: string) {
    
    // Helper para tentar trocar o token
    const tryExchangeToken = async (uriToTest: string) => {
      console.log(`[Auth] 🔄 Testando troca com redirect_uri: "${uriToTest}"`);
      
      const params: any = {
        client_id: process.env.META_APP_ID,
        client_secret: process.env.META_APP_SECRET,
        code: code,
      };

      // Só adiciona o redirect_uri se ele não for vazio. 
      // Se for string vazia, enviamos como string vazia ou omitimos dependendo da estratégia.
      // Aqui vamos enviar explicitamente mesmo que vazio.
      params.redirect_uri = uriToTest;

      return await axios.get<any>(`https://graph.facebook.com/v21.0/oauth/access_token`, { params });
    };

    let accessToken = '';

    try {
      console.log('================================================');
      console.log('[Auth] ⚔️ Iniciando Estratégia de Troca de Token (Quádrupla)...');
      
      const uriOriginal = redirectUriFromFront; 
      const uriInverted = uriOriginal.endsWith('/') ? uriOriginal.slice(0, -1) : uriOriginal + '/';
      const uriRoot = new URL(uriOriginal).origin + '/'; 
      const uriEmpty = ''; // <--- A ARMA SECRETA PARA POPUPS

      try {
        // --- TENTATIVA 1: URL Original ---
        const res = await tryExchangeToken(uriOriginal);
        accessToken = res.data.access_token;
        console.log('[Auth] ✅ Sucesso na 1ª tentativa!');
      } catch (err1: any) {
        if (err1.response?.data?.error?.code !== 100) throw err1;
        
        console.log('[Auth] ⚠️ Falha na 1ª. Tentando variação de barra...');

        try {
          // --- TENTATIVA 2: URL Invertida ---
          const res = await tryExchangeToken(uriInverted);
          accessToken = res.data.access_token;
          console.log('[Auth] ✅ Sucesso na 2ª tentativa!');
        } catch (err2) {
          console.log('[Auth] ⚠️ Falha na 2ª. Tentando a RAIZ DO DOMÍNIO...');
          
          try {
            // --- TENTATIVA 3: Raiz do Site ---
            const res = await tryExchangeToken(uriRoot);
            accessToken = res.data.access_token;
            console.log('[Auth] ✅ Sucesso na 3ª tentativa (Raiz)!');
          } catch (err3) {
             console.log('[Auth] ⚠️ Falha na 3ª. Tentando STRING VAZIA (Modo Popup SDK)...');

             try {
               // --- TENTATIVA 4: String Vazia (Padrão do SDK JS) ---
               const res = await tryExchangeToken(uriEmpty);
               accessToken = res.data.access_token;
               console.log('[Auth] ✅ SUCESSO na 4ª tentativa (String Vazia)!');
             } catch (err4) {
               console.error('[Auth] ❌ TODAS AS 4 TENTATIVAS FALHARAM.');
               throw err1; // Lança o erro original para debug
             }
          }
        }
      }

      console.log('[Auth] 🔑 Token final obtido.');

      // --- 2. DEBUG DE PERMISSÕES ---
      console.log('[Auth] Verificando permissões...');
      const debugUrl = `https://graph.facebook.com/v21.0/me/permissions`;
      const permResponse = await axios.get<{ data: any[] }>(debugUrl, { params: { access_token: accessToken } });

      const permissions = permResponse.data.data || [];
      const hasBusiness = permissions.some((p: any) => p.permission === 'business_management' && p.status === 'granted');

      if (!hasBusiness) {
        console.error('[Auth] ❌ ERRO CRÍTICO: Permissão "business_management" não concedida.');
      } else {
        console.log('[Auth] ✅ Permissões OK.');
      }

      // --- 3. RECUPERAÇÃO DE WABA E PHONE ID ---
      let finalPhoneId = phoneId;
      let finalWabaId = wabaId;
      let phoneName = 'WhatsApp Conectado';

      if (!finalPhoneId) {
        console.log('[Auth] Buscando IDs na API (Varredura Completa)...');
        
        const dataUrl = `https://graph.facebook.com/v21.0/me/businesses`;
        const businessResponse = await axios.get<any>(dataUrl, {
          params: {
            fields: 'id,name,owned_whatsapp_business_accounts{id,name,phone_numbers{id,display_name}},client_whatsapp_business_accounts{id,name,phone_numbers{id,display_name}}',
            access_token: accessToken
          }
        });

        const businesses = businessResponse.data.data || [];
        
        searchLoop:
        for (const business of businesses) {
          const owned = business.owned_whatsapp_business_accounts?.data || [];
          for (const waba of owned) {
             const phones = waba.phone_numbers?.data || [];
             if (phones.length > 0) {
               finalWabaId = waba.id;
               finalPhoneId = phones[0].id;
               phoneName = phones[0].display_name;
               console.log(`[Auth] 🎯 Encontrado em Owned: ${business.name}`);
               break searchLoop;
             }
          }
          const client = business.client_whatsapp_business_accounts?.data || [];
          for (const waba of client) {
             const phones = waba.phone_numbers?.data || [];
             if (phones.length > 0) {
               finalWabaId = waba.id;
               finalPhoneId = phones[0].id;
               phoneName = phones[0].display_name;
               console.log(`[Auth] 🎯 Encontrado em Client: ${business.name}`);
               break searchLoop;
             }
          }
        }
      }

      if (!finalPhoneId) {
        throw new Error('Não foi possível identificar um número de WhatsApp nesta conta.');
      }

      // --- 4. REGISTRO E PERSISTÊNCIA ---
      await axios.post(`https://graph.facebook.com/v21.0/${finalPhoneId}/register`, {
        messaging_product: 'whatsapp', pin: '123456' 
      }, { headers: { Authorization: `Bearer ${accessToken}` }, validateStatus: () => true });

      const session = await this.whatsappSessionService.upsertSession({
        phoneNumberId: finalPhoneId,
        wabaId: finalWabaId || 'unknown',
        accessToken: accessToken,
        name: phoneName
      });

      // 🔥 NOVO: CHAMA A INSCRIÇÃO AUTOMÁTICA
      if (finalWabaId) {
        await this.subscribeAppToWaba(finalWabaId, accessToken);
      }

      return { success: true, session };

    } catch (error: any) {
      console.error('Erro Auth Detalhado:', error.response?.data || error.message);
      const msg = error.response?.data?.error?.message || error.message;
      throw new HttpException(msg || 'Falha na Autenticação do WhatsApp', HttpStatus.BAD_REQUEST);
    }
    
  }
  // Passo 5: Inscrever o App nos Webhooks da WABA (A MÁGICA AUTOMÁTICA)
  private async subscribeAppToWaba(wabaId: string, accessToken: string) {
    try {
      console.log(`[Auth] Inscrevendo App na WABA ${wabaId}...`);
      
      // Essa chamada diz: "Ligue o Webhook para esta conta!"
      await axios.post(
        `https://graph.facebook.com/v21.0/${wabaId}/subscribed_apps`,
        {}, // Body vazio
        {
          headers: { Authorization: `Bearer ${accessToken}` }
        }
      );
      console.log('[Auth] ✅ Webhook ativado automaticamente para o cliente!');
    } catch (error) {
      console.error('[Auth] Erro ao inscrever webhook:', error.response?.data || error.message);
      // Não damos throw aqui para não travar o login, mas é importante logar
    }
  }
}