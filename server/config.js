export function readConfig(env = process.env) {
    const port = Number(env.PORT ?? 8080);
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT inválido');
    const publicOrigin=env.PUBLIC_ORIGIN;
    if(publicOrigin){const u=new URL(publicOrigin);if(u.origin!==publicOrigin||!['https:','http:'].includes(u.protocol)||(env.NODE_ENV==='production'&&u.protocol!=='https:'))throw new Error('PUBLIC_ORIGIN inválido');}
    return { publicOrigin, port, host: env.HOST || '0.0.0.0', historyLimit: 200, maxPayload: 16384 };
}
