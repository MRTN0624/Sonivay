let socket;
let myId = null;

const chatForm = document.getElementById('chatForm');
const messageInput = document.getElementById('messageInput');
const usernameInput = document.getElementById('usernameInput');
const messages = document.getElementById('messages');

const connectionStatus = document.getElementById('connectionStatus');
const sendButton = chatForm.querySelector('button');

function connect() {
    myId = null;
    connectionStatus.textContent = 'Conectando...';
    connectionStatus.style.color = '#facc15';
    sendButton.disabled = true;

    const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    socket = new WebSocket(`${protocol}//${location.host}`);

    socket.onopen = () => {
        console.log('Conectado al servidor');
        connectionStatus.textContent = 'Conectado';
        connectionStatus.style.color = '#86efac';
        messages.replaceChildren();
    };

    socket.onmessage = (event) => {
        const data = JSON.parse(event.data);

        if (data.type === 'identity') {
            myId = data.id;
            sendButton.disabled = false;

            console.log('Mi identificador:', myId);

            return;
        }

        if (data.type !== 'message') return;

        const messageElement = document.createElement('div');

        messageElement.classList.add('message');

        if (data.id === myId) {
            messageElement.classList.add('own');
        } else {
            messageElement.classList.add('other');
        }

        const author = document.createElement('strong');
        author.textContent = data.username;

        const content = document.createElement('p');
        content.textContent = data.content;

        messageElement.appendChild(author);
        messageElement.appendChild(content);

        messages.appendChild(messageElement);

        messages.scrollTop = messages.scrollHeight;
    };

    socket.onerror = (event) => {
        console.error('Error WebSocket:', event);
    };

    socket.onclose = () => {
        myId = null;
        connectionStatus.textContent = 'Desconectado. Reconectando...';
        connectionStatus.style.color = '#fca5a5';
        sendButton.disabled = true;
        setTimeout(connect, 3000);
    };
}

chatForm.addEventListener('submit', (event) => {
    event.preventDefault();

    if (!socket || socket.readyState !== WebSocket.OPEN || myId === null) return;

    const username = usernameInput.value.trim();
    const content = messageInput.value.trim();

    if (!username || !content) return;

    const message = { username, content };
    socket.send(JSON.stringify(message));
    messageInput.value = '';
});

connect();