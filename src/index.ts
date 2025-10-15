import app from './app';
import { config } from './config';

const port = config.port;

app.listen(port, () => {
    console.log(`🚀 Servidor iniciado com sucesso na porta ${port}`);
    console.log(`Webhook aguardando em http://localhost:${port}/webhook`);
});