import {validateMessage} from '../public/js/protocol.js';
export const validId=id=>Number.isInteger(id)&&id>0&&id<=2147483647;
export function createChatService(repository){return {async receive(user,data){if(!validId(data?.conversationId))return null;const input=validateMessage({...data,username:user.username});if(!input||input.content.includes('\0'))return null;return repository.save(user.id,{...input,conversationId:data.conversationId});},message:mid=>repository.message(mid),recipients:cid=>repository.recipients(cid)};}
