import { decode } from './protocol.js';
// No conoce el DOM: comunica eventos mediante callbacks.
export function createTransport({ onStatus, onData, onError }) {
    let socket, delay=1000;
    function connect() {
        onStatus('connecting');
        const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
        socket = new WebSocket(`${protocol}//${location.host}/api/ws`);
        socket.onopen = () => {delay=1000;onStatus('open');};
        socket.onmessage = event => {
            const data = decode(event.data);
            if (data) onData(data); else onError('Respuesta no válida del servidor.');
        };
        socket.onerror = () => onError('Error de conexión.');
        socket.onclose = async () => { onStatus('offline'); try {const r=await fetch('/api/users/me');if(r.status===401){location.reload();return;}}catch{} setTimeout(connect,delay+Math.random()*500);delay=Math.min(delay*2,30000); };
    }
    return { connect, send(data) {
        if (socket?.readyState !== WebSocket.OPEN) return false;
        try { socket.send(JSON.stringify(data)); return true; } catch { return false; }
    } };
}
