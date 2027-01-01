export function createView() {
    const form = document.getElementById('chatForm');
    const username = document.getElementById('usernameInput');
    const content = document.getElementById('messageInput');
    const messages = document.getElementById('messages');
    const status = document.getElementById('connectionStatus');
    const notice = document.getElementById('notice');
    const button = form.querySelector('button');
    let last=null;
    return {
        status(label, ready = false) { status.textContent = label; status.dataset.ready = String(ready); button.disabled = !ready; },
        clear() { messages.replaceChildren(); last=null; },
        notice(text) { notice.textContent = text; },
        append(data, own) {
            const row = document.createElement('div');
            row.className = own ? 'message own' : 'message';
            const date=new Date(data.createdAt), day=date.toLocaleDateString('es-ES'), time=date.toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'});
            if(last?.day!==day){const divider=document.createElement('div');divider.className='day-divider';divider.textContent=day;messages.append(divider);}
            const grouped=last?.id===data.id&&last.day===day&&last.time===time;
            const avatar=document.createElement('span');avatar.className='avatar';avatar.textContent=data.username.slice(0,1).toUpperCase();avatar.setAttribute('aria-hidden','true');if(grouped)avatar.style.visibility='hidden';
            const detail=document.createElement('div');detail.className='message-detail';
            if(!grouped){const author=document.createElement('strong');author.textContent=data.username;const clock=document.createElement('time');clock.textContent=time;detail.append(author,clock);}
            const body=document.createElement('p');body.textContent=data.content;detail.append(body);row.append(avatar,detail);last={id:data.id,day,time};
            messages.append(row);
            messages.scrollTop = messages.scrollHeight;
        },
        onSubmit(handler) { form.addEventListener('submit', event => { event.preventDefault(); handler({ username: username.value, content: content.value }); }); },
        clearInput() { content.value = ''; content.focus(); }
    };
}
