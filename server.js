import express from 'express';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';

const app = express();
const server = createServer(app);

const wss = new WebSocketServer({ server });

const messageHistory = [];
const users = new Map();

let nextUserId = 1;

app.use(express.static('public'));

const PORT = 8080;

server.listen(PORT, () => {
    console.log(`Servidor en http://localhost:${PORT}`);
});

wss.on('connection', (ws) => {

    // Registrar al usuario
    const user = {
        id: nextUserId++,
        username: null
    };

    users.set(ws, user);

    console.log('Cliente conectado:', user.id);

    // Enviar su identificador
    ws.send(JSON.stringify({
        type: 'identity',
        id: user.id
    }));

    // Enviar historial
    messageHistory.forEach((data) => {
        ws.send(JSON.stringify(data));
    });

    // Recibir mensajes
    ws.on('message', (message) => {

        const data = JSON.parse(message.toString());

        const user = users.get(ws);

        user.username = data.username;

        const chatMessage = {
            type: 'message',
            id: user.id,
            username: user.username,
            content: data.content
        };

        messageHistory.push(chatMessage);

        // Broadcast
        wss.clients.forEach((client) => {
            if (client.readyState === WebSocket.OPEN) {
                client.send(JSON.stringify(chatMessage));
            }
        });
    });

    // Eliminar al usuario desconectado
    ws.on('close', () => {
        users.delete(ws);

        console.log('Cliente desconectado:', user.id);
    });
});