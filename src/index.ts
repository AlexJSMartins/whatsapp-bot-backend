import app from './app';
import { config } from './config';
import { reprocessPendingMessages } from './utils/reprocessPendingMessages';

const port = config.port;

app.listen(port, () => {
    console.log(`🚀 Servidor iniciado com sucesso na porta ${port}`);
    setInterval(reprocessPendingMessages, 4 * 60 * 1000);

    if (process.env.RENDER) {
        console.log(`Webhook aguardando em produção...`);
    } else {
        console.log(`Webhook aguardando em http://localhost:${port}/webhook`);
    }
});