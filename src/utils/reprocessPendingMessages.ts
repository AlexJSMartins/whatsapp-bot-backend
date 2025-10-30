// src/utils/reprocessPendingMessages.ts
import admin from 'firebase-admin';
import { processMessage } from '../controllers/bot.controller';
import { getTenantConfig, updateMessageStatus } from '../services/firebase.service';

export async function reprocessPendingMessages() {
    console.log('🔄 Iniciando verificação de mensagens pendentes...');
    const db = admin.firestore();

    const conversationsSnapshot = await db.collection('conversations').get();
    let reprocessedCount = 0;

    for (const convDoc of conversationsSnapshot.docs) {
        const conversationId = convDoc.id;
        const data = convDoc.data();
        const history = data.history || [];
        const status = data.status || 'idle'; // <-- importante

        // Exemplo de conversationId: "tenant_teste_5517991093927"
        const parts = conversationId.split('_');

        const userIndex = parts.findIndex(p => p.startsWith('55'));

        let tenantId, userId;
        if (userIndex !== -1) {
            tenantId = parts.slice(0, userIndex).join('_');
            userId = parts.slice(userIndex).join('_');
        } else {
            console.warn(`[Reprocess] ID de conversa inválido: ${conversationId}. Pulando.`);
            continue;
        }

        // 🧠 Se a conversa estiver aguardando resposta do usuário, pula.
        if (status === 'WAITING_GEMINI') {
            console.log(`[Reprocess] ⏸️ ${conversationId} está aguardando resposta do usuário. Pulando reprocessamento.`);
            continue;
        }

        // 🔹 Filtra mensagens pendentes
        const pendingMessages = history.filter((msg: any) =>
            msg.role === 'user' &&
            (!msg.parts?.[0]?.status || msg.parts?.[0]?.status === 'pending')
        );

        if (pendingMessages.length === 0) continue;

        console.log(`[Reprocess] ⚠️ ${pendingMessages.length} mensagens pendentes em ${conversationId}`);

        let tenantConfig;
        try {
            tenantConfig = await getTenantConfig(tenantId);
        } catch (err) {
            console.error(`[Reprocess] ❌ Falha ao buscar config para ${tenantId}:`, err);
            continue;
        }

        for (const pending of pendingMessages) {
            const text = pending.parts?.[0]?.text || '[mensagem sem texto]';
            try {
                await processMessage(tenantId, userId, conversationId, text, false);
                pending.parts[0].status = 'reprocessed';
                reprocessedCount++;
                console.log(`[Reprocess] ✅ Mensagem reprocessada (${conversationId})`);
            } catch (err) {
                console.error(`[Reprocess] ❌ Erro ao reprocessar mensagem (${conversationId}):`, err);
                pending.parts[0].status = 'error_reprocessing';
            }
        }

        await db.collection('conversations').doc(conversationId).update({ history });
    }

    console.log(`✅ Reprocessamento finalizado. ${reprocessedCount} mensagens foram reprocessadas.`);
}
