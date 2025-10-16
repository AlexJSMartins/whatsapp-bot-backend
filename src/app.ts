import express from 'express';
import whatsappRoutes from './api/routes/whatsapp.routes';
import cors from 'cors';

const app = express();

// Isso cria a "lista de visitantes autorizados"
app.use(cors());

// Middleware para interpretar o corpo das requisições como JSON
app.use(express.json());

// Rota principal apenas para verificar se o servidor está online
app.get('/', (req, res) => {
    res.send('API do Bot de WhatsApp está no ar! 🚀');
});

// Usa as rotas do WhatsApp definidas em outro arquivo
app.use(whatsappRoutes);

export default app;